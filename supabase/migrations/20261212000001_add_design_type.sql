-- Agrega el tipo de diseño a la hoja de ruta: '3d' o 'subli'
alter table public.orders add column if not exists design_type text;
