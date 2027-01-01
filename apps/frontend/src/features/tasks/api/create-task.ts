import type { TaskData } from '@/features/tasks/types'
import { api } from '@/lib/api-client'

/** Cria uma tarefa (POST /tasks). */
export async function createTask(data: TaskData) {
  await api.post('/tasks', data)
}
