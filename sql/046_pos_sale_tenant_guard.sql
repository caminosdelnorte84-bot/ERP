-- Keep POS customers inside the caller's tenant and serialize stock updates.
CREATE OR REPLACE FUNCTION public.process_pos_sale_atomic(
  p_customer_id uuid,
  p_cart jsonb[],
  p_total numeric,
  p_payment_method text,
  p_company_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $fn$
DECLARE
  new_sale_id uuid;
  item_data jsonb;
  variant_id uuid;
  qty numeric;
  current_finished numeric;
  caller_company_id uuid;
  variant_company_id uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  IF p_company_id IS NULL OR caller_company_id <> p_company_id THEN
    RAISE EXCEPTION 'Access denied: company mismatch.';
  END IF;
  IF p_customer_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM customers
    WHERE id = p_customer_id AND company_id = caller_company_id
  ) THEN
    RAISE EXCEPTION 'Access denied: customer belongs to another company.';
  END IF;
  IF p_payment_method IS NULL
     OR p_payment_method NOT IN ('EFECTIVO', 'TRANSFERENCIA', 'CTA_CTE') THEN
    RAISE EXCEPTION 'Invalid payment method.';
  END IF;
  IF p_payment_method = 'CTA_CTE' AND p_customer_id IS NULL THEN
    RAISE EXCEPTION 'A customer is required for account-credit sales.';
  END IF;
  IF p_total IS NULL OR p_total < 0 THEN
    RAISE EXCEPTION 'Sale total must be non-negative.';
  END IF;
  IF p_cart IS NULL OR cardinality(p_cart) = 0 THEN
    RAISE EXCEPTION 'Sale cart cannot be empty.';
  END IF;

  FOREACH item_data IN ARRAY p_cart
  LOOP
    variant_id := NULLIF(item_data->>'variantId', '')::uuid;
    qty := (item_data->>'qty')::numeric;
    IF variant_id IS NULL OR qty IS NULL OR qty <= 0 THEN
      RAISE EXCEPTION 'Sale items require a variant and a positive quantity.';
    END IF;

    SELECT p.company_id, COALESCE(pv.finished_quantity, 0)
    INTO variant_company_id, current_finished
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    WHERE pv.id = variant_id
    FOR UPDATE OF pv;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Variant % not found', variant_id;
    END IF;
    IF variant_company_id IS DISTINCT FROM caller_company_id THEN
      RAISE EXCEPTION 'Access denied: variant belongs to another company.';
    END IF;
    IF current_finished < qty THEN
      RAISE EXCEPTION 'Insufficient stock for variant %', variant_id;
    END IF;

    UPDATE product_variants
    SET finished_quantity = current_finished - qty
    WHERE id = variant_id;
  END LOOP;

  new_sale_id := gen_random_uuid();
  INSERT INTO sales (
    id, company_id, customer_id, total, total_amount, payment_method, items, status, created_at
  )
  VALUES (
    new_sale_id, caller_company_id, p_customer_id, p_total, p_total, p_payment_method, p_cart,
    CASE WHEN p_payment_method = 'CTA_CTE' THEN 'DEUDA' ELSE 'COBRADO' END, now()
  );

  IF p_payment_method = 'CTA_CTE' THEN
    INSERT INTO account_movements (customer_id, company_id, amount, movement_type, description, created_at)
    VALUES (p_customer_id, caller_company_id, p_total, 'CARGO',
      'Venta POS: ' || cardinality(p_cart) || ' prendas', now());
  END IF;

  RETURN new_sale_id;
END;
$fn$;

REVOKE EXECUTE ON FUNCTION public.process_pos_sale_atomic(uuid, jsonb[], numeric, text, uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_pos_sale_atomic(uuid, jsonb[], numeric, text, uuid)
  TO authenticated, service_role;
