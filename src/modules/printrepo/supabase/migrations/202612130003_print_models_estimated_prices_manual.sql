ALTER TABLE public.print_models
  ADD COLUMN IF NOT EXISTS estimated_cost numeric,
  ADD COLUMN IF NOT EXISTS estimated_sale_price numeric;

COMMENT ON COLUMN public.print_models.estimated_cost IS 'Costo por unidad estimado ($), calculado con la calculadora 3D';
COMMENT ON COLUMN public.print_models.estimated_sale_price IS 'Precio de venta sugerido por unidad ($)';