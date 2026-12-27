-- Migración 034: Sistema de auditoría centralizado
-- Tabla + índices + RLS + trigger para logging automático

CREATE TABLE IF NOT EXISTS audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id),
  user_id UUID REFERENCES auth.users(id),
  action VARCHAR(50) NOT NULL,
  table_name VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para consultas típicas (por empresa, por tabla, por fecha)
CREATE INDEX IF NOT EXISTS idx_audit_log_company_id ON audit_log(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_table_record ON audit_log(table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);

-- Habilitar RLS
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Política: usuarios sólo pueden ver el log de su propia empresa
DROP POLICY IF EXISTS "Users can view own company audit log" ON audit_log;
CREATE POLICY "Users can view own company audit log"
  ON audit_log FOR SELECT
  USING (company_id = (SELECT company_id FROM profiles WHERE id = auth.uid()));

-- Política: inserciones se realizan vía función SECURITY DEFINER (no directo desde el cliente)
DROP POLICY IF EXISTS "No direct inserts to audit log" ON audit_log;
CREATE POLICY "No direct inserts to audit log"
  ON audit_log FOR INSERT
  WITH CHECK (false);

-- Función helper para registrar un evento de auditoría
CREATE OR REPLACE FUNCTION log_audit_event(
  p_company_id UUID,
  p_action VARCHAR,
  p_table_name VARCHAR,
  p_record_id UUID,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO audit_log (
    company_id, user_id, action, table_name,
    record_id, old_values, new_values
  ) VALUES (
    p_company_id, auth.uid(), p_action, p_table_name,
    p_record_id, p_old_values, p_new_values
  )
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION log_audit_event TO authenticated;
