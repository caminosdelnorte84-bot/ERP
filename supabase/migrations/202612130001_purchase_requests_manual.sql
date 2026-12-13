-- Habilitar líneas manuales en "A Comprar"
-- 1) Permite filas sin pedido/producto/variante origen (compra libre: insumos, servicios, prendas sueltas)
-- 2) Añade manual_name para identificarlas
-- 3) El RPC deja de borrar PENDIENTE manuales al recalcular
-- 4) La vista incluye manual_name

alter table public.purchase_requests
  alter column order_id drop not null,
  alter column product_id drop not null,
  alter column variant_id drop not null,
  alter column size_name drop not null,
  alter column color_name drop not null,
  add column if not exists manual_name text;

comment on column public.purchase_requests.manual_name is 'Nombre libre para compras manuales (no derivadas de pedido/producto)';

-- Recrear el RPC respetando las líneas manuales pendientes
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
  delete from public.purchase_requests
  where status = 'PENDIENTE' and manual_name is null;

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

-- Vista actualizada con manual_name
drop view if exists public.v_purchase_requests_pending;

create or replace view public.v_purchase_requests_pending as
select
  pr.id,
  pr.order_id,
  o.customer_name,
  pr.product_id,
  pr.manual_name,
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
