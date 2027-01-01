import type { TaskData } from '@/features/tasks/types'
import { api } from '@/lib/api-client'

/** Muda uma tarefa (PUT /tasks/:id). Se repete, vale para todos os dias. */
export async function updateTask(id: string, data: TaskData) {
  await api.put(`/tasks/${id}`, data)
}
