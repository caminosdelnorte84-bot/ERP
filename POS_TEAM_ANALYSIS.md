# Diagnóstico Express — Terminal POS "Raíces"

Basado en el análisis de los archivos del módulo POS:

## Hallazgos clave (5-8 bullets):

1. **Doble formato de moneda inconsistente**: `src/shared/utils/format.ts` define `ARS` con `maximumFractionDigits: 0` (entero) y `ARS_2` con `minimumFractionDigits: 2` (con centavos). El componente `POSDashboard.tsx` usa `ARS` para display pero el recibo usa `formatAmount` que mapea a `ARS_2`. Esto puede causar montos en pantalla distintos a los del recibo (línea 128, 134, 165, 166, 175, 194).

2. **Validación de stock frágil en `addToCart`**: En `POSDashboard.tsx:238` la condición `existing.qty >= variant.finished_qty` impide agregar más unidades una vez alcanzado el stock, pero no previene la venta de ítems con stock 0. El grid muestra stock con colores (verde/ámbar/rojo) pero la lógica de carrito no bloquea totalmente al agregar cuando `finished_qty` es 0 (línea 238-240).

3. **Carrito perdido al recargar**: `loadHeldCart()` y `saveHeldCart()` usan `localStorage` (línea 71-80), pero si el usuario cierra la pestaña sin hacer checkout, el carrito se pierde a menos que antes se llamó a `holdSale()`. No hay recuperación automática del carrito guardado al reabrir la terminal.

4. **Atajos de teclado sin accesibilidad visible**: F2 (buscar), F9 (checkout) y +/- (cantidad) están implementados en `useEffect` (línea 392-435) pero no hay indicadores visuales de estos atajos en la UI. Un usuario nuevo no descubriría estas funcionalidades sin leer el código.

5. **Cliente corriente requiere selección obligatoria**: En `handleCheckout` (línea 303-306) si hay pago por cuenta corriente es obligatorio seleccionar un cliente, pero el selector `CustomerSelector` (línea 675-797) permite crear clientes "de ejemplo" con `Date.now()` o leave el campo vacío, lo que puede generar ventas sin datos reales del cliente.

6. **Índices de pago inestables**: En `PaymentSelector` usa `payments.map((p, i) => ...)` y `removePayment(i)` (línea 898). Si se remueve un pago en medio, los índices cambian y los pagos restantes pueden referenciar importes incorrectos. No hay key basada en `method_id` sino en índice numérico.

7. **Descuento aplicado doble en resumen**: En `POSDashboard:121-128` el descuento se calcula sobre `cartTotal` pero el `subtotal` mostrado es `cartTotal - discount`. Luego en el recibo (línea 182-186) se muestra `subtotal` y descuento por separado, pero el `grandTotal` ya incluye el descuento restado, lo que podría confundir al usuario sobre el cálculo real.

8. **Falta validación de precio en `CartItemCard`**: En `CartItemCard.tsx:35` el precio se muestra con `$item.price.toLocaleString('es-AR')` sin validar si es `null` o `undefined`, lo que podría renderizar "NaN" o valores incorrectos si el carrito tiene ítems con precio 0 o nulo.

---

# Nómina de Equipos (máximo 3)

## Equipo 1: "Equipo Cobros"

- **Alcance**: Flujo completo de cobro: selección de cliente, métodos de pago, descuentos, emisión de recibo y registro en CRM.
- **Archivos que toca**:
  - `src/modules/pos/POSDashboard.tsx` (líneas 95-390: lógica de checkout, pagos, descuentos)
  - `src/modules/pos/components/PaymentSelector.tsx` (selector de métodos de pago)
  - `src/modules/pos/components/CustomerSelector.tsx` (selección/cliente creación)
  - `src/modules/pos/components/Receipt.tsx` (formato y impresión de recibo)
- **Tareas micro (5-10 min cada una), ordenadas por prioridad**:
  1. **Fijar formato de moneda consistente**: Cambiar todas las referencias a `ARS` por `ARS_2` en `POSDashboard.tsx` para que display y recibo usen el mismo formato de 2 decimales. Verificación: montos en pantalla coinciden con el recibo impreso.
  2. **Añadir indicador visual de atajos de teclado**: Agregar una línea pequeña tipo "F2=buscar · F9=checkout · +/-=cantidad" en el header del panel de productos. Verificación: texto visible en la UI.
  3. **Bloquear agregar items con stock 0**: Agregar validación en `addToCart` para verificar `variant.finished_qty > 0` antes de permitir agregar. Verificación: intentar agregar un item sin stock muestra warning.

---

## Equipo 2: "Equipo Inventario"

