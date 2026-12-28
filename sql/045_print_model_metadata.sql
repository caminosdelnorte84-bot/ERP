-- Persist the multi-category and component-count fields already used by the
-- print model repository UI.
ALTER TABLE public.print_models
  ADD COLUMN IF NOT EXISTS categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS piece_count integer;

UPDATE public.print_models
SET categories = ARRAY[category]
WHERE cardinality(categories) = 0
  AND NULLIF(category, '') IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'print_models_piece_count_nonnegative_check'
      AND conrelid = 'public.print_models'::regclass
  ) THEN
    ALTER TABLE public.print_models
      ADD CONSTRAINT print_models_piece_count_nonnegative_check
      CHECK (piece_count IS NULL OR piece_count >= 0);
  END IF;
END
$$;
