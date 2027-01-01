import { z } from 'zod'
import { type DayTasks, dayTasksSchema } from '@/features/tasks/types'
import { api } from '@/lib/api-client'

/** Tarefas do dia e as atrasadas (GET /tasks?date=). Importantes primeiro, depois por horário. */
export async function getDayTasks(date: string): Promise<DayTasks> {
  const response = await api.get('/tasks', { params: { date } })
  return dayTasksSchema.parse(response.data)
}

/** Busca da URL da tela de tarefas: `?date=2026-12-29` (sem ela, hoje). */
export const tasksSearchSchema = z.object({
  date: z.iso.date().optional().catch(undefined),
})
