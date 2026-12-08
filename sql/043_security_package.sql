-- ============================================================================
-- 043_security_package.sql
-- Paquete de seguridad multi-tenant. Se aplica en orden, DESPUES de 005/031/
-- 033/041/042. No toca la BD en vivo por si solo: requiere `supabase db push`
-- (que exige aprobacion explicita del usuario). Idempoto en lo posible.
--
-- Contexto (auditoria 2026-12, Raices ERP / tenant Raices 3D):
--
--   A) GRANT de user_company_id() en 035:21 carece de prefix de esquema
--      (`GRANT EXECUTE ON FUNCTION user_company_id() ...`). Si la funcion vive
--      en `private`, ese GRANT resuelve a `public.user_company_id` y falla o
--      resuelve a otro esquema -> RLS se rompe. Se re-emite con DO tolerante a
--      private/public, mismo patron que 042.
--
--   B) create_order_atomic(order_payload JSONB) (sql/create_order_atomic.sql y
--      sql/003:194) es SECURITY DEFINER SIN validacion de empresa: usa
--      (order_payload->>'company_id') controlado por el cliente y descuenta
--      stock sin check de tenant. El caller vivo es useOrderStore.ts:233.
--      Se endurece manteniendo la firma (order_payload jsonb) para no romper
--      al frontend.
--
--   C) rpc-extras.sql (y 003:276-326) definen 5 sobrecargas legacy SIN
--      validacion de empresa. CRITICO: reserve_inventory_stock(uuid,numeric)
--      comparte FIRMA EXACTA con la version endurecida de 005: si rpc-extras
--      se aplica DESPUES de 005, CREATE OR REPLACE sobre-escibe la version
--      segura con la insegura. 043 redefine estas 5 con check de empresa,
--      preservando cada firma, para que el estado final (043 ultimo) sea
--      siempre el seguro.
--
--   D) Cierre defensivo/idempotente de las 7 tablas legacy sin company_id
--      (ya cerradas en 014). Si un archivo suelto estilo 005 re-abriera
--      politicas FOR ALL USING(true), este bloque las borra de nuevo.
--
--   E) Endurecimiento de los grants anon de 033: consume_filament_grams y
--      adjust_blank_stock solo necesitan `authenticated` (los cuerpos ya
--      rechazan a anon por el check de profiles), se quita `anon`.
-- ============================================================================


-- ============================================================================
-- A. GRANT de user_company_id() tolerante a private/public (fix 035:21)
-- ============================================================================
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


-- ============================================================================
-- B. create_order_atomic(order_payload jsonb) ENDURECIDO
--    Mantiene la firma del caller vivo (useOrderStore.ts:233).
--    - company_id se toma de profiles (NUNCA del payload).
--    - Si el payload trae company_id y difiere del llamador -> RAISE.
--    - Descuento de stock con check de tenant por variante.
-- ============================================================================
CREATE OR REPLACE FUNCTION create_order_atomic(order_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id    uuid;
  payload_company_id   uuid;
  v_new_order_id       uuid;
  v_item               jsonb;
  v_variant            jsonb;
  v_product_id         uuid;
  v_size_id            uuid;
  v_color_id           uuid;
  v_qty                numeric;
  variant_company_id   uuid;
BEGIN
  -- 1. Empresa del llamador desde profiles (fuente de verdad, no el payload).
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;

  -- 2. Si el payload declara otra empresa, se rechaza (cross-tenant).
  payload_company_id := NULLIF(order_payload->>'company_id', '')::uuid;
  IF payload_company_id IS NOT NULL AND payload_company_id <> caller_company_id THEN
    RAISE EXCEPTION 'Access denied: order company does not match your profile.';
  END IF;

  -- 3. Inserta el pedido con la empresa del llamador.
  INSERT INTO orders (
    customer_name, total_amount, advance_payment,
    status, due_date, business_unit, items, company_id
  )
  VALUES (
    order_payload->>'customer_name',
    COALESCE((order_payload->>'total_amount')::numeric, 0),
    COALESCE((order_payload->>'advance_payment')::numeric, 0),
    COALESCE(order_payload->>'status', 'PENDIENTE'),
    NULLIF(order_payload->>'due_date', '')::timestamptz,
    order_payload->>'business_unit',
    order_payload->'items',
    caller_company_id
  )
  RETURNING id INTO v_new_order_id;

  -- 4. Descuento de stock atómico + validación de tenant por variante.
  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(order_payload->'items', '[]'::jsonb)) LOOP
    v_product_id := COALESCE(v_item->>'productId', v_item->>'id')::uuid;

    FOR v_variant IN SELECT * FROM jsonb_array_elements(COALESCE(v_item->'variations', '[]'::jsonb)) LOOP
      v_size_id  := NULLIF(v_variant->>'sizeId', '')::uuid;
      v_color_id := NULLIF(v_variant->>'colorId', '')::uuid;
      v_qty      := COALESCE((v_variant->>'quantity')::numeric, 0);

      SELECT p.company_id INTO variant_company_id
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE pv.product_id = v_product_id
        AND pv.size_id    = v_size_id
        AND pv.color_id   = v_color_id;

      IF variant_company_id IS NULL THEN
        RAISE EXCEPTION 'Variant not found (product=% size=% color=%)', v_product_id, v_size_id, v_color_id;
      END IF;
      IF variant_company_id <> caller_company_id THEN
        RAISE EXCEPTION 'Access denied: variant belongs to another company.';
      END IF;

      UPDATE product_variants
      SET stock_quantity = GREATEST(COALESCE(stock_quantity, 0) - v_qty, 0)
      WHERE product_id = v_product_id AND size_id = v_size_id AND color_id = v_color_id;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'order_id', v_new_order_id);
