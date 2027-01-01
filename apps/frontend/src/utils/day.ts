/** Dias no formato "2026-12-29" (como na URL e na API), sempre no fuso de quem usa. */

function pad(value: number) {
  return String(value).padStart(2, '0')
}

/** Hoje no formato "2026-12-29", no fuso de quem usa. */
export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** "2026-12-29" → Date em UTC, para fazer contas de dia sem o fuso atrapalhar. */
function toUtc(day: string) {
  return new Date(`${day}T00:00:00Z`)
}

/** Soma dias ("2026-12-31" + 1 = "2027-01-01"). */
export function shiftDay(day: string, delta: number) {
  const date = toUtc(day)
  date.setUTCDate(date.getUTCDate() + delta)
  return date.toISOString().slice(0, 10)
}

/** Dia da semana: 0 = domingo ... 6 = sábado. */
export function weekdayOf(day: string) {
  return toUtc(day).getUTCDay()
}

/** "terça-feira, 29 de dezembro" (com o ano só se não for o atual). */
export function formatDayLong(day: string) {
  const sameYear = day.slice(0, 4) === today().slice(0, 4)
  return toUtc(day).toLocaleDateString('pt-BR', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

/** "Hoje", "Amanhã", "Ontem" ou "27/12" (com o ano se não for o atual). */
export function formatDayShort(day: string) {
  const now = today()
  if (day === now) return 'Hoje'
  if (day === shiftDay(now, 1)) return 'Amanhã'
  if (day === shiftDay(now, -1)) return 'Ontem'
  const [year, month, date] = day.split('-')
  return year === now.slice(0, 4) ? `${date}/${month}` : `${date}/${month}/${year}`
}

/** Segunda-feira da semana do dia (a semana vai de segunda a domingo). */
export function startOfWeek(day: string) {
  const weekday = weekdayOf(day)
  return shiftDay(day, weekday === 0 ? -6 : 1 - weekday)
}

/** "28 de dez. a 3 de jan." (com o ano se a semana não for do ano atual). */
export function formatWeekRange(monday: string) {
  const sunday = shiftDay(monday, 6)
  const sameYear = sunday.slice(0, 4) === today().slice(0, 4)
  const format = (day: string, withYear: boolean) =>
    toUtc(day).toLocaleDateString('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
  return `${format(monday, false)} a ${format(sunday, !sameYear)}`
}
