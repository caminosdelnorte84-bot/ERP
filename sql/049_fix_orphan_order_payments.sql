-- Ajuste de saldos "A FAVOR" (negativos) en Cuentas Corrientes.
--
-- Causa: useOrderStore.addPayment registraba PAGO por cualquier pago de pedido
-- con customer_id, aunque el pedido nunca había creado el CARGO correspondiente
-- (los pedidos contra cuenta corriente no generaban deuda). Resultado: PAGOs
-- "huérfanos" que dejaban saldo negativo (ej. JARDIN 54 19 Y 20 -366.500,
-- NICOLAS ESQUIVEL -180.000).
--
-- El fix de código (useOrderStore.createOrder) pasa a crear el CARGO al
-- generar el pedido, de modo que los PAGOs futuros descuenten deuda existente.
--
-- Este script neutraliza los saldos negativos ya existentes insertando un
-- CARGO de ajuste por el excedente (ΣPAGO − ΣCARGO) por cliente, para dejar
-- el saldo en 0. Conserva el historial: no borra movimientos reales.
--
-- Reversible: DELETE FROM account_movements WHERE description LIKE 'Ajuste: pago de pedido sin deuda previa%';

INSERT INTO account_movements (company_id, customer_id, amount, movement_type, description, created_at)
SELECT
  m.company_id,
  m.customer_id,
  m.excess,
  'CARGO',
  'Ajuste: pago de pedido sin deuda previa',
  now()
FROM (
  SELECT
    company_id,
    customer_id,
    SUM(CASE WHEN movement_type = 'PAGO'  THEN amount ELSE 0 END) AS total_pago,
    SUM(CASE WHEN movement_type = 'CARGO' THEN amount ELSE 0 END) AS total_cargo,
    SUM(CASE WHEN movement_type = 'PAGO'  THEN amount ELSE 0 END)
      - SUM(CASE WHEN movement_type = 'CARGO' THEN amount ELSE 0 END) AS excess
  FROM account_movements
  GROUP BY company_id, customer_id
  HAVING SUM(CASE WHEN movement_type = 'PAGO'  THEN amount ELSE 0 END)
       - SUM(CASE WHEN movement_type = 'CARGO' THEN amount ELSE 0 END) > 0
) m;

-- Verificación posterior (debe dar vacía o saldos >= 0):
-- SELECT name, balance
-- FROM (
--   SELECT c.name,
--          SUM(CASE WHEN m.movement_type='CARGO' THEN m.amount ELSE 0 END)
--        - SUM(CASE WHEN m.movement_type='PAGO'  THEN m.amount ELSE 0 END) AS balance
--   FROM customers c
--   JOIN account_movements m ON m.customer_id = c.id AND m.company_id = c.company_id
--   GROUP BY c.name
-- ) t
-- WHERE balance < 0
-- ORDER BY balance ASC;
