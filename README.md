# Mini cartera de créditos

API REST (NestJS y TypeScript), base de datos MySQL 8 e interfaz web en HTML y JavaScript.

## Ejecutar con Docker

1. Copia `.env.example` como `.env` y cambia las claves.
2. `docker compose up -d --build`
3. Carga los datos de ejemplo: `docker compose exec app node dist/seed.js`
4. Abre http://localhost:3000

Las tablas se crean la primera vez. Para empezar de cero (borra los datos): `docker compose down -v`.

## Ejecutar sin Docker

Necesitas Node 22 y MySQL 8. Crea una base `cartera` y un usuario con permisos sobre ella. Pon sus datos en `.env`.

```
npm ci
npm run db:esquema
npm run build
npm run db:datos
npm start
```

## Pruebas

`npm test` prueba las reglas de negocio con el ejemplo del enunciado.

`npm run test:api` prueba el API contra MySQL. Borra datos, por eso exige una base terminada en `_test`. Créala, dale permisos al usuario y ejecuta:

```
DB_NAME=cartera_test npm run db:esquema
DB_NAME=cartera_test npm run test:api
```

En PowerShell: `$env:DB_NAME="cartera_test"` y luego los dos comandos.

## API

| Método | Ruta | Uso |
| --- | --- | --- |
| POST | /api/creditos | Crear crédito: cedula, nombre, equipo, valorEquipo, cuotaInicial, numeroCuotas, fechaInicio |
| GET | /api/creditos?cedula=123 | Listar y buscar (la cédula busca por su inicio) |
| GET | /api/creditos?cedula=1000000004&activos=true | Créditos con saldo de una cédula completa |
| GET | /api/creditos/:id | Plan de cuotas y pagos |
| POST | /api/creditos/:id/pagos | Registrar pago: monto, fecha, referencia |

Respuestas de error: 400 dato inválido, 404 no existe, 409 referencia usada en otro pago, 422 el pago supera el saldo.

## Estructura

| Archivo | Contenido |
| --- | --- |
| src/creditos/reglas.ts | Cálculos: total, plan y reparto del pago |
| src/creditos/creditos.service.ts | Transacciones y consultas |
| src/creditos/dto.ts | Validaciones |
| db/esquema.sql | Tablas y vista de saldos y estados |
| db/consultas.sql | Las tres consultas (B2) |
| public/ | Interfaz web |

## Documentos

- [Decisiones](docs/DECISIONES.md)
- [Respaldo y restauración](docs/RESPALDO.md)
- [Caso de soporte](docs/SOPORTE.md)
- [Cómo lo resolví](docs/COMO-LO-HICE.md)
