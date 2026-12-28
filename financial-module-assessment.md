# Módulo Financiero "Raíces" - Assessment Checklist

**Contexto**: Taller argentino de impresión 3D (PLA/PETG) y sublimación (tazas cerámica/polímero) - ERP multi-tenant en React. Pesos argentinos, IVA 21%, entregas con saldo pendiente, compras de insumos.

---

## 1. KPIs de portada: Los 5-7 que el taller necesita ver cada mañana

| KPI | Fórmula | Estado |
|-----|---------|--------|
| **Caja disponible** | `Balance = Income - Expenses + MoneyInStreet + StockCost` | **EXISTE HOY** - En `useFinanceStore.ts` línea 312-313, calculado como `balance + moneyInStreet + stockCost` |
| **Saldo a cobrar (Pending Receivables)** | `Σ(pedidos donde total > advance_payment) → (total - advance)` | **EXISTE HOY** - `useFinanceStore.ts` línea 248-253, filtra pedidos pendientes y calcula balance > 0 |
| **Saldo a pagar (Pending Payables)** | `Σ(deudas proveedores donde status ≠ PAGADA) → (amount - paid_amount)` | **EXISTE HOY** - `useFinanceStore.ts` línea 300-301, usa tabla `supplier_debts` |
| **Utilidad mes** | `Income_month - Expenses_month` | **EXISTE HOY** - `useFinanceStore.ts` línea 151-155 (treasury) + línea 173-177 (monthlyTrend) |
| **Margen por tipo de producto** | `Σ(ingresos por tipo) - Σ(costos por tipo)` | **PARCIAL** - `ProfitabilityDashboard.tsx` muestra margen por categoría (línea 180-190) pero no desglosa 3D vs sublimación por unidad |
| **Punto de equilibrio del mes** | `Breakeven = FixedExpenses / AvgMarginPct` | **FALTA** - No hay cálculo de puntos de equilibrio ni de costos fijos vs variables diferenciados |
| **Costo unitario efectivo** | `Costo material + Costo tiempo + Costo energía` por tipo de producción | **PARCIAL** - Filamentos tienen costo/kg (FilamentsPage) y calculadora 3D tiene pressTime/pressPower (CostCalculator.tsx) pero no fórmula unificada por tipo de producción |

---

## 2. Estados contables

| Estado | Qué cubre | Prioridad | Estado |
|--------|-----------|-----------|--------|
| **P&L mensual** | Ingresos, egresos, neto por mes (últimos 12) | **PRIMERO** - Ya existe en `monthlyTrend` en `useFinanceStore.ts` línea 157-177. Los datos vienen de la tabla `treasury`. | **EXISTE HOY** |
| **Flujo de caja (método directo)** | Entradas/salidas de efectivo reales, no contables | **SEGUNDO** - Parcial: `todayActivity` (línea 143-148) muestra ingresos/egresos de Hoy. Faltaría un reporte de flujo de caja agregado que distinga cobros vs. facturación. | **PARCIAL** - Métricas de tesorería existen, pero no un reporte de flujo de caja directo completo |
| **Balance simplificado** | Activos (caja + stock) = Pasivos + Patrimonio | **TERCERO** - Existe `patrimonio = balance + moneyInStreet + stockCost` (línea 313). Es un balance simplificado (sin activos fijos, pasivos formales). | **EXISTE HOY** (versión simplificada) |

**¿Por qué este orden?** El P&L es la base, luego el flujo de caja para liquidez, y el balance para posición patrimonial. Empezar por el P&L es estándar y ya está casi listo.

---

## 3. Cuentas por cobrar

| Aspecto | Qué cubre | Estado |
|---------|-----------|--------|
| **Quién debe qué** (clientes con remito sin saldo cubierto) | Pedidos pendientes donde `total_amount > advance_payment` | **EXISTE HOY** - `useFinanceStore.ts` línea 249-253 calcula `pendingReceivables` y `agingReceivables` (0-30/31-60/61-90/90+ días, línea 256-291) |
| **Pagos a cuenta / señas** | `advance_payment` por pedido | **EXISTE HOY** - Almacenado en `orders` tabla, consultado en línea 237, Mostrado en `FinancialDashboard.tsx` línea 470 y `OrderCard.tsx` línea 209-210 |
| **Recordatorios** | Sistema de avisos por antigüedad | **FALTA** - La aging bucket structure existe (línea 257-262) pero no hay generación de recordatorios automáticos ni UI de recordatorios |

---

## 4. Cuentas por pagar

| Aspecto | Qué cubre | Estado |
|---------|-----------|--------|
| **Proveedores sin pago** | Deudas `supplier_debts` donde `status ≠ PAGADA` | **EXISTE HOY** - Tabla `supplier_debts` consultada línea 129, aging calculado línea 294-309 (0-30/31-60/61-90/90+ días) |
| **Prioridad de pago** | Qué proveedores pagar primero (por antigüedad/monto) | **PARCIAL** - Los buckets de aging existen pero no hay UI de prioridad ni algoritmo de decisión |
| **Estado de entrega vs pago** | Relación con remitos/órdenes | **FALTA** - No hay vinculación explícita entre deudas proveedores y órdenes de entrega |

---

## 5. Costos y utilidades

