import { z } from 'zod'

/** Tipos das respostas do backend usados só na alimentação. Valores dos alimentos por 100 g; quantidades em gramas. */

export const foodGroupSchema = z.enum(['CARBS', 'LEGUMES', 'PROTEIN', 'DAIRY', 'FATS', 'FRUITS', 'VEGETABLES', 'SWEETS', 'DRINKS', 'OTHER'])
export type FoodGroup = z.infer<typeof foodGroupSchema>

export const mealSchema = z.enum(['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'])
export type Meal = z.infer<typeof mealSchema>

/** Calorias (kcal) e macros (g). */
export const nutrientsSchema = z.object({
  calories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
})
export type Nutrients = z.infer<typeof nutrientsSchema>

export const servingSchema = z.object({ name: z.string(), grams: z.number() })
export type Serving = z.infer<typeof servingSchema>

/** Alimento da lista do usuário (TACO + os que ele criou), com os valores de 100 g. */
export const foodSchema = nutrientsSchema.extend({
  id: z.string(),
  name: z.string(),
  group: foodGroupSchema,
  serving: servingSchema.nullable(),
})
export type Food = z.infer<typeof foodSchema>
export type FoodData = Omit<Food, 'id'>

/** Alimento comido numa refeição: os valores são da quantidade; per100g serve para recalcular. */
export const mealEntrySchema = nutrientsSchema.extend({
  id: z.string(),
  date: z.string(),
  meal: mealSchema,
  foodId: z.string().nullable(),
  name: z.string(),
  grams: z.number(),
  per100g: nutrientsSchema,
})
export type MealEntry = z.infer<typeof mealEntrySchema>

/** Metas do dia; null = sem meta. */
export const nutritionGoalsSchema = z.object({
  calories: z.number().nullable(),
  protein: z.number().nullable(),
  carbs: z.number().nullable(),
  fat: z.number().nullable(),
  waterMl: z.number().nullable(),
})
export type NutritionGoals = z.infer<typeof nutritionGoalsSchema>

export const waterIntakeSchema = z.object({ id: z.string(), ml: z.number() })
export type WaterIntake = z.infer<typeof waterIntakeSchema>

export const nutritionDaySchema = z.object({
  date: z.string(),
  entries: z.array(mealEntrySchema),
  totals: nutrientsSchema,
  water: z.object({ totalMl: z.number(), intakes: z.array(waterIntakeSchema) }),
  goals: nutritionGoalsSchema,
})
export type NutritionDay = z.infer<typeof nutritionDaySchema>