END;
$$;


-- ============================================================================
-- C. Sobrecargas legacy de rpc-extras.sql / 003, endurecidas
--    Cada una conserva su firma exacta (no rompe a ningun caller) y añade
--    el check de empresa. search_path include extensions por gen_random_uuid.
-- ============================================================================

-- C.1) update_product_stock_atomic(uuid, numeric, uuid)  [sobrecarga legacy]
CREATE OR REPLACE FUNCTION update_product_stock_atomic(
  p_product_id   uuid,
  p_new_stock    numeric,
  p_variation_id uuid DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id uuid;
  owner_company_id  uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;

  IF p_variation_id IS NOT NULL THEN
    SELECT p.company_id INTO owner_company_id
    FROM product_variants pv JOIN products p ON p.id = pv.product_id
    WHERE pv.id = p_variation_id;
    IF owner_company_id IS NULL THEN RAISE EXCEPTION 'Variant not found.'; END IF;
    IF owner_company_id <> caller_company_id THEN
      RAISE EXCEPTION 'Access denied: variant belongs to another company.';
    END IF;
    UPDATE product_variants SET stock_quantity = p_new_stock WHERE id = p_variation_id;
  ELSE
    SELECT company_id INTO owner_company_id FROM products WHERE id = p_product_id;
    IF owner_company_id IS NULL THEN RAISE EXCEPTION 'Product not found.'; END IF;
    IF owner_company_id <> caller_company_id THEN
      RAISE EXCEPTION 'Access denied: product belongs to another company.';
    END IF;
    UPDATE product_variants SET stock_quantity = p_new_stock WHERE product_id = p_product_id;
  END IF;
END;
$$;

-- C.2) delete_product_variation(uuid, uuid)  [sobrecarga legacy]
CREATE OR REPLACE FUNCTION delete_product_variation(p_product_id uuid, p_variation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id uuid;
  owner_company_id  uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  SELECT p.company_id INTO owner_company_id
  FROM product_variants pv JOIN products p ON p.id = pv.product_id
  WHERE pv.id = p_variation_id;
  IF owner_company_id IS NULL THEN RAISE EXCEPTION 'Variant not found.'; END IF;
  IF owner_company_id <> caller_company_id THEN
    RAISE EXCEPTION 'Access denied: variant belongs to another company.';
  END IF;
  DELETE FROM product_variants WHERE id = p_variation_id AND product_id = p_product_id;
END;
$$;

-- C.3) register_partial_delivery(uuid, jsonb)  [sobrecarga legacy]
CREATE OR REPLACE FUNCTION register_partial_delivery(p_order_id uuid, p_delivery_data jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id uuid;
  owner_company_id  uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  SELECT company_id INTO owner_company_id FROM orders WHERE id = p_order_id;
  IF owner_company_id IS NULL THEN RAISE EXCEPTION 'Order not found.'; END IF;
  IF owner_company_id <> caller_company_id THEN
    RAISE EXCEPTION 'Access denied: order belongs to another company.';
  END IF;
  UPDATE orders SET status = COALESCE(p_delivery_data->>'status', 'PARCIAL') WHERE id = p_order_id;
END;
$$;

-- C.4) reserve_inventory_stock(uuid, numeric)
--  *** FIRMA CRITICA: idéntica a la version endurecida de 005. Este bloque
--  redefine la funcion con check de tenant para que, aplicandose 043 al final,
--  la version vigente sea SIEMPRE la segura, aunque rpc-extras se haya corrido
--  antes. Nota: aqui se usa el movimiento base->stock (semantica de rpc-extras),
--  NO el de finished_quantity de 005; si se prefiriera esa, es una decision
--  separada y no debe mezclarce en este paquete. ***
CREATE OR REPLACE FUNCTION reserve_inventory_stock(p_variant_id uuid, p_quantity numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id uuid;
  owner_company_id  uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  SELECT p.company_id INTO owner_company_id
  FROM product_variants pv JOIN products p ON p.id = pv.product_id
  WHERE pv.id = p_variant_id;
  IF owner_company_id IS NULL THEN RAISE EXCEPTION 'Variant not found.'; END IF;
  IF owner_company_id <> caller_company_id THEN
    RAISE EXCEPTION 'Access denied: variant belongs to another company.';
  END IF;
  UPDATE product_variants
  SET base_quantity    = GREATEST(COALESCE(base_quantity, 0) - p_quantity, 0),
      stock_quantity   = COALESCE(stock_quantity, 0) + p_quantity
  WHERE id = p_variant_id;
END;
$$;

-- C.5) process_personalization_atomic(uuid, numeric)  [sobrecarga legacy]
CREATE OR REPLACE FUNCTION process_personalization_atomic(p_variant_id uuid, p_quantity numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id uuid;
  owner_company_id  uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  SELECT p.company_id INTO owner_company_id
  FROM product_variants pv JOIN products p ON p.id = pv.product_id
  WHERE pv.id = p_variant_id;
  IF owner_company_id IS NULL THEN RAISE EXCEPTION 'Variant not found.'; END IF;
  IF owner_company_id <> caller_company_id THEN
    RAISE EXCEPTION 'Access denied: variant belongs to another company.';
  END IF;
  UPDATE product_variants
  SET stock_quantity    = GREATEST(COALESCE(stock_quantity, 0) - p_quantity, 0),
      finished_quantity = COALESCE(finished_quantity, 0) + p_quantity
  WHERE id = p_variant_id;
END;
$$;


-- ============================================================================
-- D. Cierre defensivo/idempotente de las 7 tablas legacy (ref. 014)
--    Borra cualquier politica restante (p.ej. FOR ALL USING(true) de un
--    archivo suelto) y garantiza RLS activado = denegacion implicita.
-- ============================================================================
ALTER TABLE "3d_materials_stock"  ENABLE ROW LEVEL SECURITY;
ALTER TABLE collections           ENABLE ROW LEVEL SECURITY;
ALTER TABLE deportiva_inventario   ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventario_central    ENABLE ROW LEVEL SECURITY;
ALTER TABLE movement_audit_log    ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos_3d          ENABLE ROW LEVEL SECURITY;
ALTER TABLE productos_textil      ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        '3d_materials_stock',
        'collections',
        'deportiva_inventario',
        'inventario_central',
        'movement_audit_log',
        'productos_3d',
        'productos_textil'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END
$$;


-- ============================================================================
-- E. Grants del paquete 043
-- ============================================================================

-- E. Grants del paquete 043.
-- Se aplican a TODAS las sobrecargas de estas 8 funciones (loop sobre
-- pg_proc), no solo a las firmas que 043 conocia originalmente: en
-- produccion existen sobrecargas adicionales (p.ej.
-- create_order_atomic(jsonb, jsonb[]) o
-- register_partial_delivery(uuid, numeric, jsonb, text)) que habrian
-- conservado el grant publico por defecto.
DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN ('create_order_atomic', 'update_product_stock_atomic',
                        'delete_product_variation', 'register_partial_delivery',
                        'reserve_inventory_stock', 'process_personalization_atomic',
                        'consume_filament_grams', 'adjust_blank_stock')
  LOOP
    -- regprocedure (NO regproc): imprime nombre + argumentos, necesario
    -- porque hay sobrecargas (p.ej. create_order_atomic(jsonb) y
    -- create_order_atomic(jsonb, jsonb[])).
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC', r.oid::regprocedure);
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM anon', r.oid::regprocedure);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.oid::regprocedure);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.oid::regprocedure);
  END LOOP;
END
$$;
-- Nota: REVOKE es un no-op si el grant no existia (no genera error).
-- service_role conserva acceso para llamadas de backend (Worker/CLI).
