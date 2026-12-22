// Crea las tablas en un MySQL instalado sin Docker.
require('dotenv/config');
const { readFileSync } = require('fs');
const { join } = require('path');
const mysql = require('mysql2/promise');

(async () => {
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });
  await conexion.query(readFileSync(join(__dirname, '..', 'db', 'esquema.sql'), 'utf8'));
  await conexion.end();
  console.log('Esquema creado.');
})().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
