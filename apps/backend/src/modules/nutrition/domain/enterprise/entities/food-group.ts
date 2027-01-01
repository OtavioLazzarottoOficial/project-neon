/** Grupo do alimento, para organizar e filtrar a lista. */
export const FoodGroup = {
  CARBS: 'CARBS',
  LEGUMES: 'LEGUMES',
  PROTEIN: 'PROTEIN',
  DAIRY: 'DAIRY',
  FATS: 'FATS',
  FRUITS: 'FRUITS',
  VEGETABLES: 'VEGETABLES',
  SWEETS: 'SWEETS',
  DRINKS: 'DRINKS',
  OTHER: 'OTHER',
} as const;

export type FoodGroup = (typeof FoodGroup)[keyof typeof FoodGroup];

export const FOOD_GROUPS = Object.values(FoodGroup) as [FoodGroup, ...FoodGroup[]];
