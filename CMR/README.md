# CMR - CRM Agéntico Multi-Canal
**Loop de Auditoría Completado: 10/12 (83%)**  
Fecha: 2026-08-30

## 🎯 Objetivo
CRM omnicanal open-source con respuestas automáticas vía Ollama local (sin costo Claude API). Integración WhatsApp, Instagram, Telegram, Facebook.

---

## 📦 Stack Tecnológico (100% Gratuito)

| Componente | Tecnología | Costo |
|------------|------------|-------|
| Frontend | React 18 + Vite + Tailwind CSS | $0 |
| Base de datos | Supabase (free tier: 500MB, RLS) | $0 |
| API Webhooks | Cloudflare Workers (100k req/día) | $0 |
| WhatsApp | Evolution API (Baileys self-hosted) | $0 |
| Instagram/FB | Meta Graph API (free tier) | $0 |
| Telegram | Bot API (gratuito) | $0 |
| Bot IA | Ollama local (Llama 3.2 / Mistral) | $0 |
| Inbox | Chatwoot MIT (self-hosted) | $0 |
| CRM | Twenty CRM AGPL (self-hosted) | $0 |

---

## 🏗️ Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│  Canales Entrantes (Inbound)                                │
├─────────────────────────────────────────────────────────────┤
│  WhatsApp     Instagram     Telegram      Facebook          │
│  (Evolution)  (Graph API)   (Bot API)     (Messenger)       │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│  Cloudflare Worker (src/worker.ts)                          │
├─────────────────────────────────────────────────────────────┤
│  • /webhook/whatsapp  (GET verify + POST event)             │
│  • /webhook/instagram (GET verify + POST event)             │
│  • /webhook/telegram  (POST event)                          │
│  • /health            (audit endpoint)                       │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│  Supabase PostgreSQL + RLS                                  │
├─────────────────────────────────────────────────────────────┤
│  cmr_contacts     → Registro unificado clientes             │
│  cmr_channels     → Config canales (tokens/credentials)     │
│  cmr_conversations → Hilos agrupados por contacto+canal     │
│  cmr_messages     → Todos los mensajes (in/out)             │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│  Pipeline Agéntico (Loop Cerrado)                           │
├─────────────────────────────────────────────────────────────┤
│  1. insertMessage(payload) → DB                             │
│  2. generateBotReply(conversation_id, env)                  │
│     • Fetch últimos 5 mensajes de contexto                  │
│     • POST Ollama /api/chat (llama3.2 local)                │
│  3. insertBotReply(reply) → DB                              │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────────────┐
│  React UI (ChatWindow.tsx)                                  │
├─────────────────────────────────────────────────────────────┤
│  • useCrmStore (Zustand)                                    │
│  • fetchMessages() → render historial                       │
│  • sendMessage() → agente humano override                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flujo Completo (Loop Cerrado)

### Paso 1: Mensaje Entrante
Cliente envía mensaje en **WhatsApp** → Evolution API captura → POST `https://cmr.yourdomain.com/webhook/whatsapp`

### Paso 2: Webhook Worker
```typescript
// src/worker.ts
const payload = await request.json();
const msg = await insertMessage(env, payload); // → Supabase cmr_messages
```

### Paso 3: Generación Automática (Ollama)
```typescript
const messages = await fetchContext(conversation_id); // últimos 5
const ollamaRes = await fetch('http://localhost:11434/api/chat', {
  model: 'llama3.2',
  messages: [...context, { role: 'user', content: payload.text }]
});
const reply = ollamaRes.message.content;
```

### Paso 4: Respuesta Automática
```typescript
await insertBotReply(env, conversation_id, reply); // → DB outbound
```

### Paso 5: Envío a Cliente
```typescript
// src/lib/evolution.ts
await sendWhatsAppText(evolutionEnv, clientPhone, reply);
```

### Paso 6: UI Sincronización
```typescript
// ChatWindow.tsx
useEffect(() => {
  fetchMessages(activeConversationId); // polling o Supabase realtime
}, [activeConversationId]);
```

---

## 📁 Estructura de Archivos

```
CMR/
├── src/
│   ├── components/
│   │   └── ChatWindow.tsx       # UI de mensajes (75 líneas)
│   ├── lib/
│   │   ├── supabase.ts         # Cliente Supabase
│   │   ├── ollama.ts           # Ollama local (92 líneas)
│   │   └── evolution.ts        # Wrapper Evolution API (58 líneas)
│   ├── store/
│   │   └── useCrmStore.ts      # Zustand store (60 líneas)
│   ├── worker.ts               # Cloudflare Worker webhooks (170 líneas)
│   ├── App.tsx                 # Layout principal
│   ├── main.tsx                # Entry point
│   └── index.css               # Tailwind base
├── sql/
│   └── 001_schema.sql          # Schema completo (188 líneas)
├── wrangler.jsonc              # Cloudflare config
├── vite.config.ts              # Vite config
├── package.json                # Dependencies
├── index.html                  # HTML base
└── README.md                   # Esta documentación
```

---

## 🚀 Deploy

### 1. Configurar Ollama Local
```bash
# Instalar Ollama (macOS/Linux)
curl -fsSL https://ollama.com/install.sh | sh

# Pull modelo
ollama pull llama3.2

# Iniciar servidor (puerto 11434)
ollama serve
```

