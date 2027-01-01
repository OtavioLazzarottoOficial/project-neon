import { api } from '@/lib/api-client'

/** Apaga a tarefa (DELETE /tasks/:id); se repete, some de todos os dias. */
export async function deleteTask(id: string) {
  await api.delete(`/tasks/${id}`)
}
