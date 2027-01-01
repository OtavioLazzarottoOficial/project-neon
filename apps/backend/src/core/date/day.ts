/**
 * Dias sem hora (datas de lançamento, dias de tarefa): guardados como meia-noite em UTC,
 * para que o fuso do servidor nunca mude o dia. "Hoje" é o dia em UTC.
 */

/** Hoje (dia sem hora, meia-noite UTC). */
export function today(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Dia no formato "2026-12-29". */
export function toDayString(day: Date): string {
  return day.toISOString().slice(0, 10);
}

/** "2026-12-29" → meia-noite UTC desse dia. */
export function parseDay(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}
