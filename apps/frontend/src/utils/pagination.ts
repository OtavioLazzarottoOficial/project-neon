/**
 * Números de página a mostrar: sempre a primeira, a última e as vizinhas
 * da atual; os buracos viram "…". Ex.: 1 … 4 5 6 … 12
 */
export function getPageItems(page: number, totalPages: number): (number | 'ellipsis')[] {
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  const visible = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)

  const items: (number | 'ellipsis')[] = []
  for (const [index, p] of visible.entries()) {
    const previous = visible[index - 1]
    if (previous !== undefined && p - previous === 2) items.push(previous + 1)
    else if (previous !== undefined && p - previous > 2) items.push('ellipsis')
    items.push(p)
  }
  return items
}
