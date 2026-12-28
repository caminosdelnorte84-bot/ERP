-- ============================================================
-- Migración manual: varias categorías por modelo (print_models)
-- Ejecutar en: Supabase Dashboard → SQL Editor
-- (idempotente: se puede ejecutar más de una vez sin romper nada)
-- ============================================================

-- 1) Nueva columna de arreglo de texto, vacía por defecto
ALTER TABLE public.print_models
  ADD COLUMN IF NOT EXISTS categories text[] DEFAULT '{}';

-- 2) Relleno: los modelos que ya tienen una categoría única pasan a tener
--    un arreglo con esa categoría (no perdemos datos antiguos)
UPDATE public.print_models
SET categories = ARRAY[category]
WHERE category IS NOT NULL
  AND category <> ''
  AND categories = '{}';