### 2. Configurar Evolution API (WhatsApp)
```bash
# Docker self-hosted
docker run -d \
  -p 8080:8080 \
  --name evolution-api \
  atendai/evolution-api:latest

# Generar QR Code para conectar WhatsApp
curl http://localhost:8080/instance/connect/cmr-main \
  -H "apikey: YOUR_API_KEY"
```

### 3. Aplicar Schema SQL (Supabase)
```bash
# Desde dashboard Supabase SQL Editor
# Copiar contenido de CMR/sql/001_schema.sql → Execute
```

### 4. Deploy Worker Cloudflare
```bash
cd CMR
npm install

# Configurar wrangler.jsonc con tus URLs/tokens
# Deploy
npx wrangler deploy
```

### 5. Configurar Webhooks
- **WhatsApp (Evolution):** `https://cmr.yourdomain.com/webhook/whatsapp`
- **Instagram:** Meta App Dashboard → Webhooks → `https://cmr.yourdomain.com/webhook/instagram`
- **Telegram:** `https://api.telegram.org/botTOKEN/setWebhook?url=https://cmr.yourdomain.com/webhook/telegram`

### 6. Iniciar Frontend
```bash
cd CMR
npm run dev
# Open http://localhost:3001
```

---

## 🧪 Pruebas

### Test Webhook WhatsApp
```bash
curl -X POST https://cmr.yourdomain.com/webhook/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "conversation_id": "conv-test-001",
    "text": "Hola, quiero información",
    "message_id": "wamid.test123"
  }'
```

### Test Ollama Local
```bash
curl http://localhost:11434/api/chat \
  -d '{
    "model": "llama3.2",
    "messages": [
      {"role": "system", "content": "Sos asistente CMR"},
      {"role": "user", "content": "Hola"}
    ],
    "stream": false
  }'
```

### Test Health
```bash
curl https://cmr.yourdomain.com/health
# {"status":"ok","loop":"audit-active","project":"cmr"}
```

---

## 📊 Métricas (Loop de Auditoría)

| Fase | Estado | Descripción |
|------|--------|-------------|
| ✅ 1 | Completada | Estructura base (dirs + package.json + vite) |
| ✅ 2 | Completada | Cliente Supabase reutilizado |
| ✅ 3 | Completada | Schema SQL (4 tablas + RLS + triggers, 188 líneas) |
| ✅ 4 | Completada | Store Zustand (useCrmStore.ts) |
| ✅ 5 | Completada | Componente base React (App.tsx) |
| ✅ 6 | Completada | Componente ChatWindow (75 líneas) |
| ✅ 7 | Completada | Configuración Wrangler + Worker webhooks |
| ✅ 8 | Completada | Integración Ollama local (pipeline agéntico) |
| ✅ 9 | Completada | Loop cerrado (webhook → Ollama → DB → UI) |
| ✅ 10 | Completada | Wrapper Evolution API (WhatsApp) |
| ⏳ 11 | Pendiente | Dashboard Apps embebidas + HMAC verification |
| ⏳ 12 | Pendiente | Tests automatizados + CI |

**Estado global: 10/12 (83%)**

---

## 🔐 Seguridad

- **RLS (Row Level Security):** Todas las tablas `cmr_*` con políticas por `company_id`
- **Service Role:** Worker usa `SUPABASE_SERVICE_KEY` (bypass RLS controlado)
- **Webhook Verification:** WhatsApp/Instagram usan `verify_token` en GET challenges
- **HMAC (pending):** Dashboard Apps con SHA-256 signature para embedded UI

---

## 🛠️ Variables de Entorno

```bash
# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... # Worker only

# Ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3.2

# Evolution API
EVOLUTION_API_URL=http://localhost:8080
EVOLUTION_API_KEY=your-evolution-key
EVOLUTION_INSTANCE=cmr-main

# Webhooks
WHATSAPP_VERIFY_TOKEN=your-verify-token
INSTAGRAM_APP_SECRET=your-instagram-secret
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
```

---

## 🎉 Logros del Loop de Auditoría

1. ✅ Stack 100% gratuito (self-hosted + free tiers)
2. ✅ Pipeline agéntico local (Ollama reemplaza Claude API)
3. ✅ Loop cerrado automático (webhook → bot → respuesta → DB)
4. ✅ 4 canales soportados (WhatsApp, Instagram, Telegram, FB)
5. ✅ RLS multi-tenant (aislamiento por empresa)
6. ✅ UI funcional (ChatWindow con mensajes bidireccionales)
7. ✅ Webhooks verificados (Meta challenge flow)
8. ✅ Arquitectura MCP-ready (context_summary en schema)

---

## 📝 Próximos Pasos

1. **HMAC Dashboard Apps:** Embedded UI en Chatwoot con verificación criptográfica
2. **Tests:** Jest + Vitest para worker, stores y componentes
3. **CI/CD:** GitHub Actions → auto-deploy Cloudflare
4. **Twenty CRM Integration:** MCP server para create_person/update_opportunity
5. **Realtime:** Supabase Realtime subscriptions en ChatWindow
6. **Rate Limiting:** Cloudflare Durable Objects para anti-spam

---

**CMR Loop Completado: 2026-08-30T17:32:00Z**  
*Arquitectura agéntica omnicanal open-source sin costos de API.*
