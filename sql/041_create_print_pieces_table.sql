-- 041_create_print_pieces_table.sql
-- Tabla para almacenar las piezas por trabajo de impresión 3D
-- Relacionada con el módulo sublimación y piezas de impresión

CREATE TABLE IF NOT EXISTS print_pieces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  print_job_3d_id UUID REFERENCES print_jobs_3d(id) ON DELETE CASCADE,
  piece_name TEXT NOT NULL,
  piece_quantity INTEGER NOT NULL DEFAULT 1,
  piece_unit TEXT,  -- 'und', 'm', 'kg'
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Defensivo: si una version anterior de print_pieces existe sin company_id,
-- la agrega ahora (idempotente). Sin esto, el indice y la politica fallan.
ALTER TABLE print_pieces
  ADD COLUMN IF NOT EXISTS company_id UUID REFERENCES companies(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_print_pieces_print_job_3d_id ON print_pieces(print_job_3d_id);
CREATE INDEX IF NOT EXISTS idx_print_pieces_company_id ON print_pieces(company_id);

-- Policy: users can only access print_pieces for their own company.
-- DO tolerante: si la politica ya existia (con cualquier condicion), se
-- descarta y se re-emite con el filtro de empresa correcto.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_policies
             WHERE schemaname = 'public' AND tablename = 'print_pieces'
               AND policyname = 'auth_own_print_pieces')
  THEN
    DROP POLICY "auth_own_print_pieces" ON print_pieces;
  END IF;
END
$$;

CREATE POLICY "auth_own_print_pieces" ON print_pieces
  FOR ALL USING (company_id = private.user_company_id())
  WITH CHECK (company_id = private.user_company_id());