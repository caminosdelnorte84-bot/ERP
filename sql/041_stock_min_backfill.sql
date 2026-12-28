-- Backfill de umbral de stock por producto (opcional)
-- Si minStock está en 0 o NULL, lo inicializa a 5 para preservar comportamiento actual
UPDATE products SET minStock = 5 WHERE minStock IS NULL OR minStock = 0;
