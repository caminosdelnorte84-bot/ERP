# Diagnóstico: Fallos en Nuevos Ingresos - ERP Raíces

## Fecha: 2026-12-11
## Problema: "Falla todo tipo de nuevo ingreso"

---

## 1. Endpoints Críticos para Ingreso de Datos

### 1.1 `/api/test-supabase` (Línea 719-727)
```typescript
if (url.pathname === '/api/test-supabase') {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/companies?limit=1`, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` }
  });
  const data = await res.json();
  return new Response(JSON.stringify({ status: res.status, data }), {
    headers: { 'Content-Type': 'application/json' }
  });
}
```
**Posible fallo**: Si `SUPABASE_URL` o `SUPABASE_ANON_KEY` no están configurados en el worker, retorna error 401/403.

---

### 1.2 `/api/gemini` (Línea 729-765)
**Falla crítica detectada** (línea 418-419 de describeGeminiError):
```javascript
if (/free_tier|limit: 0/i.test(apiMessage)) {
  return 'La cuota gratuita de tu key de Google AI no incluye generación de imágenes. Activá la facturación del proyecto en Google AI Studio (es por uso, ~USD 0,04 por imagen) para habilitar Mockup y Quitar fondo.';
}
```
**Estado**: GEMINI_API_KEY con `limit:0` (free tier) - **bloquea todas las imágenes**

---

### 1.3 `/api/scrape-3d` (Línea 767-799)
```typescript
if (!scrape3dLimiter.check(rateLimitKey('s3d', authHeader))) return rateLimitedResponse();
```
**Posible fallo**: Rate limiter - 20 requests por usuario. Si se supera, retorna 429.

---

### 1.4 `/api/scrape-sublimation` (Línea 801-833)
```typescript
if (!scrapeSublimationLimiter.check(rateLimitKey('ssu', authHeader))) return rateLimitedResponse();
```
**Posible fallo**: Rate limiter - 20 requests por usuario. Igual que arriba.

---

### 1.5 `/api/design-tools` (Línea 835-879)
**Múltiples puntos de fallo**:

1. **Línea 854-858**: `if (!env.GEMINI_API_KEY)` → Retorna **503** si no hay key configurada
2. **Línea 861**: `resolveDesignToolImage(body)` - puede fallar si la imagen es inválida
3. **Línea 862-867**: `callGeminiImageEdit()` - **CRÍTICO**: Free tier `limit:0`
4. **Línea 848**: Validación de acción - `if (!body.action || !VALID_DESIGN_ACTIONS.has(body.action))` → 400 error

---

## 2. Flujo Completo: "Nuevo Ingreso" de un Diseño

### 2.1 Escenario: Usuario carga diseño desde plataforma

```
Usuario → /api/scrape-sublimation (POST)
     ↓
   JWT verify (verifySupabaseJWT)
     ↓
   Rate limit check (20 requests/usuario)
     ↓
   Scrape the design URL ( MakerWorld o generic )
     ↓
   Retorna datos: name, imagen, description, designer, price, currency
     ↓
   Almacenar en Supabase: designs table + storage bucket
```

### 2.2 Escenario: Usuario usa "Quitar fondo" o "Mockup" (Design Tools)

```
Usuario → /api/design-tools (POST)
     ↓
   JWT verify
     ↓
   Rate limit check (30 requests/usuario para gemini)
     ↓
   Validar acción (remove_bg o mockup)
     ↓
   Resolve image from URL/Base64
     ↓
   Llamar a Gemini IA (gemini-2.5-flash o gemini-3.1-flash-image-preview)
     ↓
   **FAIL HERE si GEMINI_API_KEY limit:0**
     ↓
   Retorna imagen procesada
```

### 2.3 Escenario: Nuevo pedido/cliente desde WhatsApp

```
WhatsApp Webhook → /api/whatsapp/webhook (POST)
     ↓
   Verificar firma Webhook
     ↓
   Buscar/crear company en Supabase
     ↓
   Buscar/crear customer en Supabase
     ↓
   Insertar customer_interaction
     ↓
   ✅ Éxito si Supabase accesible
```

---

## 3. Causas Probables de Fallo

