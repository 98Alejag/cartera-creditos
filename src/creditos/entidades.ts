import { Column, Entity, PrimaryColumn, PrimaryGeneratedColumn } from 'typeorm';

@Entity('creditos')
export class Credito {
  @PrimaryGeneratedColumn() id: number;
  @Column() cedula: string;
  @Column() nombre: string;
  @Column() equipo: string;
  @Column({ name: 'valor_equipo', type: 'int' }) valorEquipo: number;
  @Column({ name: 'cuota_inicial', type: 'int' }) cuotaInicial: number;
  @Column({ name: 'numero_cuotas', type: 'tinyint' }) numeroCuotas: number;
  @Column({ name: 'fecha_inicio', type: 'date' }) fechaInicio: string;
  @Column({ name: 'total_a_pagar', type: 'int' }) totalAPagar: number;
}

@Entity('cuotas')
export class Cuota {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'credito_id' }) creditoId: number;
  @Column({ type: 'tinyint' }) numero: number;
  @Column({ name: 'fecha_vencimiento', type: 'date' }) fechaVencimiento: string;
  @Column({ type: 'int' }) valor: number;
  @Column({ name: 'valor_pagado', type: 'int', default: 0 }) valorPagado: number;
}

@Entity('pagos')
export class Pago {
  @PrimaryGeneratedColumn() id: number;
  @Column({ name: 'credito_id' }) creditoId: number;
  @Column() referencia: string;
  @Column({ type: 'int' }) monto: number;
  @Column({ name: 'fecha_pago', type: 'date' }) fecha: string;
}

@Entity('pagos_cuotas')
export class PagoCuota {
  @PrimaryColumn({ name: 'pago_id' }) pagoId: number;
  @PrimaryColumn({ name: 'cuota_id' }) cuotaId: number;
  @Column({ type: 'int' }) valor: number;
}
