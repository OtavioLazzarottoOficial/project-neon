/** Vídeos do YouTube: o backend guarda o link como https://www.youtube.com/watch?v=ID. */

const ID = /^[A-Za-z0-9_-]{11}$/

/** ID do vídeo a partir do link guardado; null se não for um link do YouTube. */
export function youtubeId(url: string) {
  try {
    const id = new URL(url).searchParams.get('v')
    return id && ID.test(id) ? id : null
  } catch {
    return null
  }
}

/** Player sem cookies de rastreamento até dar play. */
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`

/** Busca no YouTube pela execução do exercício, para quando ele ainda não tem vídeo. */
export const youtubeSearchUrl = (exerciseName: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`${exerciseName} execução correta`)}`

/** Mesma regra do backend, para avisar no formulário antes de salvar. */
export function isYoutubeUrl(input: string) {
  return /^(?:https?:\/\/)?(?:(?:www\.|m\.|music\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|(?:www\.)?youtube-nocookie\.com\/embed\/|youtu\.be\/)[A-Za-z0-9_-]{11}(?:[?&#/].*)?$/.test(
    input.trim(),
  )
}
