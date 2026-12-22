// B1: carga 12 créditos ficticios. Las fechas son relativas a hoy para que los estados se mantengan.
import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { hoyColombia, sumarMeses } from './common/fechas';
import { CreditosService } from './creditos/creditos.service';
import { Credito } from './creditos/entidades';

const hoy = hoyColombia();

function restarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - dias);
  return d.toISOString().slice(0, 10);
}

// [meses desde el inicio, días extra, valor, inicial, cuotas, cuotas pagadas (admite fracción)]
const CASOS: [number, number, number, number, number, number][] = [
  [7, 0, 900_000, 100_000, 6, 6],       // terminado
  [5, 0, 650_000, 150_000, 4, 4],       // terminado
  [2, 0, 500_000, 100_000, 1, 1],       // terminado
  [3, 10, 1_200_000, 200_000, 6, 3],    // al día
  [2, 5, 1_500_000, 300_000, 12, 2],    // al día
  [0, 12, 800_000, 80_000, 8, 0],       // al día, sin vencimientos
  [1, 2, 700_000, 100_000, 5, 0],       // al día: vencida hace 2 días
  [1, 10, 950_000, 150_000, 6, 0],      // en mora: 10 días
  [3, 15, 1_100_000, 100_000, 10, 1.5], // en mora con abono parcial
  [5, 5, 1_800_000, 300_000, 12, 1],    // en mora: más de 30 días
  [6, 0, 2_000_000, 500_000, 9, 2],     // en mora: más de 30 días
  [4, 20, 600_000, 50_000, 6, 0],       // en mora: sin pagos
];

async function cargar() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error'] });
  const servicio = app.get(CreditosService);

  if ((await app.get(DataSource).getRepository(Credito).count()) > 0) {
    console.log('La base ya tiene créditos. No se cargó nada.');
    return app.close();
  }

  const equipos = ['Samsung Galaxy A16', 'Motorola Moto G35', 'Xiaomi Redmi 14C', 'Tecno Spark 30'];

  for (const [i, [meses, dias, valor, inicial, cuotas, pagadas]] of CASOS.entries()) {
    const fechaInicio = restarDias(sumarMeses(hoy, -meses), dias);
    const credito = await servicio.crear({
      // Los créditos 4 y 5 son del mismo cliente: una persona puede tener varios abiertos.
      cedula: String(1000000001 + (i === 4 ? 3 : i)),
      nombre: `Cliente de Prueba ${i === 4 ? 4 : i + 1}`,
      equipo: equipos[i % equipos.length],
      valorEquipo: valor,
      cuotaInicial: inicial,
      numeroCuotas: cuotas,
      fechaInicio,
    });

    for (let n = 1; n <= Math.ceil(pagadas); n++) {
      const cuota = credito.cuotas[n - 1];
      const completa = n <= pagadas;
      await servicio.registrarPago(credito.id, {
        monto: completa ? cuota.valor : Math.floor(cuota.valor / 2),
        fecha: cuota.fechaVencimiento < hoy ? cuota.fechaVencimiento : hoy,
        referencia: `DEMO-${i + 1}-${n}`,
      }, true);
    }
  }
  console.log(`Se cargaron ${CASOS.length} créditos de ejemplo.`);
  await app.close();
}

cargar().catch((error) => {
  console.error(error);
  process.exit(1);
});
