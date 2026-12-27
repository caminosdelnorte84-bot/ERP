-- Migración 035: Persistencia de movimientos de stock en base de datos
-- Reemplaza el uso de localStorage por una tabla auditable y multi-tenant

CREATE TABLE IF NOT EXISTS inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id),
  user_id UUID REFERENCES auth.users(id),
  product_id UUID NOT NULL REFERENCES products(id),
  variant_id UUID NOT NULL REFERENCES product_variants(id),
  type VARCHAR(20) NOT NULL CHECK (type IN ('sale', 'adjustment', 'production', 'reserve')),
  quantity_change INTEGER NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_company_id
  ON inventory_movements(company_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant_id
  ON inventory_movements(variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at
  ON inventory_movements(created_at DESC);

ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;

-- Política: cada empresa ve sólo sus movimientos
DROP POLICY IF EXISTS "Users can view own company inventory movements" ON inventory_movements;
CREATE POLICY "Users can view own company inventory movements"
  ON inventory_movements FOR SELECT
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Política: inserciones siempre a través del usuario autenticado y de su empresa
DROP POLICY IF EXISTS "Users can insert own company inventory movements" ON inventory_movements;
CREATE POLICY "Users can insert own company inventory movements"
  ON inventory_movements FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND company_id = (SELECT company_id FROM profiles WHERE id = auth.uid())
  );
