-- 042_enable_pieces_module.sql
-- Agrega el código de módulo 'pieces' a la restricción CHECK de company_modules.
-- La migración 035 solo permitía: orders, quotes, catalog, sublimation,
-- printjobs, mockups, crm, inventory, finance. Sin esto, insertar
-- module_code='pieces' es rechazado por la base de datos.

ALTER TABLE company_modules
  DROP CONSTRAINT company_modules_module_code_check;

ALTER TABLE company_modules
  ADD CONSTRAINT company_modules_module_code_check
  CHECK (module_code IN (
    'orders', 'quotes', 'catalog', 'sublimation',
    'printjobs', 'mockups', 'crm', 'inventory', 'finance',
    'pieces'
  ));

-- Habilita el módulo 'pieces' para la empresa Raíces 3D (tenant activo).
-- ON CONFLICT (company_id, module_code) evita duplicar si ya existía.
INSERT INTO company_modules (company_id, module_code)
SELECT c.id, 'pieces'
FROM companies c
WHERE c.name ILIKE '%raices%' OR c.name ILIKE '%raíces%'
ON CONFLICT (company_id, module_code) DO NOTHING;

-- Garantiza que la función RLS usada por la política auth_own_print_pieces
-- (migración 041, que omite el GRANT) sea ejecutable para los roles
-- Supabase. El DO tolera que la función viva en el esquema public o private.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc p
             JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE p.proname = 'user_company_id' AND n.nspname = 'private')
  THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION private.user_company_id() TO anon, authenticated';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_proc p
             JOIN pg_namespace n ON n.oid = p.pronamespace
             WHERE p.proname = 'user_company_id' AND n.nspname = 'public')
  THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.user_company_id() TO anon, authenticated';
  END IF;
END
$$;
