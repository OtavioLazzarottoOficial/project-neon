import { z } from 'zod';
import { dateSchema } from '@/infra/http/validation/common-schemas';
import { round1 } from '@/modules/nutrition/domain/enterprise/entities/nutrients';
import { FOOD_GROUPS } from '@/modules/nutrition/domain/enterprise/entities/food-group';
import { MEALS } from '@/modules/nutrition/domain/enterprise/entities/meal';

/** Validações das rotas de alimentação. Valores dos alimentos por 100 g; quantidades em gramas; água em ml. */

/** Valor de 100 g com uma casa decimal (o resto é arredondado). */
const per100Schema = (max: number) => z.number().min(0).max(max).transform(round1);
/** Quantidade comida: de 1 g a 5 kg. */
const gramsSchema = z.number().int().min(1).max(5000);

/** Corpo de criar e editar alimento. A porção é opcional: nome e gramas juntos, ou null. */
export const foodBodySchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    group: z.enum(FOOD_GROUPS),
    calories: per100Schema(900),
    // Cada macro tem no máximo 100 g em 100 g
    protein: per100Schema(100),
    carbs: per100Schema(100),
    fat: per100Schema(100),
    serving: z
      .object({ name: z.string().trim().min(1).max(30), grams: z.number().int().min(1).max(2000) })
      .nullish()
      .transform((value) => value ?? null),
  })
  .refine((food) => food.protein + food.carbs + food.fat <= 100, {
    message: 'Proteína, carboidrato e gordura somam mais de 100 g em 100 g',
    path: ['fat'],
  });

export const nutritionDayQuerySchema = z.object({ date: dateSchema.optional() });

export const mealEntryBodySchema = z.object({
  date: dateSchema,
  meal: z.enum(MEALS),
  foodId: z.uuid(),
  grams: gramsSchema,
});

/** Só os campos enviados mudam. */
export const mealEntryPatchSchema = z
  .object({ meal: z.enum(MEALS).optional(), grams: gramsSchema.optional() })
  .refine((body) => body.meal !== undefined || body.grams !== undefined, { message: 'Envie meal ou grams' });

const goalSchema = (max: number) =>
  z
    .number()
    .int()
    .min(1)
    .max(max)
    .nullish()
    .transform((value) => value ?? null);

/** Metas do dia; ausente ou null = sem meta. */
export const nutritionGoalsBodySchema = z.object({
  calories: goalSchema(10_000),
  protein: goalSchema(1000),
  carbs: goalSchema(2000),
  fat: goalSchema(1000),
  waterMl: goalSchema(10_000),
});

/** Água: de 10 ml a 2 litros por vez. */
export const waterIntakeBodySchema = z.object({ date: dateSchema, ml: z.number().int().min(10).max(2000) });

/** Período do histórico: de 1 a 31 dias, com os dois dias. */
export const nutritionHistoryQuerySchema = z
  .object({ from: dateSchema, to: dateSchema })
  .refine((query) => query.from <= query.to, { message: 'from depois de to', path: ['to'] })
  .refine((query) => query.to.getTime() - query.from.getTime() <= 30 * 86_400_000, {
    message: 'Use no máximo 31 dias',
    path: ['to'],
  });
