-- ============================================================================
-- verify_041_043.sql  (SO LECTURA — no modifica nada)
-- Correr en el SQL Editor del Dashboard DESPUÉS de aplicar, en orden,
-- 041 → 042 → 043. Cada sección muestra su estado esperado.
-- ============================================================================

-- V1. Tabla print_pieces (041): debe existir, con 1 política RLS y 2 índices
SELECT to_regclass('public.print_pieces') IS NOT NULL AS table_exists,
       (SELECT string_agg(policyname, ',') FROM pg_policies
         WHERE schemaname = 'public' AND tablename = 'print_pieces') AS policies,
       (SELECT string_agg(indexname, ',') FROM pg_indexes
         WHERE schemaname = 'public' AND tablename = 'print_pieces') AS indexes;
-- ESPERADO: table_exists = true, policies incluye 'auth_own_print_pieces'

-- V2. Constraint de company_modules (042): debe incluir 'pieces'
SELECT pg_get_constraintdef(oid) AS constraint_def
FROM pg_constraint
WHERE conname = 'company_modules_module_code_check';
-- ESPERADO: CHECK (module_code IN (... 'inventory', 'finance', 'pieces'))

-- V3. Módulo pieces habilitado para el tenant Raíces (042)
SELECT c.name AS company, m.company_id, m.module_code
FROM company_modules m JOIN companies c ON c.id = m.company_id
WHERE m.module_code = 'pieces';
-- ESPERADO: 1 fila por cada empresa Raíces (si ya existía, igual 1 fila)

-- V4. Funciones endurecidas (043-B/C): el cuerpo debe validar empresa
--      (se muestra la firma para confirmar que es la sobrecarga correcta)
SELECT p.proname || '(' || pg_get_function_arguments(p.oid) || ')' AS signature,
       (pg_get_functiondef(p.oid) ILIKE '%caller_company_id%'
        OR pg_get_functiondef(p.oid) ILIKE '%Access denied%') AS hardened
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('create_order_atomic','update_product_stock_atomic',
                   'delete_product_variation','register_partial_delivery',
                   'reserve_inventory_stock','process_personalization_atomic');
-- ESPERADO: hardened = true; firmas: create_order_atomic(jsonb),
--          update_product_stock_atomic(uuid, numeric, uuid),
--          delete_product_variation(uuid, uuid), register_partial_delivery(uuid, jsonb),
--          reserve_inventory_stock(uuid, numeric), process_personalization_atomic(uuid, numeric)

-- V5. Grants: RPCs solo para authenticated (sin anon ni PUBLIC)
--      (firma incluida para identificar cada sobrecarga)
SELECT p.proname || '(' || pg_get_function_arguments(p.oid) || ')' AS signature,
       has_function_privilege('anon', p.oid, 'EXECUTE')          AS anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authed_exec
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('create_order_atomic','update_product_stock_atomic',
                   'delete_product_variation','register_partial_delivery',
                   'reserve_inventory_stock','process_personalization_atomic',
                   'consume_filament_grams','adjust_blank_stock')
ORDER BY p.proname, pg_get_function_arguments(p.oid);
-- ESPERADO: authed_exec = true en TODAS las sobrecargas;
--           anon_exec = false en TODAS

-- V6. RLS cerrado en las 7 tablas legacy (043-D): 0 políticas, RLS activo
SELECT t.tablename,
       c.relrowsecurity AS rls_enabled,
       (SELECT count(*) FROM pg_policies p
         WHERE p.schemaname = 'public' AND p.tablename = t.tablename) AS policy_count
FROM (VALUES ('3d_materials_stock'),('collections'),('deportiva_inventario'),
             ('inventario_central'),('movement_audit_log'),('productos_3d'),
             ('productos_textil')) AS t(tablename)
LEFT JOIN pg_class c ON c.relname = t.tablename AND c.relnamespace = 'public'::regnamespace
ORDER BY t.tablename;
-- ESPERADO: policy_count = 0 en las 7; rls_enabled = true

-- V7. Grants de user_company_id() (043-A): ejecutable para anon y authenticated
SELECT n.nspname AS schema,
       has_function_privilege('anon', p.oid, 'EXECUTE')          AS anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authed_exec
FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE p.proname = 'user_company_id';
-- ESPERADO: ambas true en el esquema donde viva (private o public)