| # | Causa | Endpoint Afectado | Síntoma |
|---|-------|-------------------|---------|
| **1** | **GEMINI_API_KEY limit:0** | `/api/gemini`, `/api/design-tools` | Error: "La cuota gratuita..." o 503 |
| **2** | **Rate limiter excedido** | `/api/scrape-3d`, `/api/scrape-sublimation` | Error 429: "Demasiadas solicitudes" |
| **3** | **Vars de entorno faltando** | Varios endpoints | Errores 401/403/503 |
| **4** | **JWT inválido/ausente** | Todos los endpoints protegidos | Error 401: "Unauthorized" |
| **5** | **URL de diseño inválida** | `/api/scrape-3d`, `/api/scrape-sublimation` | Error 422: "No se pudo extraer..." |
| **6** | **Tabla/RLS Supabase bloqueada** | Inserts a Supabase | Error: "permission denied" |

---

## 4. Soluciones y Verificaciones

### 4.1 Verificar GEMINI_API_KEY

El worker necesita `GEMINI_API_KEY` en su entorno `Env`. Según AGENTS.md:
- ⚠️ "Generación de imágenes Gemini bloqueada por free tier (`limit:0`): requiere billing activo"
- ⚠️ "Rotar claves (GEMINI_API_KEY, tokens) — ver siguiente sección"

**Checklist**:
- [ ] `GEMINI_API_KEY` cargada en variables de worker
- [ ] Billing activado en Google AI Studio
- [ ] Key no tiene `limit:0`

---

### 4.2 Verificar Rate Limiters

Los rate limiters están definidos en worker.ts:
- `scrape3dLimiter(20)` - 20 requests por usuario para 3D
- `scrapeSublimationLimiter(20)` - 20 requests por usuario para sublimation
- `geminiProxyLimiter(30)` - 30 requests por usuario para Gemini

**Solución**: Esperar a que el rate limit reporte, o reducir la frecuencia de scraping.

---

### 4.3 Verificar Autenticación JWT

El `verifySupabaseJWT` function (línea 499-521) valida el token:
```typescript
async function verifySupabaseJWT(
  authHeader: string | null,
  supabaseUrl: string,
  apikey: string,
): Promise<boolean> {
  if (!authHeader?.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7);
  if (!token || token === 'mock-access-token') return false;
  // ...valida contra Supabase auth
}
```

**Requerimiento**: Header `Authorization: Bearer <token>` obligatorio en todos los endpoints `/api/*`.

---

### 4.4 Verificar Conexión Supabase

El endpoint `/api/test-supabase` prueba la conexión directa. Si falla:
- Verificar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en el worker
- Revisar RLS policies en la base de datos
- Verificar que la tabla `companies` exista

---

### 4.5 Verificar URLs de Scraping

Para `/api/scrape-3d` y `/api/scrape-sublimation`:
- Las URLs deben ser válidas
- MakerWorld: `https://makerworld.com/models/...`
- Etsy, Creative Fabrica, etc.: URLs completas
- El scraper lee head 128KB + tail 384KB del blob

---

## 5. Próximos Pasos Recomendados

### 5.1 Prioridad Alta

1. **Verificar GEMINI_API_KEY** - Revisar si tiene billing activado en Google AI Studio
2. **Reiniciar rate limiters** - Si se excedieron, esperar el tiempo de reset
3. **Probar `/api/test-supabase`** - Verificar conectividad con la base de datos

### 5.2 Prioridad Media

4. **Revisar RLS policies** - Migración `032_tenant_isolation_hardening.sql` pending
5. **Validar URLs de scraping** - Probar con URLs conocidas que funcionen
6. **Verificar tokens Supabase** - Rotar `sbp_eeb072bcc77b8c28186f1e6b21274125a151e828` si está en uso

### 5.3 Prioridad Baja

7. **Añadir logging más detallado** - Para debugging futuro
8. **Mejorar mensajes de error** - Para que el usuario sepa qué falló específicamente

---

## 6. Conclusión

El sistema de "nuevo ingreso" en ERP Raíces tiene múltiples puntos de fallo potenciales, pero la mayoría son configurativos:

1. **GEMINI_API_KEY** es el bloqueo más probable (free tier `limit:0`)
2. **Rate limiters** pueden bloquear después de múltiples requests
3. **Autenticación JWT** requerida en todos los endpoints `/api/*`
4. **Vars de entorno** del worker deben estar configuradas

**El flujo está diseñado con validaciones en cada etapa**, por lo que un fallo en una etapa específica dará un error mensajes claro (401, 429, 503, 422) en lugar de fallar silenciosamente.

*Recomendación: Empezar verificando GEMINI_API_KEY y probando el endpoint `/api/test-supabase`.*