- **Alcance**: Visibilidad y control de stock en el terminal: umbrales, colores, y prevención de ventas sobre stock.
- **Archivos que toca**:
  - `src/modules/pos/POSDashboard.tsx` (líneas 50-59: umbrales, 55-59: getStockColor, 577-593: rendering del grid con colores de stock)
  - `src/modules/pos/components/CartItemCard.tsx` (validación de qty máximo vs stock)
  - `src/shared/utils/format.ts` (puede agregar helper de reporte de stock)
- **Tareas micro (5-10 min cada una), ordenadas por prioridad**:
  1. **Mostrar umbral de stock crítico en el grid**: El color rojo ya aparece cuando `finished_qty <= 2` (línea 56) pero no se muestra el número crítico en la tarjeta. Agregar display "CRÍTICO" cuando `qty <= STOCK_THRESHOLDS.critical`. Verificación: tarjeta muestra alerta visual roja con texto "CRÍTICO".
  2. **Impedimentar checkout con items stock crítico**: En `handleCheckout` agregar validación que impidaprocesar la venta si algún item del carrito tiene stock <= 2. Verificación: intento de checkout con stock bajo bloquea con warning.
  3. **Añadir contador de stock bajo en header**: Sumar un badge en el header de "Mercadería" que muestre cantidad total de items con stock bajo en el carrito. Verificación: badge muestra número correcto al agregar items con stock bajo.

---

## Equipo 3: "Equipo Flujo Venta"

- **Alcance**: Mejorar la experiencia de usuario del flujo de venta: atajos, limpieza de carrito y indicadores de progreso.
- **Archivos que toca**:
  - `src/modules/pos/POSDashboard.tsx` (atajos F2/F9/Escape, línea 392-435, holdSale, clearCart)
  - `src/modules/pos/components/CartItemCard.tsx` (interacciones de item)
  - `src/modules/pos/components/ProductSearchCard.tsx` (no encontrado — revisar ruta)
- **Tareas micro (5-10 min cada una), ordenadas por prioridad**:
  1. **Mostrar atajos de teclado en el header**: Agregar línea "F2=búsqueda · F9=checkout · +/-=cantidad" visible en el área superior del panel. Verificación: texto aparece debajo del título "Mercadería".
  2. **Mejorar mensaje de carrito vacío**: Cambiar "Carrito vacío" por "Agarrá tus primeras prendas" con acción sugerida. Verificación: mensaje empático aparece cuando cart.length === 0.
  3. **Añadir confirmación antes de limpiar carrito**: Agregar `confirm("¿Seguro que querés limpiar el carrito?")` en el botón clearCart. Verificación: diálogo aparece al hacer click en "Limpiar".

---

# QUICK WIN ÚNICO

**Fijar formato de moneda consistente entre display y recibo** (tarea del Equipo 1, prioridad 1).

**Impacto**: Alto — evita que el cliente se lleve un susto al ver el recibo impreso con montos distintos a los mostrados en pantalla. El cambio es sencillo: reemplazar `ARS` por `ARS_2` en las 6 ubicaciones donde se formatea dinero en `POSDashboard.tsx` (líneas 128, 134, 165, 166, 175, 194) y en `Receipt.tsx` donde se usa `formatAmount`. **Esfuerzo**: ~3 minutos. **Verificación**: Imprimir recibo después del cambio muestra los mismos centavos que la pantalla.

---

# Riesgo de Despliegue

**Conflicto de archivos entre equipos**: Todos los tres equipos tocan `src/modules/pos/POSDashboard.tsx`, que es el archivo central del terminal.

- **Secuencia recomendada para evitar conflictos**:
  1. **Equipo 1 primero** — tarea de formato de moneda (afecta líneas de cálculo y display)
  2. **Equipo 2 segundo** — tareas de stock (afectan rendering del grid y validaciones de checkout)
  3. **Equipo 3 tercero** — atajos y UI (afectan useEffect y headers)

Si el Equipo 1 cambia la estructura de cómo se calcula `cartTotal`, `subtotal`, `discount`, `iva`, `grandTotal`, los equipos 2 y 3 deben re-leer el archivo después del paso 1 para no pisar cambios. La recomendación es que el Equipo 1 comite/termina su tarea antes de que los otros empiecen, o trabajen en ramas separadas con merge ordenado.

No hay conflictos directos en los componentes auxiliares (`PaymentSelector.tsx`, `CustomerSelector.tsx`, `CartItemCard.tsx`) ya que cada equipo toca partes distintas, pero el archivo central `POSDashboard.tsx` requiere coordinación en el orden arriba especificado.