/** Texto para comparar em buscas: sem acento e em minúsculas ("Tríceps" → "triceps"). */
export const searchKey = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR')
    .trim()
