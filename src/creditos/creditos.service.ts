import {
  BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { hoyColombia } from '../common/fechas';
import { CrearCreditoDto, RegistrarPagoDto } from './dto';
import { Credito, Cuota, Pago, PagoCuota } from './entidades';
import { calcularSaldo, calcularTotal, generarPlan, repartirPago } from './reglas';

const COLUMNAS_CREDITO = `id, cedula, nombre, equipo, valor_equipo AS valorEquipo, cuota_inicial AS cuotaInicial,
  numero_cuotas AS numeroCuotas, fecha_inicio AS fechaInicio, total_a_pagar AS totalAPagar, saldo, estado`;

@Injectable()
export class CreditosService {
  constructor(private readonly db: DataSource) {}

  async crear(dto: CrearCreditoDto) {
    if (dto.cuotaInicial >= dto.valorEquipo) {
      throw new BadRequestException('La cuota inicial debe ser menor que el valor del equipo');
    }
    const total = calcularTotal(dto.valorEquipo - dto.cuotaInicial, dto.numeroCuotas);
    if (total < dto.numeroCuotas) {
      throw new BadRequestException('El valor financiado es muy bajo para ese número de cuotas');
    }

    // El crédito y su plan se guardan juntos o no se guarda nada.
    const id = await this.db.transaction(async (tx) => {
      const credito = await tx.save(Credito, { ...dto, totalAPagar: total });
      const plan = generarPlan(total, dto.numeroCuotas, dto.fechaInicio);
      await tx.insert(Cuota, plan.map((c) => ({ ...c, creditoId: credito.id })));
      return credito.id;
    });
    return this.ver(id);
  }

  // activos=true devuelve los créditos con saldo de UNA cédula completa, para registrar pagos.
  listar(cedula = '', activos = false) {
    if (!/^\d{0,10}$/.test(cedula)) {
      throw new BadRequestException('La búsqueda por cédula solo admite dígitos');
    }
    if (activos && !/^\d{6,10}$/.test(cedula)) {
      throw new BadRequestException('Escribe la cédula completa, de 6 a 10 dígitos');
    }
    const filtro = activos ? 'cedula = ? AND saldo > 0' : 'cedula LIKE ?';
    return this.db
      .query(`SELECT ${COLUMNAS_CREDITO} FROM vista_creditos WHERE ${filtro} ORDER BY id DESC`, [
        activos ? cedula : `${cedula}%`,
      ])
      .then((filas: any[]) => filas.map(conSaldoNumerico));
  }

  async ver(id: number) {
    const [credito] = await this.db.query(`SELECT ${COLUMNAS_CREDITO} FROM vista_creditos WHERE id = ?`, [id]);
    if (!credito) throw new NotFoundException('El crédito no existe');

    const hoy = hoyColombia();
    const cuotas = await this.db.getRepository(Cuota).find({ where: { creditoId: id }, order: { numero: 'ASC' } });
    const pagos = await this.db.getRepository(Pago).find({ where: { creditoId: id }, order: { id: 'ASC' } });

    return {
      ...conSaldoNumerico(credito),
      cuotas: cuotas.map((c) => ({
        numero: c.numero,
        fechaVencimiento: c.fechaVencimiento,
        valor: c.valor,
        valorPagado: c.valorPagado,
        estado: estadoCuota(c, hoy),
      })),
      pagos: pagos.map(({ id, referencia, monto, fecha }) => ({ id, referencia, monto, fecha })),
      // Cédula, crédito y número de pago. Cambia solo cuando se guarda un pago,
      // así un reintento usa la misma referencia y no se duplica (R7).
      referenciaSugerida: `${credito.cedula}-${id}-${pagos.length + 1}`,
    };
  }

  // cargaInicial solo lo usan los datos de ejemplo, que necesitan pagos de meses anteriores.
  // El API nunca lo activa.
  async registrarPago(creditoId: number, dto: RegistrarPagoDto, cargaInicial = false) {
    if (dto.fecha > hoyColombia()) {
      throw new BadRequestException('La fecha del pago no puede ser futura');
    }
    try {
      return await this.guardarPago(creditoId, dto, cargaInicial);
    } catch (error: any) {
      // Otra petición guardó la misma referencia al mismo tiempo. El segundo intento la encuentra.
      if (error?.code === 'ER_DUP_ENTRY') return this.guardarPago(creditoId, dto, cargaInicial);
      throw error;
    }
  }

  private guardarPago(creditoId: number, dto: RegistrarPagoDto, cargaInicial: boolean) {
    return this.db.transaction('READ COMMITTED', async (tx) => {
      // Bloquea el crédito: dos pagos del mismo crédito se procesan uno después del otro.
      const credito = await tx.findOne(Credito, { where: { id: creditoId }, lock: { mode: 'pessimistic_write' } });
      if (!credito) throw new NotFoundException('El crédito no existe');

      // R7. Va antes de R6: repetir el último pago no debe fallar por saldo.
      const existente = await tx.findOneBy(Pago, { referencia: dto.referencia });
      if (existente) {
        const esElMismo =
          existente.creditoId === creditoId && existente.monto === dto.monto && existente.fecha === dto.fecha;
        if (!esElMismo) {
          throw new ConflictException(`La referencia ${existente.referencia} ya se usó en otro pago`);
        }
        return this.respuestaPago(tx, existente, true);
      }

      // No se registran pagos con fecha anterior a hoy. Va después de R7 para que
      // reintentar al día siguiente un pago ya guardado no falle.
      if (!cargaInicial && dto.fecha < hoyColombia()) {
        throw new BadRequestException('La fecha del pago no puede ser anterior a hoy');
      }

      const cuotas = await tx.find(Cuota, { where: { creditoId }, order: { numero: 'ASC' } });
      const saldo = calcularSaldo(cuotas);
      if (dto.monto > saldo) {
        // R6: la excepción revierte la transacción.
        throw new UnprocessableEntityException(
          `El pago de $${dto.monto.toLocaleString('es-CO')} supera el saldo pendiente de $${saldo.toLocaleString('es-CO')}`,
        );
      }

      const pago = await tx.save(Pago, {
        creditoId, referencia: dto.referencia, monto: dto.monto, fecha: dto.fecha,
      });
      for (const { cuota, valor } of repartirPago(cuotas, dto.monto)) {
        await tx.update(Cuota, cuota.id, { valorPagado: cuota.valorPagado + valor });
        await tx.insert(PagoCuota, { pagoId: pago.id, cuotaId: cuota.id, valor });
      }
      return this.respuestaPago(tx, pago, false);
    });
  }

  private async respuestaPago(tx: EntityManager, pago: Pago, duplicado: boolean) {
    const aplicadoA = await tx.query(
      `SELECT q.numero AS cuota, pc.valor AS valorAplicado, q.valor - q.valor_pagado AS saldoCuota
         FROM pagos_cuotas pc JOIN cuotas q ON q.id = pc.cuota_id
        WHERE pc.pago_id = ? ORDER BY q.numero`,
      [pago.id],
    );
    const [{ saldo, estado }] = await tx.query('SELECT saldo, estado FROM vista_creditos WHERE id = ?', [pago.creditoId]);
    return {
      duplicado,
      pago: { id: pago.id, referencia: pago.referencia, monto: pago.monto, fecha: pago.fecha },
      aplicadoA: aplicadoA.map((a: any) => ({ ...a, saldoCuota: Number(a.saldoCuota) })),
      saldo: Number(saldo),
      estado,
    };
  }
}

// MySQL puede entregar las sumas como texto.
function conSaldoNumerico(credito: any) {
  return { ...credito, saldo: Number(credito.saldo) };
}

function estadoCuota(cuota: Cuota, hoy: string) {
  if (cuota.valorPagado === cuota.valor) return 'pagada';
  if (cuota.fechaVencimiento < hoy) return 'vencida';
  return cuota.valorPagado > 0 ? 'parcial' : 'pendiente';
}
