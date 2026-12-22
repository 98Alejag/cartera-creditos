# Decisiones

El enunciado deja puntos abiertos. Estas son las decisiones.

| Tema | Decisión |
| --- | --- |
| Tecnología | NestJS en lugar de Laravel, porque es la que conozco. MySQL como en Celutecn. |
| Referencia repetida con los mismos datos | Responde 200, devuelve el pago original y no guarda otro. |
| Referencia repetida con otro monto, fecha o crédito | Responde 409. Devolver éxito ocultaría un error de digitación. |
| Mayúsculas en la referencia | `abc` y `ABC` son la misma referencia. |
| Estado de crédito y saldo | No se guardan. La vista `vista_creditos` los calcula. |
| Fecha de hoy | La de Colombia (UTC-5). |
| Mora | Más de 3 días de vencida. Con 3 días sigue al día. |
| Celular del crédito | Se guarda marca y modelo. Un cliente puede tener varios créditos abiertos y así se distinguen. |
| Colores | Tomados de celutecn.com. No uso su logo. |
| Referencia sugerida | Cédula, crédito y número de pago. Solo la cédula se repetiría en el segundo pago. Se puede cambiar, por ejemplo por el número del recibo. |
| Fecha del pago | Solo hoy. El enunciado prohíbe fechas futuras y yo agregué que tampoco se admiten anteriores, para evitar registros retroactivos. |
| Fecha de inicio posterior a hoy | Se permite. El ejemplo del enunciado tiene inicio en 2027. |
| Datos de ejemplo | Cargan pagos de meses anteriores sin pasar por el API. |
| Orden de aplicación | Los pagos se aplican en el orden en que se registran. |
| Redondeo | Medio peso o más sube. |
| Límites | Equipo entre $1.000 y $100.000.000. |
| Pagos simultáneos | El crédito se bloquea durante el pago. La referencia tiene índice único. |

## Limitaciones

- No hay inicio de sesión (no lo pide el enunciado).
- La lista no tiene paginación.
- No hay anulación de pagos en la interfaz. Se hace con `db/anular-pago.sql`.
- Las cuotas vencidas sin mora (1 a 3 días) se muestran como "Vencida" en el plan y el crédito sigue al día.
