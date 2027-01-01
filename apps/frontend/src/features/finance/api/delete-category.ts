import { api } from '@/lib/api-client'

/** Apaga uma categoria (DELETE /categories/:id). 409: ela tem lançamentos. */
export async function deleteCategory(id: string) {
  await api.delete(`/categories/${id}`)
}
