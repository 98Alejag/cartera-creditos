// Reglas de negocio puras: no usan base de datos, por eso se prueban solas.
import { sumarMeses } from '../common/fechas';

export interface CuotaPlan {
  numero: number;
  fechaVencimiento: string;
  valor: number;
}

export interface CuotaConSaldo {
  id: number;
  numero: number;
  valor: number;
  valorPagado: number;
}

// R2: interés simple del 2 % mensual. Se calcula con enteros.
export function calcularTotal(financiado: number, numeroCuotas: number): number {
  return Math.round((financiado * (100 + 2 * numeroCuotas)) / 100);
}

// R3 y R4
export function generarPlan(total: number, numeroCuotas: number, fechaInicio: string): CuotaPlan[] {
  const base = Math.floor(total / numeroCuotas);
  return Array.from({ length: numeroCuotas }, (_, i) => ({
    numero: i + 1,
    fechaVencimiento: sumarMeses(fechaInicio, i + 1),
    valor: i === numeroCuotas - 1 ? total - base * (numeroCuotas - 1) : base,
  }));
}

export function calcularSaldo(cuotas: CuotaConSaldo[]): number {
  return cuotas.reduce((suma, c) => suma + c.valor - c.valorPagado, 0);
}

// R5: primero la cuota pendiente más antigua. R6 se valida antes de llamar esta función.
export function repartirPago(cuotas: CuotaConSaldo[], monto: number) {
  let disponible = monto;
  const aplicaciones: { cuota: CuotaConSaldo; valor: number }[] = [];
  for (const cuota of [...cuotas].sort((a, b) => a.numero - b.numero)) {
    const valor = Math.min(disponible, cuota.valor - cuota.valorPagado);
    if (valor <= 0) continue;
    aplicaciones.push({ cuota, valor });
    disponible -= valor;
  }
  return aplicaciones;
}
