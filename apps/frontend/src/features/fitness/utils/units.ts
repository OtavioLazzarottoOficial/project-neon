/** Unidades da academia: a API usa gramas, segundos e metros; a tela mostra kg, minutos e km. */

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const oneDecimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })

/** 42500 → "42,5 kg"; 1275000 → "1.275 kg" */
export function formatWeight(grams: number) {
  return `${decimal.format(grams / 1000)} kg`
}

/** 42500 → "42,5" (para o campo) */
export function toDecimalInput(value: number, unit: number) {
  return decimal.format(value / unit).replace(/\./g, '')
}

/**
 * Lê um número digitado ("42,5", "42.5", "40") e converte para a unidade da API
 * (`unit` = quantas unidades da API há em uma da tela: 1000 g em 1 kg).
 * Vazio → null; inválido ou negativo → undefined.
 */
export function parseDecimalInput(input: string, unit: number): number | null | undefined {
  const value = input.trim().replace(',', '.')
  if (!value) return null
  if (!/^\d+(\.\d+)?$/.test(value)) return undefined
  return Math.round(Number(value) * unit)
}

/** Número inteiro digitado ("12"); vazio → null; inválido → undefined. */
export function parseIntegerInput(input: string): number | null | undefined {
  const value = input.trim()
  if (!value) return null
  return /^\d+$/.test(value) ? Number(value) : undefined
}

/** 1200 → "20 min"; 3900 → "1 h 05 min"; 45 → "45 s" */
export function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds} s`
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.round((seconds % 3600) / 60)
  if (hours === 0) return `${minutes} min`
  return `${hours} h ${String(minutes).padStart(2, '0')} min`
}

/** 3200 → "3,2 km"; 800 → "800 m" */
export function formatDistance(meters: number) {
  return meters < 1000 ? `${meters} m` : `${oneDecimal.format(meters / 1000)} km`
}

/** Para cronômetros: 65 → "1:05"; 3723 → "1:02:03" */
export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

/** Minutos entre o começo e o fim do treino. */
export function workoutMinutes(startedAt: string, finishedAt: string) {
  return Math.max(1, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60_000))
}
