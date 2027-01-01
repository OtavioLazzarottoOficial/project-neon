/** Metas do dia; null = sem meta. Calorias em kcal, macros em gramas, água em ml. */
export interface NutritionGoals {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  waterMl: number | null;
}

export const NO_GOALS: NutritionGoals = { calories: null, protein: null, carbs: null, fat: null, waterMl: null };
