import { z } from 'zod';
import { dateSchema, weekdaysSchema } from '@/infra/http/validation/common-schemas';

/** Corpo de criar e editar tarefa. */
export const taskBodySchema = z.object({
  title: z.string().trim().min(1).max(120),
  /** Texto vazio vira null. */
  notes: z
    .string()
    .trim()
    .max(1000)
    .nullish()
    .transform((value) => value || null),
  /** Dia da tarefa; se repete, o primeiro dia. */
  date: dateSchema,
  /** "07:30" (24h); null = sem horário. */
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:MM')
    .nullish()
    .transform((value) => value ?? null),
  important: z.boolean().default(false),
  /** Dias em que repete; vazio ou ausente = não repete. */
  weekdays: weekdaysSchema,
});
