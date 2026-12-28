-- Migración 040: Persistencia POS (held cart + recientes) y paginación UI base
CREATE TABLE IF NOT EXISTS pos_held_carts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  user_id UUID REFERENCES auth.users(id),
  items JSONB DEFAULT '[]',
  held_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE pos_held_carts ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Own company" ON pos_held_carts FOR SELECT USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE TABLE IF NOT EXISTS pos_sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  customer_id UUID REFERENCES customers(id),
  total_amount NUMERIC DEFAULT 0,
  items JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE pos_sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Own company" ON pos_sales FOR SELECT USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));
