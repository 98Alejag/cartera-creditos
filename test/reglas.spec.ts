import { esFechaValida, sumarMeses } from '../src/common/fechas';
import { calcularSaldo, calcularTotal, generarPlan, repartirPago } from '../src/creditos/reglas';

describe('ejemplo del enunciado', () => {
  const plan = generarPlan(calcularTotal(1_000_000, 6), 6, '2027-01-31');

  it('calcula total y cuotas', () => {
    expect(calcularTotal(1_000_000, 6)).toBe(1_120_000);
    expect(plan.map((c) => c.valor)).toEqual([186666, 186666, 186666, 186666, 186666, 186670]);
  });

  it('calcula vencimientos', () => {
    expect(plan.map((c) => c.fechaVencimiento)).toEqual([
      '2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31', '2027-06-30', '2027-07-31',
    ]);
  });

  it('reparte un pago de 200.000', () => {
    const cuotas = plan.map((c) => ({ ...c, id: c.numero, valorPagado: 0 }));
    const aplicado = repartirPago(cuotas, 200_000);
    expect(aplicado.map((a) => [a.cuota.numero, a.valor])).toEqual([[1, 186666], [2, 13334]]);
    expect(calcularSaldo(cuotas) - 200_000).toBe(920_000);
  });
});

describe('fechas', () => {
  it('respeta años bisiestos y cambio de año', () => {
    expect(sumarMeses('2028-01-31', 1)).toBe('2028-02-29');
    expect(sumarMeses('2026-11-30', 3)).toBe('2027-02-28');
  });

  it('rechaza fechas que no existen', () => {
    expect(esFechaValida('2027-02-30')).toBe(false);
    expect(esFechaValida('2027-02-28')).toBe(true);
  });
});
