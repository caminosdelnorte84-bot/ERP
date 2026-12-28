-- Importers/Callers: Database migration script executed via Supabase CLI / DB Migration runner.
-- Affected API: All tables referencing companies, customers, orders.
-- Data schemas: Multi-tenant schema with companies at root.
-- User's verbatim instruction: "elimina todas las empresas menos grupo raiz"

-- ============================================================
-- ELIMINAR EN ORDE: hijos primero (bottom-up), padres al final
-- ============================================================

-- NIVEL 1: Tablas que referencian orders (no tienen dependientes)
DELETE FROM public.debts
WHERE order_id NOT IN (
  SELECT id FROM public.orders
  WHERE customer_id IN (
    SELECT id FROM public.customers
    WHERE company_id IN (
      SELECT id FROM public.companies WHERE name = 'grupo raiz'
    )
  )
);

DELETE FROM public.order_items
WHERE order_id NOT IN (
  SELECT id FROM public.orders
  WHERE customer_id IN (
    SELECT id FROM public.customers
    WHERE company_id IN (
      SELECT id FROM public.companies WHERE name = 'grupo raiz'
    )
  )
);

DELETE FROM public.purchase_requests
WHERE order_id NOT IN (
  SELECT id FROM public.orders
  WHERE customer_id IN (
    SELECT id FROM public.customers
    WHERE company_id IN (
      SELECT id FROM public.companies WHERE name = 'grupo raiz'
    )
  )
);

DELETE FROM public.loyalty_points_history
WHERE order_id NOT IN (
  SELECT id FROM public.orders
  WHERE customer_id IN (
    SELECT id FROM public.customers
    WHERE company_id IN (
      SELECT id FROM public.companies WHERE name = 'grupo raiz'
    )
  )
);

-- NIVEL 2: Tablas que referencian customers (no orders)
DELETE FROM public.client_gifts
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.client_movements
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.custom_orders
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.customer_debts
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.deals
WHERE client_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.portal_users
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.quotes
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.transactions
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

-- NIVEL 3: Tablas que referencian customers Y orders
DELETE FROM public.sahumerio_jobs
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

DELETE FROM public.sales
WHERE customer_id NOT IN (
  SELECT id FROM public.customers
  WHERE company_id IN (
    SELECT id FROM public.companies WHERE name = 'grupo raiz'
  )
);

-- NIVEL 4: remitos (referencia orders Y companies)
DELETE FROM public.remitos
WHERE order_id NOT IN (
  SELECT id FROM public.orders
  WHERE customer_id IN (
    SELECT id FROM public.customers
    WHERE company_id IN (
      SELECT id FROM public.companies WHERE name = 'grupo raiz'
    )
  )
);

-- NIVEL 5: Tablas que referencian companies directamente (y customers)
DELETE FROM public.account_movements
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.clients
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.company_modules
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.mockup_templates
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.print_filaments
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.print_jobs_3d
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.print_model_files
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.print_models
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.print_pieces
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.products
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.reseller_transactions
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.resellers
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.sahumerio_aromas
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.sahumerio_ingredientes
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.sahumerio_receta_items
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.sahumerios
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.services
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.sublimation_designs
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.sublimation_jobs
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

DELETE FROM public.textile_blanks
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

-- NIVEL 6: orders (referencia companies Y customers)
DELETE FROM public.orders
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
)
   OR customer_id NOT IN (
     SELECT id FROM public.customers
     WHERE company_id IN (
       SELECT id FROM public.companies WHERE name = 'grupo raiz'
     )
   );

-- NIVEL 7: customers (referencia companies)
DELETE FROM public.customers
WHERE company_id NOT IN (
  SELECT id FROM public.companies WHERE name = 'grupo raiz'
);

-- NIVEL 8: companies (raíz)
DELETE FROM public.companies
WHERE name != 'grupo raiz';