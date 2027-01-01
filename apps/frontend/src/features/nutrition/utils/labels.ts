import type { FoodGroup, Meal } from '@/features/nutrition/types'

/** Grupos dos alimentos, na ordem em que aparecem na lista. */
export const FOOD_GROUPS: { value: FoodGroup; label: string }[] = [
  { value: 'CARBS', label: 'Cereais e tubérculos' },
  { value: 'LEGUMES', label: 'Feijões' },
  { value: 'PROTEIN', label: 'Carnes e ovos' },
  { value: 'DAIRY', label: 'Laticínios' },
  { value: 'FRUITS', label: 'Frutas' },
  { value: 'VEGETABLES', label: 'Verduras e legumes' },
  { value: 'FATS', label: 'Gorduras e castanhas' },
  { value: 'SWEETS', label: 'Doces' },
  { value: 'DRINKS', label: 'Bebidas' },
  { value: 'OTHER', label: 'Outros' },
]

const GROUP_LABELS = Object.fromEntries(FOOD_GROUPS.map((group) => [group.value, group.label])) as Record<FoodGroup, string>
export const foodGroupLabel = (group: FoodGroup) => GROUP_LABELS[group]

/** Refeições, na ordem do dia. */
export const MEALS: { value: Meal; label: string }[] = [
  { value: 'BREAKFAST', label: 'Café da manhã' },
  { value: 'LUNCH', label: 'Almoço' },
  { value: 'SNACK', label: 'Lanche' },
  { value: 'DINNER', label: 'Jantar' },
]

const MEAL_LABELS = Object.fromEntries(MEALS.map((meal) => [meal.value, meal.label])) as Record<Meal, string>
export const mealLabel = (meal: Meal) => MEAL_LABELS[meal]

/** Refeição mais provável pela hora (para já vir escolhida ao adicionar). */
export function mealForHour(hour: number): Meal {
  if (hour < 10) return 'BREAKFAST'
  if (hour < 15) return 'LUNCH'
  if (hour < 18) return 'SNACK'
  return 'DINNER'
}
