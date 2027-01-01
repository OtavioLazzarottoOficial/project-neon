import type { Nutrients } from '@/features/nutrition/types'

const decimal = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
const integer = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** "1.234 kcal" (sem casas: ninguém conta meia caloria). */
export const formatKcal = (value: number) => `${integer.format(value)} kcal`

/** "12,5 g". */
export const formatGrams = (value: number) => `${decimal.format(value)} g`

/** "1,5 L" a partir de 1 litro; "750 ml" abaixo. */
export const formatMl = (value: number) => (value >= 1000 ? `${decimal.format(value / 1000)} L` : `${integer.format(value)} ml`)

/** Valores de 100 g levados para a quantidade, com uma casa. */
export function scaleNutrients(per100g: Nutrients, grams: number): Nutrients {
  const scale = (value: number) => Math.round(value * grams * 10 / 100) / 10
  return { calories: scale(per100g.calories), protein: scale(per100g.protein), carbs: scale(per100g.carbs), fat: scale(per100g.fat) }
}

/** Número digitado com vírgula ou ponto ("12,5") → 12.5; vazio ou inválido → null. */
export function parseDecimal(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'))
  return text.trim() && Number.isFinite(value) ? value : null
}

/** 12.5 → "12,5" (para preencher campos). */
export const toDecimalInput = (value: number) => String(value).replace('.', ',')

/** As macros, na ordem em que aparecem, com rótulos curtos. */
export const MACROS = [
  { key: 'protein', label: 'Proteína', short: 'P' },
  { key: 'carbs', label: 'Carboidrato', short: 'C' },
  { key: 'fat', label: 'Gordura', short: 'G' },
] as const
