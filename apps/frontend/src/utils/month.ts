/** Meses no formato "2026-12" (como na URL e na API), no fuso de quem usa. */

import { today } from '@/utils/day'

function pad(value: number) {
  return String(value).padStart(2, '0')
}

export function currentMonth() {
  return today().slice(0, 7)
}

/** "2026-12" + 1 → "2027-01" */
export function shiftMonth(month: string, delta: number) {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(year, monthNumber - 1 + delta, 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

/** "2026-12" → "dezembro de 2026" */
export function formatMonth(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

/** "2026-12" → "dez" (para o eixo dos gráficos) */
export function formatMonthShort(month: string) {
  const [year, monthNumber] = month.split('-').map(Number)
  return new Date(year, monthNumber - 1, 1).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
}
