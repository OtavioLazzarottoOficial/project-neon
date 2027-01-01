import { z } from 'zod'

/** Tipos das respostas do backend usados só nas tarefas. */

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().nullable(),
  /** Dia da tarefa ("2026-12-29"); se repete, o primeiro dia. */
  date: z.string(),
  /** "07:30" ou null. */
  time: z.string().nullable(),
  important: z.boolean(),
  /** Dias da semana em que repete (0 = domingo ... 6 = sábado); vazio = não repete. */
  weekdays: z.array(z.number()),
  repeats: z.boolean(),
  /** Feita no dia mostrado (a que não repete: feita de vez). */
  done: z.boolean(),
})

export type Task = z.infer<typeof taskSchema>

export const dayTasksSchema = z.object({
  date: z.string(),
  tasks: z.array(taskSchema),
  /** Não repetem, de antes do dia, ainda não feitas. */
  overdue: z.array(taskSchema),
})

export type DayTasks = z.infer<typeof dayTasksSchema>

/** Corpo de criar e editar. */
export interface TaskData {
  title: string
  notes: string | null
  date: string
  time: string | null
  important: boolean
  weekdays: number[]
}
