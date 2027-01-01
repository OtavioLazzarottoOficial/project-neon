/**
 * Cores que uma categoria pode ter. São chaves de uma paleta: o frontend decide
 * o tom exato de cada uma (claro/escuro), o backend só guarda o nome.
 */
export const CATEGORY_COLORS = [
  'slate',
  'red',
  'orange',
  'amber',
  'green',
  'teal',
  'sky',
  'indigo',
  'violet',
  'pink',
] as const;

export type CategoryColor = (typeof CATEGORY_COLORS)[number];
