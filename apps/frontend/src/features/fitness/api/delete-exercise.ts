import { api } from '@/lib/api-client'

/** Tira o exercício da lista (DELETE /exercises/:id). As fichas e os treinos ficam com o nome. */
export async function deleteExercise(id: string) {
  await api.delete(`/exercises/${id}`)
}
