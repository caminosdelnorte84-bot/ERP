-- Preserve the quote's customer and allow non-catalog quote lines in orders.
CREATE OR REPLACE FUNCTION public.create_order_atomic(order_payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  caller_company_id uuid;
  payload_company_id uuid;
  order_customer_id uuid;
  new_order_id uuid;
  item_data jsonb;
  variation_data jsonb;
  v_product_id uuid;
  v_size_id uuid;
  v_color_id uuid;
  v_quantity numeric;
  product_company_id uuid;
  variant_company_id uuid;
BEGIN
  SELECT company_id INTO caller_company_id FROM profiles WHERE id = auth.uid();
  IF caller_company_id IS NULL THEN
    RAISE EXCEPTION 'Access denied: no company associated with your profile.';
  END IF;
  IF order_payload IS NULL OR jsonb_typeof(order_payload) <> 'object' THEN
    RAISE EXCEPTION 'Order payload must be a JSON object.';
  END IF;

  payload_company_id := NULLIF(order_payload->>'company_id', '')::uuid;
  IF payload_company_id IS NOT NULL AND payload_company_id <> caller_company_id THEN
    RAISE EXCEPTION 'Access denied: order company does not match your profile.';
  END IF;

  order_customer_id := NULLIF(order_payload->>'customer_id', '')::uuid;
  IF order_customer_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM customers
    WHERE id = order_customer_id AND company_id = caller_company_id
  ) THEN
    RAISE EXCEPTION 'Access denied: customer belongs to another company.';
  END IF;

  IF order_payload->'items' IS NOT NULL
     AND jsonb_typeof(order_payload->'items') <> 'array' THEN
    RAISE EXCEPTION 'Order items must be a JSON array.';
  END IF;

  INSERT INTO orders (
    customer_id, customer_name, total_amount, advance_payment,
    status, due_date, business_unit, items, notes, company_id
  )
  VALUES (
    order_customer_id,
    order_payload->>'customer_name',
    COALESCE((order_payload->>'total_amount')::numeric, 0),
    COALESCE((order_payload->>'advance_payment')::numeric, 0),
    COALESCE(order_payload->>'status', 'PENDIENTE'),
    NULLIF(order_payload->>'due_date', '')::timestamptz,
    order_payload->>'business_unit',
    COALESCE(order_payload->'items', '[]'::jsonb),
    CASE
      WHEN order_payload->'notes' IS NULL OR jsonb_typeof(order_payload->'notes') = 'null'
        THEN '[]'::jsonb
      ELSE order_payload->'notes'
    END,
    caller_company_id
  )
  RETURNING id INTO new_order_id;

  FOR item_data IN
    SELECT * FROM jsonb_array_elements(COALESCE(order_payload->'items', '[]'::jsonb))
  LOOP
    IF jsonb_typeof(item_data) <> 'object' THEN
      RAISE EXCEPTION 'Each order item must be a JSON object.';
    END IF;

    v_product_id := NULLIF(item_data->>'productId', '')::uuid;
    IF v_product_id IS NULL THEN
      CONTINUE;
    END IF;

    SELECT company_id INTO product_company_id
    FROM products
    WHERE id = v_product_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % not found', v_product_id;
    END IF;
    IF product_company_id IS DISTINCT FROM caller_company_id THEN
      RAISE EXCEPTION 'Access denied: product belongs to another company.';
    END IF;

    FOR variation_data IN
      SELECT * FROM jsonb_array_elements(COALESCE(item_data->'variations', '[]'::jsonb))
    LOOP
      v_size_id := NULLIF(variation_data->>'sizeId', '')::uuid;
      v_color_id := NULLIF(variation_data->>'colorId', '')::uuid;
      v_quantity := COALESCE((variation_data->>'quantity')::numeric, 0);

      SELECT p.company_id INTO variant_company_id
      FROM product_variants pv
      JOIN products p ON p.id = pv.product_id
      WHERE pv.product_id = v_product_id
        AND pv.size_id IS NOT DISTINCT FROM v_size_id
        AND pv.color_id IS NOT DISTINCT FROM v_color_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Variant not found (product=% size=% color=%)', v_product_id, v_size_id, v_color_id;
      END IF;
      IF variant_company_id IS DISTINCT FROM caller_company_id THEN
        RAISE EXCEPTION 'Access denied: variant belongs to another company.';
      END IF;

      UPDATE product_variants AS pv
      SET stock_quantity = GREATEST(COALESCE(pv.stock_quantity, 0) - v_quantity, 0)
      WHERE pv.product_id = v_product_id
        AND pv.size_id IS NOT DISTINCT FROM v_size_id
        AND pv.color_id IS NOT DISTINCT FROM v_color_id;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object('success', true, 'order_id', new_order_id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_order_atomic(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_order_atomic(jsonb) TO authenticated, service_role;
