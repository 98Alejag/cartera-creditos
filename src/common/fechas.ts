// Las fechas viajan como texto AAAA-MM-DD para evitar cambios de día por zona horaria.

export function hoyColombia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

export function esFechaValida(texto: unknown): boolean {
  if (typeof texto !== 'string' || !/^20\d{2}-\d{2}-\d{2}$/.test(texto)) return false;
  const fecha = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

// R4: conserva el día. Si el mes no lo tiene, usa el último día del mes.
export function sumarMeses(fecha: string, meses: number): string {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const primero = new Date(Date.UTC(anio, mes - 1 + meses, 1));
  const ultimoDia = new Date(Date.UTC(primero.getUTCFullYear(), primero.getUTCMonth() + 1, 0)).getUTCDate();
  primero.setUTCDate(Math.min(dia, ultimoDia));
  return primero.toISOString().slice(0, 10);
}
