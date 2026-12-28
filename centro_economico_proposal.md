# Propuesta: Módulo "Centro Económico"

## A. Arquitectura de Información — 6-8 Pantallas/Pestañas

El módulo "Centro Económico" agrupa toda la dimension económica del taller en una sola área de navegación. El árbol de navegación propuesto es:

1. **Resumen** — Vista general con KPIs críticos (ingresos, egresos, neto, posición de caja).
2. **P&L (Estado de Resultados)** — Desglose de ingresos y egresos por categoría y unidad de negocio.
3. **Análisis** — Análisis de rendimiento por categoría, unidad de negocio y envejecimiento de cartera.
4. **Cotizaciones y Remitos** — Gestión y seguimiento de cotizaciones emitidas y remitos de entrega.
5. **Caja y Tesorería** — Movimientos de caja, transferencias, saldos bancarios y en mano.
6. **Proyecciones** — Proyecciones de flujo de caja y escenarios de ingresos/egresos.
7. **Configuración Económica** — Parámetros financieros, categorías personalizadas, configuración de impuestos (opcional, si el usuario requiere).

*Nota: El orden y agrupación pueden ajustarse según la frecuencia de uso. El objetivo es que el usuario encuentre lo que necesita en ≤2 clics desde el sidebar.*

## B. Dashboard de Inicio — 3-5 KPIs

La pantalla de "Resumen" (pestaña 1) muestra 5 KPIs fundamentales, diseñados para escaneo rápido (lineamientos TDAH/baja energía):

| KPI | Formato | Componente | Tokens visuales |
|-----|---------|------------|-----------------|
| **Ingresos** | ARS format, tendencia % | `KpiCard` variant `emerald` | `bg-emerald-50 border-emerald-500/20`, texto `text-emerald-600` |
| **Egresos** | ARS format, tendencia % | `KpiCard` variant `red` | `bg-red-50 border-red-500/20`, texto `text-red-600` |
| **Neto** | ARS format, signo ± | `KpiCard` variant `default` (con color condicional) | `bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700` |
| **Por Cobrar** | ARS format, conteo de pedidos | `KpiCard` variant `amber` | `bg-amber-50 border-amber-500/20`, texto `text-amber-600` |
| **Por Pagar** | ARS format, conteo de deudas | `KpiCard` variant `rose` | `bg-rose-50 border-rose-500/20`, texto `text-rose-600` |

**Diseño de la fila de KPIs:**
- Grid responsivo: 1 columna en móvil, 2 en tablet, 5 en desktop (`grid grid-cols-1 lg:grid-cols-5 gap-3`)
- Cada card: `rounded-2xl border border-slate-200 dark:border-slate-700 p-3 shadow-sm`
- Label: `text-[7px] font-black uppercase text-slate-400 tracking-widest` (mayúsculas espaciadas)
- Valor: `text-sm font-black tabular-nums` (fuente de dígitos alineados)
- Subtexto (tendencia): `text-[8px] text-slate-400 font-medium mt-0.5`
- Ícono: Lucide-react con color de variante (`w-3 h-3 {color}`)

**Indicadores de tendencia:**
- % vs período anterior mostrado debajo del valor
- Color verde (emerald) para positivo, rojo (red) para negativo
- Flecha implícita en el diseño visual del icono

## C. Diseño Visual — Tokens y Componentes

### Tokens de Marca (Tailwind v4)

Los tokens siguen el palet existente del códigobase, con énfasis en la dirección de recibo (fondo marfil, acentos ámbar):

```
--brand-primary: brand (personalizado, definido en tailwind config)
--success: emerald (positivos, ganancias)
--danger: rose / rojo (negativos, pérdidas)
--warning: amber (atención, por vencer/vencer)
--neutral: slate-50 a slate-900 (fondo, texto)
--background: slate-50 / slate-100 (light), slate-950 / slate-800 (dark)
--card: white / slate-900 (cards normales), emergentes con sombras brand/20
```

### Paleta de Colores por Función

