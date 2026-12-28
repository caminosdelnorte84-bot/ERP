-- 048: treasury.customer_id — trazabilidad del cash application (O2C)
--
-- Los cobros de pedidos y las cuentas corrientes (PAGO) registran movimientos
-- INCOME en `treasury` con el customer_id de origen. Esa columna no existía:
-- los inserts la llevaban y fallaban en runtime. Esta migración la agrega.
--
-- Aplicar en Supabase (Dashboard → SQL Editor o psql) y luego regenerar
-- database.types.ts si usas el generador.

ALTER TABLE treasury
  ADD COLUMN IF NOT EXISTS customer_id UUID
  REFERENCES customers(id) ON DELETE SET NULL;

-- Búsqueda de movimientos de caja por cliente (dashboards de tesorería/CRM)
CREATE INDEX IF NOT EXISTS idx_treasury_customer_id
  ON treasury (customer_id)
  WHERE customer_id IS NOT NULL;
