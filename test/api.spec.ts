// Pruebas del API contra MySQL. Borran datos, por eso exigen una base terminada en _test.
import 'dotenv/config';
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { hoyColombia } from '../src/common/fechas';
import { configurar } from '../src/configurar';

describe('API de créditos', () => {
  let app: NestExpressApplication;
  const http = () => request(app.getHttpServer());
  const base = {
    cedula: '123456', nombre: 'Prueba', equipo: 'Celular de prueba', valorEquipo: 1_200_000, cuotaInicial: 200_000,
    numeroCuotas: 6, fechaInicio: '2027-01-31',
  };
  const crear = async () => (await http().post('/api/creditos').send(base).expect(201)).body;
  const pagar = (id: number, monto: number, referencia: string, fecha = hoyColombia()) =>
    http().post(`/api/creditos/${id}/pagos`).send({ monto, referencia, fecha });

  beforeAll(async () => {
    if (!process.env.DB_NAME?.endsWith('_test')) throw new Error('Usa DB_NAME terminado en _test');
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication<NestExpressApplication>();
    configurar(app);
    await app.init();
    for (const tabla of ['pagos_cuotas', 'pagos', 'cuotas', 'creditos']) {
      await app.get(DataSource).query(`DELETE FROM ${tabla}`);
    }
  });
  afterAll(() => app?.close());

  it('aplica el pago y no lo duplica', async () => {
    const credito = await crear();
    const primero = await pagar(credito.id, 200_000, 'A-1').expect(201);
    expect(primero.body.saldo).toBe(920_000);
    expect(primero.body.aplicadoA.map((a: any) => a.valorAplicado)).toEqual([186666, 13334]);

    const repetido = await pagar(credito.id, 200_000, 'A-1').expect(200);
    expect(repetido.body.duplicado).toBe(true);
    const detalle = (await http().get(`/api/creditos/${credito.id}`).expect(200)).body;
    expect(detalle.pagos).toHaveLength(1);
    expect(detalle.saldo).toBe(920_000);
  });

  it('rechaza una referencia usada con otros datos', async () => {
    const credito = await crear();
    await pagar(credito.id, 1000, 'B-1').expect(201);
    await pagar(credito.id, 2000, 'B-1').expect(409);
  });

  it('rechaza un pago mayor que el saldo sin guardar nada', async () => {
    const credito = await crear();
    await pagar(credito.id, 1_120_001, 'C-1').expect(422);
    const detalle = (await http().get(`/api/creditos/${credito.id}`)).body;
    expect(detalle.pagos).toHaveLength(0);
    expect(detalle.saldo).toBe(1_120_000);
  });

  it('repetir el pago final responde 200 y queda terminado', async () => {
    const credito = await crear();
    await pagar(credito.id, 1_120_000, 'D-1').expect(201);
    const repetido = await pagar(credito.id, 1_120_000, 'D-1').expect(200);
    expect(repetido.body.estado).toBe('terminado');
  });

  it('con peticiones simultáneas guarda un solo pago', async () => {
    const credito = await crear();
    const respuestas = await Promise.all(Array.from({ length: 5 }, () => pagar(credito.id, 1000, 'E-1')));
    expect(respuestas.map((r) => r.status).sort()).toEqual([200, 200, 200, 200, 201]);
  });

  it('no permite superar el saldo con pagos simultáneos', async () => {
    const credito = await crear();
    const respuestas = await Promise.all([pagar(credito.id, 700_000, 'F-1'), pagar(credito.id, 700_000, 'F-2')]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 422]);
  });

  it('con la misma referencia en dos créditos a la vez guarda uno', async () => {
    const [a, b] = [await crear(), await crear()];
    const respuestas = await Promise.all([pagar(a.id, 1000, 'G-1'), pagar(b.id, 1000, 'G-1')]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it.each([
    { cedula: '12a456' }, { cedula: '12345' }, { cuotaInicial: 1_200_000 }, { numeroCuotas: 13 },
    { numeroCuotas: 0 }, { valorEquipo: 1000.5 }, { valorEquipo: '1200000' }, { fechaInicio: '2027-02-30' },
    { nombre: '   ' }, { equipo: '' }, { extra: 1 },
  ])('rechaza crédito inválido %o', async (cambio) => {
    await http().post('/api/creditos').send({ ...base, ...cambio }).expect(400);
  });

  it('rechaza una fecha anterior a hoy sin guardar nada', async () => {
    const credito = await crear();
    await pagar(credito.id, 1000, 'P-1', '2026-01-15').expect(400);
    const detalle = (await http().get(`/api/creditos/${credito.id}`)).body;
    expect(detalle.pagos).toHaveLength(0);
  });

  it('lista solo los créditos activos de una cédula completa', async () => {
    const enviar = (cedula: string) => http().post('/api/creditos').send({ ...base, cedula }).expect(201);
    const [a, b] = [(await enviar('7777777')).body, (await enviar('7777777')).body];
    await enviar('77777778');
    await pagar(a.id, 1_120_000, 'Q-1').expect(201);

    const { body } = await http().get('/api/creditos?cedula=7777777&activos=true').expect(200);
    expect(body.map((c: any) => c.id)).toEqual([b.id]);
    await http().get('/api/creditos?cedula=777&activos=true').expect(400);
  });

  it('sugiere una referencia que cambia solo al guardar un pago', async () => {
    const credito = await crear();
    expect(credito.referenciaSugerida).toBe(`123456-${credito.id}-1`);
    await pagar(credito.id, 1000, credito.referenciaSugerida).expect(201);
    const { body } = await http().get(`/api/creditos/${credito.id}`);
    expect(body.referenciaSugerida).toBe(`123456-${credito.id}-2`);
  });

  it('rechaza monto cero y fecha futura', async () => {
    const credito = await crear();
    await pagar(credito.id, 0, 'H-1').expect(400);
    await pagar(credito.id, 1000, 'H-2', '2099-01-01').expect(400);
    await pagar(999999, 1000, 'H-3').expect(404);
  });
});
