-- Create debts table for tracking customer debts per order
create table if not exists public.debts (
  id uuid default gen_random_uuid() primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  amount numeric(12,2) not null default 0,
  remaining_amount numeric(12,2) not null default 0,
  status text not null default 'PENDIENTE' check (status in ('PENDIENTE', 'PARCIAL', 'PAGADA', 'VENCIDA')),
  due_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()),
  updated_at timestamp with time zone default timezone('utc'::text, now())
);

-- Index for quick debt lookups by order and status
create index if not exists idx_debts_order on public.debts(order_id);
create index if not exists idx_debts_status on public.debts(status);

-- Create root data view (matriz grupo raiz) - COMPLETA TODA LA INFO
-- Uses jsonb_array_elements to read orders.items JSON array

create or replace view v_root_data as
select
  o.id as order_id,
  o.customer_name,
  o.status as order_status,
  o.design_type,
  o.design_quantity,
  (item_elem.element->>'product_id')::uuid as item_product_id,
  (item_elem.element->>'quantity')::integer as item_ordered_qty,
  p.id as product_id,
  p.sku,
  p.name as product_name,
  sz.name as size_name,
  clr.name as color_name,
  v.stock_quantity as current_stock,
  pr.shortfall_quantity as shortfall_qty,
  pr.status as request_status,
  s.name as supplier_name,
  d.amount as debt_amount,
  d.status as debt_status,
  case when pr.shortfall_quantity > 0 then 'PENDIENTE_COMPRA'
       when d.status = 'VENCIDA' or (d.status != 'PAGADA' and d.due_date < current_date) then 'VENCIDA'
       else 'AL_DIA' end as computed_status,
  case when pr.shortfall_quantity > 0 then pr.shortfall_quantity else 0 end as total_shortfall,
  case when d.remaining_amount > 0 then d.remaining_amount else 0 end as total_debt_remaining
from public.orders o
left join lateral jsonb_array_elements(o.items) with ordinality as item_elem(element, pos) on true
left join public.products p on (item_elem.element->>'product_id')::uuid = p.id
left join public.product_variants v on (item_elem.element->'variations'->0->>'variation_id')::uuid = v.id
 left join public.sizes sz on v.size_id = sz.id
 left join public.colors clr on v.color_id = clr.id
left join public.purchase_requests pr on (item_elem.element->>'product_id')::uuid = pr.product_id
  and (item_elem.element->'variations'->0->>'variation_id')::uuid = pr.variant_id
left join public.suppliers s on pr.supplier_id = s.id
left join public.debts d on d.order_id = o.id
where o.status = 'PENDING';

comment on view v_root_data is 'Vista de consolidacion raiz COMPLETA - matriz grupo raiz con info de ordenes, productos, variantes, stock, solicitudes de compra y deudas';