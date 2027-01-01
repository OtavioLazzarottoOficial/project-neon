const ID = '([A-Za-z0-9_-]{11})';

const PATTERNS = [
  // youtube.com/watch?v=ID (com outros parâmetros antes ou depois), /shorts/ID, /embed/ID, /live/ID
  new RegExp(`^(?:https?://)?(?:www\\.|m\\.|music\\.)?youtube\\.com/(?:watch\\?(?:[^#]*&)?v=|shorts/|embed/|live/)${ID}(?:[?&#/].*)?$`),
  new RegExp(`^(?:https?://)?(?:www\\.)?youtube-nocookie\\.com/embed/${ID}(?:[?&#/].*)?$`),
  new RegExp(`^(?:https?://)?youtu\\.be/${ID}(?:[?&#/].*)?$`),
];

/**
 * Lê um link do YouTube em qualquer formato comum (watch, youtu.be, shorts, embed)
 * e devolve no formato único `https://www.youtube.com/watch?v=ID`. Não é do YouTube: null.
 */
export function normalizeYoutubeUrl(input: string): string | null {
  const url = input.trim();
  for (const pattern of PATTERNS) {
    const id = pattern.exec(url)?.[1];
    if (id) return `https://www.youtube.com/watch?v=${id}`;
  }
  return null;
}