| Función | Fondo | Borde | Texto | Icono |
|---------|-------|-------|-------|-------|
| Ingresos | `bg-emerald-50 dark:bg-emerald-900/20` | `border-emerald-200 dark:border-emerald-800/50` | `text-emerald-600 dark:text-emerald-400` | `TrendingUp` color `text-emerald-500` |
| Egresos | `bg-red-50 dark:bg-red-900/20` | `border-red-200 dark:border-red-800/50` | `text-red-600 dark:text-red-400` | `Banknote` color `text-red-500` |
| Neto | Condicional: blue si ≥0, rojo si <0 | `border-blue-200 dark:border-blue-800/50` / `border-red-200 dark:border-red-800/50` | `text-blue-600 / text-red-600` | `Activity` color condicional |
| Por Cobrar | `bg-amber-50 dark:bg-amber-900/20` | `border-amber-200 dark:border-amber-800/50` | `text-amber-600 dark:text-amber-400` | `Clock` color `text-amber-500` |
| Por Pagar | `bg-rose-50 dark:bg-rose-900/20` | `border-rose-200 dark:border-rose-800/50` | `text-rose-600 dark:text-rose-400` | `Truck` color `text-rose-500` |
| Margen Stock | `bg-indigo-50 dark:bg-indigo-900/20` | `border-indigo-200 dark:border-indigo-800/50` | `text-indigo-600 dark:text-indigo-400` | `Target` color `text-indigo-500` |

### Componentes Reutilizables

1. **`KpiCard`** — Ya existe en `src/shared/components/ui/KpiCard.tsx` con 6 variantes (`default`, `dark`, `emerald`, `amber`, `rose`, `brand`). Usar `cn()` utility para combinar clases.

2. **`Tabs`** — Componente en `src/shared/components/ui/Tabs.tsx` usando `useState` interno para estado activo. Soporte opcional de badges. Clases mergeadas con `className`.

3. **Gráficos Recharts** — Patrones existentes en `FinancialDashboard.tsx`:
   - `BarChart`, `Bar`, `XAxis`, `YAxis`, `Tooltip`, `ResponsiveContainer`, `CartesianGrid`
   - Líneas y áreas con gradientes `bg-emerald-500 rounded-t-sm transition-colors`
   - Tooltips hidden por defecto, visibles en hover (`group-hover:block`)

4. **Typography utility patterns** (del códigobase):
   - `text-[10px]/text-[11px]/text-[9px]` — labels pequeños
   - `tracking-wider/tracking-widest` — mayúsculas espaciadas
   - `font-black` — peso heavy para contraste
   - `tabular-nums` — alineación de dígitos monetarios
  - `uppercase` — para etiquetas de categoría

### Dirección de Marca del Recibo (referencia visual)

Fondo: `#fffdf6` (marfil)
Acentos: ámbar (marrón cálido)
Fuente: serif, mayúsculas espaciadas
Logo: `RaicesLogo`
Aplicar estos tokens en el nuevo módulo mediante variables CSS o clases Tailwind personalizadas cuando sea necesario.

### Modo Oscuro (dark mode)

Todos los componentes ya soportan dark mode mediante las clases `dark:bg-slate-800`, `dark:text-white`, `dark:border-slate-700`, etc. Los tokens de color ya tienen variantes `dark:` definidas.

## D. Orden de Construcción — Pasos Microscópicos (5-10 min cada uno)

Siga este orden secuencial. Cada paso es independiente y puede completarse en una sesión de baja energía:

| Paso | Tarea | Tiempo estimado | Dependencias |
|------|-------|-----------------|--------------|
| **1** | Definir el archivo de rutas `src/shared/routes/economicRoutes.ts` mapeando paths a nombres de módulo (usar helper `getModuleForPath` existente como referencia) | 5 min | Ninguna |
| **2** | Agregar la nueva entrada de navegación en `Sidebar.tsx` para "Centro Económico" (item destacable con variante `brand` o `indigo`) | 5 min | Paso 1 |
| **3** | Crear el componente `EconomicDashboard.tsx` con la estructura shell: header, fecha range, alerts banner, y grid de KPIs | 10 min | Paso 2 |
| **4** | Implementar los 5 KPIs iniciales usando componentes `KpiCard` con variantes `emerald`, `red`, `amber`, `rose`, `default` | 10 min | Paso 3 |
| **5** | Agregar la sección de tabs (`Resumen`, `P&L`, `Análisis`, `Cotizaciones`, `Caja`, `Proyecciones`) usando componente `Tabs` existente | 10 min | Paso 3 |
| **6** | Implementar la pestaña `Resumen` con tarjetas de métricas y gráficos de tendencia mensual (Recharts) | 10 min | Paso 5 |
| **7** | Implementar la pestaña `P&L` con resumen ingresos/egresos/netos y barras por categoría | 10 min | Paso 5 |
| **8** | Implementar la pestaña `Análisis` con desglose por categoría, unidad de negocio y aging receivables/payables | 10 min | Paso 5 |
| **9** | Implementar la pestaña `Cotizaciones y Remitos` (lista simple con estado, montos) | 10 min | Paso 5 |
| **10** | Implementar la pestaña `Caja y Tesorería` con movimientos, transferencias y saldos | 10 min | Paso 5 |
| **11** | Implementar la pestaña `Proyecciones` con escenarios de flujo de caja (próximos 3 meses) | 10 min | Paso 5 |
| **12** | Agregar modales de edición/registro de transacciones (usar patrones existentes en `FinancialDashboard.tsx`) | 10 min | Paso 1-5 |
| **13** | Tests de integración básicos y verificación de modo oscuro | 10 min | Todos los pasos anteriores |

**Nota importante:** Cada paso produce un artefacto funcional que puede ser revisado independientemente. Si en un día de baja energía solo se completan los pasos 1-3, el trabajo está completo para esa sesión. Los pasos siguientes se reanudan en el próximo bloque.

### Validación antes de ejecutar

- Cada paso tiene ≤3 sub-accciones directamente asociadas
- Si un paso requiere más de 3 decisiones o tiene riesgo de ruptura, detener y consultar
- Los componentes existentes (`KpiCard`, `Tabs`, `Sidebar` helper) deben reutilizarse sin modificaciones críticas
- El patrón de "validar antes de ejecutar" se aplica: si algo tiene >3 pasos o puede fallar, preguntar antes de continuar

### Priorización

- **Primero:** Terminar KPIs de la pantalla de Resumen (paso 4) — brinda valor inmediato
- **Segundo:** Tabs navigation (paso 5) — estructura el módulo
- **Tercero:** Contenido de cada pestaña — se pueden fasespear si el alcance es muy amplio
- **Postergar:** Configuración económica avanzada, integraciones con Supabase RLS, reportes CSV completos (son "pedidos complejos")

## E. Checklist de Consistencia con el Códigobase

- [x] Usar Tailwind CSS v4 con clases `dark:` para modo oscuro
- [x] Lucide-react icons para todos los símbolos visuales
- [x] KpiCard con sus 6 variantes existentes (no crear nuevas variantes)
- [x] Tabs componente existente con uso de `useState` interno
- [x] Formato moneda `ARS` desde `src/shared/utils/format`
- [x] Tracking `uppercase` y peso `font-black` para labels
- [x] Grid responsivo: `grid-cols-1 lg:grid-cols-5 gap-3`
- [x] Bordas `rounded-2xl`, sombras `shadow-sm`, `shadow-lg`
- [x] Colores brand/emerald/red/amber/rose/indigo consistentes con sidebar highlight patterns
- [x] Sin nuevas dependencias — todo usa libreríasalready en `package.json`
- [x] Cumplir regla "sublimation params son fijos (180°C)" — NO ajustar parámetros visuales sin autorización
- [x] Marcar pasos como "bloqueados" si hay duda, no adivinar

## F. Próximos Pasos Después de Esta Propuesta

Una vez aprobada esta arquitectura de información y diseño visual:

1. **Ejecutar Paso 1** — Crear archivo de rutas
2. **Ejecutar Paso 2** — Registrar en sidebar
3. **Ejecutar Paso 3-4** — Pantalla de Resumen con KPIs
4. **Iterar los pasos 5-11** — Rellenar las pestañas subsiguientes
5. **Validar con el usuario** — Ajustar colores, agrupación o flujo antes de completar

*Este documento no modifica ningún archivo de código. Cumple la constraint "Sin ediciones de código" mientras entrega la arquitectura completa para implementación futura.*