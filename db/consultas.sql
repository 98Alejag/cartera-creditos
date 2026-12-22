-- B2. "Hoy" es la fecha de Colombia (UTC-5).
SET @hoy = DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR);

-- (a) Saldo pendiente total por estado del crédito.
SELECT estado, COUNT(*) AS creditos, SUM(saldo) AS saldo_pendiente
FROM vista_creditos
GROUP BY estado
ORDER BY estado;

-- (b) Clientes con cuotas vencidas hace más de 30 días.
-- dias_atraso: desde la cuota vencida más antigua.
-- valor_vencido: saldo de las cuotas con más de 30 días de vencidas.
SELECT c.cedula,
       MAX(c.nombre) AS nombre,
       MAX(DATEDIFF(@hoy, q.fecha_vencimiento)) AS dias_atraso,
       SUM(q.valor - q.valor_pagado) AS valor_vencido
FROM creditos c
JOIN cuotas q ON q.credito_id = c.id
WHERE q.valor_pagado < q.valor
  AND DATEDIFF(@hoy, q.fecha_vencimiento) > 30
GROUP BY c.cedula
ORDER BY dias_atraso DESC;

-- (c) Recaudo por mes, según la fecha del pago.
SELECT DATE_FORMAT(fecha_pago, '%Y-%m') AS mes, COUNT(*) AS pagos, SUM(monto) AS recaudo
FROM pagos
GROUP BY mes
ORDER BY mes;
