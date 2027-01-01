/**
 * Datas de lançamento são dias sem hora: guardadas como meia-noite em UTC,
 * para que o fuso do servidor nunca mude o dia.
 */

/** Primeiro dia do mês ("2026-12") e o primeiro dia do mês seguinte. */
export function monthRange(month: string): { from: Date; to: Date } {
  const [year, monthNumber] = month.split('-').map(Number);
  return {
    from: new Date(Date.UTC(year, monthNumber - 1, 1)),
    to: new Date(Date.UTC(year, monthNumber, 1)),
  };
}

/**
 * Soma meses mantendo o dia; se o mês não tiver o dia, usa o último
 * (31/01 + 1 mês = 28/02 ou 29/02).
 */
export function addMonths(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

/** Divide um valor em centavos em partes; o que sobra da divisão vai na primeira. */
export function splitAmount(amount: number, parts: number): number[] {
  const base = Math.floor(amount / parts);
  const remainder = amount - base * parts;
  return Array.from({ length: parts }, (_, index) => (index === 0 ? base + remainder : base));
}

/** Soma meses a um mês no formato "2026-12" ("2026-12" + 1 = "2027-01"). */
export function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Mês ("2026-12") de uma data de lançamento. */
export function monthOf(date: Date): string {
  return date.toISOString().slice(0, 7);
}

/** O dia no mês ("2026-02", 31 → 28/02/2026): em mês mais curto, cai no último dia. */
export function dateInMonth(month: string, day: number): Date {
  const [year, monthNumber] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return new Date(Date.UTC(year, monthNumber - 1, Math.min(day, lastDay)));
}

/** Hoje (dia sem hora, meia-noite UTC), no mesmo formato das datas de lançamento. */
export { today } from '@/core/date/day';
