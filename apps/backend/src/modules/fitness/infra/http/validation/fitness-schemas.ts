import { z } from 'zod';
import { dateSchema, monthSchema, weekdaysSchema } from '@/infra/http/validation/common-schemas';
import { normalizeYoutubeUrl } from '@/modules/fitness/domain/application/utils/youtube';
import { MUSCLE_GROUPS } from '@/modules/fitness/domain/enterprise/entities/muscle-group';

/** Validações das rotas de academia. Cargas em gramas (inteiro), tempo em segundos, distância em metros. */

/** Carga em gramas: até 1.000 kg. */
const weightSchema = z.number().int().min(0).max(1_000_000);
const secondsSchema = z.number().int().min(0).max(86_400);
const metersSchema = z.number().int().min(0).max(1_000_000);
const nameSchema = z.string().trim().min(1).max(80);
/** Exercício da lista do usuário; ausente ou null = digitado à mão (fichas antigas). */
const exerciseIdSchema = z
  .uuid()
  .nullish()
  .transform((value) => value ?? null);

/** Link do YouTube em qualquer formato comum; vazio ou null = sem vídeo. Guardado como watch?v=ID. */
const videoUrlSchema = z
  .string()
  .trim()
  .max(300)
  .nullish()
  .transform((value, ctx) => {
    if (!value) return null;
    const url = normalizeYoutubeUrl(value);
    if (!url) {
      ctx.addIssue({ code: 'custom', message: 'Use um link do YouTube' });
      return z.NEVER;
    }
    return url;
  });

/** Corpo de criar e editar exercício da lista. */
export const exerciseBodySchema = z.object({
  name: nameSchema,
  muscleGroup: z.enum(MUSCLE_GROUPS),
  videoUrl: videoUrlSchema,
});

const strengthExerciseSchema = z
  .object({
    id: z.uuid().optional(),
    exerciseId: exerciseIdSchema,
    name: nameSchema,
    kind: z.literal('STRENGTH'),
    /** Cada série com as suas repetições e carga sugerida (pirâmide: 12, 10, 8, 8 subindo a carga). */
    sets: z
      .array(
        z
          .object({ reps: z.number().int().min(1).max(100), weight: weightSchema.nullish() })
          .transform((set) => ({ reps: set.reps, weight: set.weight ?? null })),
      )
      .min(1)
      .max(20),
    /** Descanso entre as séries: até 15 min. */
    restSeconds: z.number().int().min(0).max(900).nullish(),
  })
  .transform((exercise) => ({
    ...exercise,
    restSeconds: exercise.restSeconds ?? null,
    durationSeconds: null,
    distanceMeters: null,
  }));

const cardioExerciseSchema = z
  .object({
    id: z.uuid().optional(),
    exerciseId: exerciseIdSchema,
    name: nameSchema,
    kind: z.literal('CARDIO'),
    durationSeconds: secondsSchema.nullish(),
    distanceMeters: metersSchema.nullish(),
  })
  .transform((exercise) => ({
    ...exercise,
    sets: [],
    restSeconds: null,
    durationSeconds: exercise.durationSeconds ?? null,
    distanceMeters: exercise.distanceMeters ?? null,
  }));

/** Corpo de criar e editar ficha: a lista de exercícios vem inteira, na ordem. */
export const workoutPlanBodySchema = z.object({
  name: z.string().trim().min(1).max(60),
  weekdays: weekdaysSchema,
  exercises: z.array(z.union([strengthExerciseSchema, cardioExerciseSchema])).min(1).max(30),
});

/** Começar treino: a ficha e o dia (sem dia, hoje em UTC; o frontend manda o dia local). */
export const startWorkoutBodySchema = z.object({
  planId: z.uuid(),
  date: dateSchema.optional(),
});

/** Mudar uma série: só os campos enviados mudam. */
export const workoutSetBodySchema = z
  .object({
    reps: z.number().int().min(0).max(1000).nullable(),
    weight: weightSchema.nullable(),
    durationSeconds: secondsSchema.nullable(),
    distanceMeters: metersSchema.nullable(),
    done: z.boolean(),
  })
  .partial();

export const finishWorkoutBodySchema = z.object({
  notes: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((value) => value || null),
});

/** Lista de treinos: um mês ("2026-12") ou um dia; sem nada, o mês atual. */
export const fetchWorkoutsQuerySchema = z.object({
  month: monthSchema.optional(),
  date: dateSchema.optional(),
});

export const workoutSetParamsSchema = z.object({ id: z.uuid(), setId: z.uuid() });
export const workoutExerciseParamsSchema = z.object({ id: z.uuid(), exerciseId: z.uuid() });
