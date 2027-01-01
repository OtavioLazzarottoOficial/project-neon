/** Meses no formato "2026-12": os comuns vêm de utils/month; aqui, só o que é das finanças. */

export { today } from '@/utils/day'
export { currentMonth, formatMonth, formatMonthShort, shiftMonth } from '@/utils/month'

/** "2026-12-29" → "29/12" (o ano já aparece no mês escolhido) */
export function formatDay(date: string) {
  const [, monthNumber, day] = date.split('-')
  return `${day}/${monthNumber}`
}

