-- 040_disable_sublimation_raices3d.sql
-- Desactiva el módulo sublimation para RAICES 3D, manteniendo el resto activo.
-- El filtrado por company_id ya está garantizado por RLS en todas las tablas.
-- Upsert idempotente: re-ejecutable sin riesgo.

DO $$
DECLARE
  c3d_id UUID;
BEGIN
  SELECT id INTO c3d_id FROM companies WHERE name = 'RAICES 3D';

  IF c3d_id IS NULL THEN
    RAISE NOTICE 'WARNING: company RAICES 3D no encontrada - verifique el nombre exacto';
    RETURN;
  END IF;

  INSERT INTO company_modules (company_id, module_code, enabled, updated_at)
  VALUES
    (c3d_id, 'orders',      true,  now()),
    (c3d_id, 'quotes',      true,  now()),
    (c3d_id, 'catalog',     true,  now()),
    (c3d_id, 'sublimation', false, now()),
    (c3d_id, 'printjobs',   true,  now()),
    (c3d_id, 'mockups',     true,  now()),
    (c3d_id, 'crm',         true,  now()),
    (c3d_id, 'inventory',   true,  now()),
    (c3d_id, 'finance',     true,  now())
  ON CONFLICT (company_id, module_code)
  DO UPDATE SET
    enabled    = EXCLUDED.enabled,
    updated_at = now();

  RAISE NOTICE 'OK: RAICES 3D (id=%) configurada - sublimation desactivada, resto activo', c3d_id;
END $$;
