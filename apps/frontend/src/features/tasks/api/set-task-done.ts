import { api } from '@/lib/api-client'

/**
 * Marca ou desmarca como feita (PATCH /tasks/:id/done).
 * A que repete é marcada só no dia informado; a que não repete, de vez.
 */
export async function setTaskDone(id: string, done: boolean, date: string) {
  await api.patch(`/tasks/${id}/done`, { done, date })
}
