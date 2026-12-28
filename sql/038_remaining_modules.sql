-- Migración 038: Subsidiario - Crear tablas faltantes para sublimationjobs, blanks, mockups, resellers

CREATE TABLE IF NOT EXISTS sublimation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  order_id UUID REFERENCES orders(id),
  design_id UUID REFERENCES design_storage(id),
  status VARCHAR(20) DEFAULT 'PENDING',
  quantity INTEGER DEFAULT 0,
  actual_cost_total NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);
ALTER TABLE sublimation_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Sublimation jobs own company" ON sublimation_jobs FOR SELECT USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_sublimation_jobs_company_status ON sublimation_jobs(company_id, status);
CREATE INDEX IF NOT EXISTS idx_sublimation_jobs_order ON sublimation_jobs(order_id);

CREATE TABLE IF NOT EXISTS textile_blanks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  name TEXT NOT NULL,
  category VARCHAR(50),
  stock_quantity INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);
ALTER TABLE textile_blanks ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Textile blanks own company" ON textile_blanks FOR SELECT USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_textile_blanks_company ON textile_blanks(company_id);

CREATE TABLE IF NOT EXISTS mockup_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  name TEXT NOT NULL,
  design_id UUID REFERENCES design_storage(id),
  status VARCHAR(20) DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);
ALTER TABLE mockup_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Mockups own company" ON mockup_templates FOR SELECT USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_mockup_templates_company ON mockup_templates(company_id);

CREATE TABLE IF NOT EXISTS reseller_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  reseller_id UUID REFERENCES customers(id),
  amount NUMERIC DEFAULT 0,
  status VARCHAR(20) DEFAULT 'PENDING',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);
ALTER TABLE reseller_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "Reseller tx own company" ON reseller_transactions FOR SELECT USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_reseller_transactions_company ON reseller_transactions(company_id);