| Aspecto | Fórmula | Estado |
|---------|---------|--------|
| **Costo unitario impresión 3D** | `material_cost + (pressTime × pressPower/1000 × electricityCost) + amortization` | **PARCIAL** - `CostCalculator.tsx` línea 191-202 calcula `chElec` y `ch` (electricidad + amortización prensa) pero: <br>• No tiene costo de material por gramo automático <br>• No distingue PLA vs PETG en costos energéticos <br>• `pressTime` es editable pero no hay modelo de tiempo estándar |
| **Costo unitario sublimación** | `costo_taza + costo_transfer + (180°C × tiempo × potencia/1000) ` | **PARCIAL** - `SublimationCalculator.tsx` existe pero: <br>• Los parámetros de 180°C son fijos (como dice el CLAUDE.md) <br>• No tiene fórmula de costo por taza transfer + tiempo <br>• Falta costo de mano de obra/time por pieza |
| **Margen por ítem** | `Precio_venta - Costo_unitario` | **EXISTE HOY** - `avgMargin` en metrics (línea 230) y margen por categoría en ProfitabilityDashboard (línea 188-190), pero no por unidad individual |
| **Punto de equilibrio del mes** | `FixedExpenses / (1 - AvgMargin/100)` | **FALTA** - No hay cálculo de fixed expenses diferenciados ni punto de equilibrio |

---

## 6. Fiscal: IVA 21%

| Aspecto | Qué cubre | Estado |
|---------|-----------|--------|
| **IVA imputado/deducible** | Cobrar IVA 21% en ventas, deducir en compras | **EXISTE HOY** - El `iva: 21` está en `Print3DCalculator.tsx` línea 107 y `SublimationCalculator.tsx` línea 73. Los filtros de transactions por categoría IVA están en `useFinanceStore.ts` pero no mostrado en el reporte de métricas principales. |
| **Qué dejar manual** | Cálculo de IVA por diferencias cambiarias, operaciones exentas | **EXISTE HOY** - El IVA se cobra/ aplica automáticamente en calculadoras, pero el reporte fiscal completo (lista de operaciones gravadas/exentas) no está en el dashboard. |
| **Reporte de IVA por período** | Listing por mes para declaración | **PARCIAL** - Se podría construir sobre `monthlyTrend` y categorías de transactions, pero no hay un reporte dedicado. |

---

## 7. Higiene de caja

| Aspecto | Qué cubre | Estado |
|---------|-----------|--------|
| **Categorías de gasto** | INSUMOS, SERVICIOS, MAQUINARIA (ver línea 18 de FinancialDashboard.tsx) | **EXISTE HOY** - Categorías vienen de la tabla `treasury` y `category` field en transactions |
| **Gastos recurrentes** | Renta, servicios básicos | **PARCIAL** - Transactions categorizadas pueden tener `category = SERVICIOS` o `INSUMOS`, pero no hay un tracking de recurrencia ni identificación automática de gastos fijos mensuales |
| **Piso de caja mínima** | Nivel mínimo de caja para operar | **FALTA** - No hay configuración de piso de caja ni alertas cuándo se aproxima al mínimo |

---

## 8. Reportes imprimibles/compartibles por WhatsApp

| Reporte | Qué contiene | Estado |
|---------|--------------|--------|
| **Resumen diario** | Caja neto, pending receivables, pending payables, actividad hoy | **EXISTE HOY** - `FinancialDashboard.tsx` sección "Resumen" línea 375-379 muestra estos 4 KPIs en formato ARS |
| **Envejecimiento de deudas** (Cobrar/Pagar) | Qué clientes/proveedores deben y desde cuándo | **PARCIAL** - `agingReceivables` y `agingPayables` buckets existen (línea 257-262, 294-299) pero no hay un reporte compilado para WhatsApp |
| **Margen por producto** | Qué productos son más/menos rentables | **PARCIAL** - `ProfitabilityDashboard.tsx` línea 254-257 muestra "Productos por categoría" con valor venta/costo/margen, pero solo por categoría no por tipo de producción (3D vs sublimación) |

**Los 3 más valiosos para WhatsApp:**
1. **Resumen diario** (caja neta + saldos cobrar/pagar) - YA LISTO
2. **Estado de pedidos pendientes** (quién debe cuánto y hace cuántos días) - PARCIAL (tiene aging pero no UI compilada)
3. **Margen bruto por tipo de producción** (3D vs sublimación) - FALTA (aún no desglosado por tipo)

---

## Resumen Ejecutivo

| Categoría | EXISTE HOY | PARCIAL | FALTA |
|-----------|------------|---------|-------|
| KPIs de portada | 3 de 7 (caja, saldo cobrar, saldo pagar) | 2 (utilidad mes, costo unitario) | 2 (margen por tipo, punto equilibrio) |
| Estados contables | 3 de 3 (P&L, balance simplificado) | 1 (flujo de caja directo) | 0 |
| Cuentas por cobrar | 2 de 3 (quién debe, pagos a cuenta) | 0 | 1 (recordatorios) |
| Cuentas por pagar | 1 de 3 (deudas proveedores) | 1 (aging buckets) | 1 (prioridad de pago) |
| Costos y utilidades | 1 de 5 (margen stock avg) | 2 (costo unitario básico) | 2 (break-even, costo por tipo) |
| Fiscal | 1 de 1 (IVA 21% en calculadoras) | 0 | 0 |
| Higiene de caja | 1 de 3 (categorías de gasto) | 1 (tracking expenses) | 1 (piso de caja mínima) |
| Reportes WhatsApp | 1 de 3 (resumen diario) | 1 (envejecimiento básico) | 1 (margen por tipo) |

**Próximos pasos recomendados (orden de prioridad):**
1. **Completar costo unitario por tipo de producción** (3D: material+tiempo+energía; sublimación: taza+transfer+180°C tiempo) - mayor impacto en decisiones
2. **Añadir punto de equilibrio y fixed expenses tracking** - para planificación mensual
3. **Implementar recordatorios de cobro/pago por aging** - mejora flujo de caja
4. **Construir reporte WhatsApp de "Estado de Cobros"** - valor inmediato para el taller