-- Anula un pago duplicado. Haz un respaldo antes. Ver docs/SOPORTE.md.
-- 1. Cambia la referencia y el motivo.
-- 2. Solo anula el ÚLTIMO pago del crédito. Si no lo es, no cambia nada.
SET @referencia = 'CAMBIAR';
SET @motivo = 'Pago registrado dos veces por la cajera';

START TRANSACTION;

SET @credito = NULL, @pago = NULL;
SELECT credito_id INTO @credito FROM pagos WHERE referencia = @referencia;
SELECT id INTO @credito FROM creditos WHERE id = @credito FOR UPDATE;

SELECT p.id INTO @pago FROM pagos p
WHERE p.referencia = @referencia
  AND p.id = (SELECT MAX(id) FROM pagos WHERE credito_id = @credito);

INSERT INTO pagos_anulados (pago_id, credito_id, referencia, monto, fecha_pago, motivo)
SELECT id, credito_id, referencia, monto, fecha_pago, @motivo FROM pagos WHERE id = @pago;

UPDATE cuotas q JOIN pagos_cuotas pc ON pc.cuota_id = q.id
SET q.valor_pagado = q.valor_pagado - pc.valor
WHERE pc.pago_id = @pago;

DELETE FROM pagos_cuotas WHERE pago_id = @pago;
DELETE FROM pagos WHERE id = @pago;

COMMIT;

SELECT IF(@pago IS NULL, 'No se anuló nada: la referencia no existe o no es el último pago', 'Pago anulado') AS resultado;
