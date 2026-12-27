-- Migración 037: Rate limiting de login (5 intentos fallidos → 15min cooldown)
-- Persiste en la DB para que el bloqueo aplique entre dispositivos y sesiones.

CREATE TABLE IF NOT EXISTS login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_hash TEXT NOT NULL,  -- hash del email, NO guardamos el email crudo
  ip_address INET,
  success BOOLEAN NOT NULL,
  attempted_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_email_hash_time
  ON login_attempts(email_hash, attempted_at DESC);

-- Función para contar intentos fallidos recientes
-- Más de 5 fallos en 15 minutos = bloqueado.
CREATE OR REPLACE FUNCTION check_login_rate_limit(p_email_hash TEXT)
RETURNS TABLE (allowed BOOLEAN, attempts INT, retry_after_seconds INT)
LANGUAGE plpgsql
AS $$
DECLARE
  v_attempts INT;
  v_oldest_attempt TIMESTAMPTZ;
  v_window_minutes CONSTANT INT := 15;
  v_max_attempts CONSTANT INT := 5;
BEGIN
  SELECT COUNT(*), MIN(attempted_at)
  INTO v_attempts, v_oldest_attempt
  FROM login_attempts
  WHERE email_hash = p_email_hash
    AND success = false
    AND attempted_at > NOW() - (v_window_minutes || ' minutes')::INTERVAL;

  IF v_attempts >= v_max_attempts THEN
    RETURN QUERY SELECT
      false,
      v_attempts,
      CEIL(EXTRACT(EPOCH FROM (v_oldest_attempt + (v_window_minutes || ' minutes')::INTERVAL - NOW())))::INT;
  ELSE
    RETURN QUERY SELECT true, v_attempts, 0;
  END IF;
END;
$$;

-- Función para registrar un intento (éxito o fallo)
CREATE OR REPLACE FUNCTION log_login_attempt(
  p_email_hash TEXT,
  p_success BOOLEAN,
  p_ip INET DEFAULT NULL
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
AS $$
  INSERT INTO login_attempts (email_hash, success, ip_address)
  VALUES (p_email_hash, p_success, p_ip);
$$;

GRANT EXECUTE ON FUNCTION check_login_rate_limit TO anon, authenticated;
GRANT EXECUTE ON FUNCTION log_login_attempt TO anon, authenticated;

-- Habilitar RLS: nadie puede leer la tabla directamente,
-- solo se accede vía funciones SECURITY DEFINER.
ALTER TABLE login_attempts ENABLE ROW LEVEL SECURITY;

-- Política: denegar todo acceso directo
DROP POLICY IF EXISTS "Deny direct access to login_attempts" ON login_attempts;
CREATE POLICY "Deny direct access to login_attempts"
  ON login_attempts FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);
