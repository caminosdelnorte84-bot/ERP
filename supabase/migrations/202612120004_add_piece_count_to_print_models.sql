-- Migración: agregar columna piece_count a print_models
ALTER TABLE public.print_models
ADD COLUMN IF NOT EXISTS piece_count integer DEFAULT 1;
