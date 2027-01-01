/** Refeição do dia. */
export const Meal = {
  BREAKFAST: 'BREAKFAST',
  LUNCH: 'LUNCH',
  SNACK: 'SNACK',
  DINNER: 'DINNER',
} as const;

export type Meal = (typeof Meal)[keyof typeof Meal];

export const MEALS = Object.values(Meal) as [Meal, ...Meal[]];
