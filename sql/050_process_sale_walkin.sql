-- 050: Permite ventas POS sin cliente (walk-in) en process_sale_atomic.
--
-- Contexto: POSDashboard pasa customer_id_param = NULL para cliente walk-in.
-- La versión de 005 falla siempre en ese caso: NOT EXISTS con NULL devuelve
-- "Customer does not belong to your company." y toda venta sin cliente
-- aborta en producción.
--
-- Nota: NO re-ejecutar sql/005 completo en producción: 005 re-crea
-- create_order_atomic y otras funciones con versiones anteriores a 046/047.
-- Esta migración solo toca process_sale_atomic.
-- La versión base para nuevas instancias quedó corregida en sql/003.

CREATE OR REPLACE FUNCTION public.process_sale_atomic(
  customer_id_param uuid, cart_items jsonb[], total_amount_param numeric
)
RETURNS void LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public, extensions
AS $$
DECLARE
  item_data jsonb; current_finished_quantity numeric;
  variant_id uuid; qty_to_deduct numeric;
  caller_company_id uuid; variant_company_id uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  IF customer_id_param IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM customers WHERE id = customer_id_param AND company_id = caller_company_id) THEN
      RAISE EXCEPTION 'Customer does not belong to your company.';
    END IF;
  END IF;
  FOR item_data IN SELECT * FROM jsonb_array_elements(cart_items)
  LOOP
    variant_id := (item_data->>'variantId')::uuid;
    qty_to_deduct := (item_data->>'qty')::numeric;
    SELECT p.company_id INTO variant_company_id
    FROM product_variants pv JOIN products p ON p.id = pv.product_id WHERE pv.id = variant_id;
    IF variant_company_id IS NULL THEN RAISE EXCEPTION 'Variant % not found', variant_id; END IF;
    IF variant_company_id != caller_company_id THEN
      RAISE EXCEPTION 'Access denied: variant belongs to another company.';
    END IF;
    SELECT finished_quantity INTO current_finished_quantity FROM product_variants WHERE id = variant_id;
    IF current_finished_quantity < qty_to_deduct THEN
      RAISE EXCEPTION 'Insufficient stock for variant % (available: %, requested: %)',
        variant_id, current_finished_quantity, qty_to_deduct;
    END IF;
    UPDATE product_variants SET finished_quantity = finished_quantity - qty_to_deduct WHERE id = variant_id;
  END LOOP;
END; $$;
