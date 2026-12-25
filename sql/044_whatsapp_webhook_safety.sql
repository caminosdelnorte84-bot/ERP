-- Make WhatsApp webhook retries idempotent and prevent duplicate contacts
-- for the same WhatsApp number within one company.
ALTER TABLE public.customer_interactions
  ADD COLUMN IF NOT EXISTS whatsapp_message_id text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.customers
    WHERE company_id IS NOT NULL
      AND whatsapp_id IS NOT NULL
    GROUP BY company_id, whatsapp_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate WhatsApp contacts exist within a company; resolve them before applying migration 044.';
  END IF;
END
$$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_customers_company_whatsapp_unique
  ON public.customers (company_id, whatsapp_id)
  WHERE company_id IS NOT NULL AND whatsapp_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_interactions_whatsapp_message
  ON public.customer_interactions (company_id, whatsapp_message_id);
