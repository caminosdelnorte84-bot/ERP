-- Create purchase_requests table for tracking what needs to be bought
-- Derived from pending orders where ordered quantity exceeds available stock per variant

create table if not exists public.purchase_requests (
  id uuid default gen_random_uuid() primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  size_name text not null,
  color_name text not null,
  ordered_quantity integer not null,
  available_stock integer not null default 0,
  shortfall_quantity integer not null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  status text not null default 'PENDIENTE' check (status in ('PENDIENTE', 'EN_PROCESO', 'RECIBIDO', 'CANCELADO')),
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Index for quick lookups by status and supplier
create index if not exists idx_purchase_requests_status on public.purchase_requests(status);
create index if not exists idx_purchase_requests_supplier on public.purchase_requests(supplier_id);
create index if not exists idx_purchase_requests_order on public.purchase_requests(order_id);

-- Comment
comment on table public.purchase_requests is 'Registra solicitudes de compra derivadas de pedidos donde la cantidad ordenada supera el stock disponible';
comment on column public.purchase_requests.order_id is 'Pedido origen que generó esta solicitud';
comment on column public.purchase_requests.shortfall_quantity is 'Cantidad que necesita ser pedida (ordered - available stock)';

-- Function to compute purchase requests from pending orders
-- This calculates shortfall per variant: shortfall = ordered_quantity - available_stock
-- where shortfall > 0, and registers them as purchase requests
create or replace function public.compute_purchase_requests()
returns void language plpgsql as $$
declare
  ord record;
  itm jsonb;
  variation record;
  var_id uuid;
  prod_id uuid;
  qty integer;
  stock_qty integer;
  shortfall integer;
  sup_id uuid;
begin
  delete from public.purchase_requests where status = 'PENDIENTE';

  for ord in select id, items from public.orders where status = 'PENDING' loop
    for itm in select * from jsonb_array_elements(ord.items) loop
      prod_id := (itm->>'product_id')::uuid;
      qty := (itm->>'quantity')::int;

      if itm ? 'variations' then
        for variation in select * from jsonb_array_elements(itm->'variations') loop
          var_id := (variation->>'variation_id')::uuid;

          select stock_quantity into stock_qty
          from public.product_variants
          where id = var_id;

          stock_qty := coalesce(stock_qty, 0);
          shortfall := qty - stock_qty;

          if shortfall > 0 then
            select supplier_id into sup_id
            from public.products p
            join public.product_variants v on v.product_id = p.id
            where v.id = var_id
            limit 1;

            insert into public.purchase_requests (
              order_id, product_id, variant_id, size_name, color_name,
              ordered_quantity, available_stock, shortfall_quantity, supplier_id, status
            )
            select ord.id, prod_id, var_id, sz.name, clr.name,
                   qty, stock_qty, shortfall, sup_id, 'PENDIENTE'
            from public.product_variants v
            left join public.sizes sz on v.size_id = sz.id
            left join public.colors clr on v.color_id = clr.id
            where v.id = var_id;
          end if;
        end loop;
      end if;
    end loop;
  end loop;
end;
$$;

-- Grant permissions
grant execute on function public.compute_purchase_requests() to authenticated;
grant select on public.purchase_requests to authenticated;

-- Also create a view for dashboard to easily see what needs to be bought
-- DROP VIEW FIRST to avoid "cannot change name of view column" error
drop view if exists public.v_purchase_requests_pending;

create or replace view public.v_purchase_requests_pending as
select
  pr.id,
  pr.order_id,
  o.customer_name,
  pr.product_id,
  pr.size_name,
  pr.color_name,
  pr.ordered_quantity,
  pr.available_stock,
  pr.shortfall_quantity,
  pr.status,
  s.name as supplier_name,
  pr.created_at
from public.purchase_requests pr
left join public.orders o on pr.order_id = o.id
left join public.suppliers s on pr.supplier_id = s.id
where pr.status = 'PENDIENTE'
order by pr.created_at;