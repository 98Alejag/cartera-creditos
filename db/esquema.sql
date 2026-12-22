SET NAMES utf8mb4;

-- Todo el dinero se guarda en pesos enteros (R1).
CREATE TABLE IF NOT EXISTS creditos (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  cedula         VARCHAR(10)  NOT NULL,
  nombre         VARCHAR(120) NOT NULL,
  equipo         VARCHAR(80)  NOT NULL,           -- celular que se compra a crédito
  valor_equipo   INT NOT NULL,
  cuota_inicial  INT NOT NULL,
  numero_cuotas  TINYINT NOT NULL,
  fecha_inicio   DATE NOT NULL,
  total_a_pagar  INT NOT NULL,
  creado_en      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_creditos_cedula (cedula),
  CONSTRAINT chk_inicial CHECK (cuota_inicial >= 0 AND cuota_inicial < valor_equipo),
  CONSTRAINT chk_numero_cuotas CHECK (numero_cuotas BETWEEN 1 AND 12)
);

CREATE TABLE IF NOT EXISTS cuotas (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  credito_id        INT NOT NULL,
  numero            TINYINT NOT NULL,
  fecha_vencimiento DATE NOT NULL,
  valor             INT NOT NULL,
  valor_pagado      INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_cuota (credito_id, numero),
  FOREIGN KEY (credito_id) REFERENCES creditos(id),
  CONSTRAINT chk_pagado CHECK (valor_pagado >= 0 AND valor_pagado <= valor)
);

CREATE TABLE IF NOT EXISTS pagos (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  credito_id INT NOT NULL,
  referencia VARCHAR(60) NOT NULL,
  monto      INT NOT NULL,
  fecha_pago DATE NOT NULL,
  creado_en  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_referencia (referencia),          -- R7
  FOREIGN KEY (credito_id) REFERENCES creditos(id),
  CONSTRAINT chk_monto CHECK (monto > 0)
);

-- A qué cuotas se aplicó cada pago.
CREATE TABLE IF NOT EXISTS pagos_cuotas (
  pago_id  INT NOT NULL,
  cuota_id INT NOT NULL,
  valor    INT NOT NULL,
  PRIMARY KEY (pago_id, cuota_id),
  FOREIGN KEY (pago_id)  REFERENCES pagos(id),
  FOREIGN KEY (cuota_id) REFERENCES cuotas(id)
);

-- Rastro de pagos anulados por soporte (ver docs/SOPORTE.md).
CREATE TABLE IF NOT EXISTS pagos_anulados (
  pago_id    INT PRIMARY KEY,
  credito_id INT NOT NULL,
  referencia VARCHAR(60) NOT NULL,
  monto      INT NOT NULL,
  fecha_pago DATE NOT NULL,
  motivo     VARCHAR(255) NOT NULL,
  anulado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Saldo y estado (R8). El API y las consultas usan esta misma vista.
-- "Hoy" es la fecha de Colombia (UTC-5), sin depender del reloj del servidor.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW vista_creditos AS
SELECT
  c.id, c.cedula, c.nombre, c.equipo, c.valor_equipo, c.cuota_inicial, c.numero_cuotas,
  c.fecha_inicio, c.total_a_pagar,
  CAST(SUM(q.valor - q.valor_pagado) AS SIGNED) AS saldo,
  CASE
    WHEN SUM(q.valor - q.valor_pagado) = 0 THEN 'terminado'
    WHEN SUM(q.valor_pagado < q.valor
             AND DATEDIFF(DATE(UTC_TIMESTAMP() - INTERVAL 5 HOUR), q.fecha_vencimiento) > 3) > 0 THEN 'en_mora'
    ELSE 'al_dia'
  END AS estado
FROM creditos c
JOIN cuotas q ON q.credito_id = c.id
GROUP BY c.id;
