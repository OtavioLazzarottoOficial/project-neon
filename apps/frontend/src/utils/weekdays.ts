/** Dias da semana como na API: 0 = domingo ... 6 = sábado. */
export const WEEKDAYS = [
  { value: 0, short: 'Dom', letter: 'D', name: 'domingo' },
  { value: 1, short: 'Seg', letter: 'S', name: 'segunda' },
  { value: 2, short: 'Ter', letter: 'T', name: 'terça' },
  { value: 3, short: 'Qua', letter: 'Q', name: 'quarta' },
  { value: 4, short: 'Qui', letter: 'Q', name: 'quinta' },
  { value: 5, short: 'Sex', letter: 'S', name: 'sexta' },
  { value: 6, short: 'Sáb', letter: 'S', name: 'sábado' },
] as const

export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]
export const WORKDAYS = [1, 2, 3, 4, 5]
const WEEKEND = [0, 6]

const same = (a: number[], b: number[]) => a.length === b.length && a.every((day, index) => day === b[index])

/** "Todo dia", "Dias úteis", "Fim de semana" ou "Seg, Qua, Sex" (segunda primeiro). */
export function formatWeekdays(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b)
  if (same(sorted, EVERY_DAY)) return 'Todo dia'
  if (same(sorted, WORKDAYS)) return 'Dias úteis'
  if (same(sorted, WEEKEND)) return 'Fim de semana'
  const mondayFirst = [...sorted.filter((day) => day !== 0), ...sorted.filter((day) => day === 0)]
  return mondayFirst.map((day) => WEEKDAYS[day].short).join(', ')
}
