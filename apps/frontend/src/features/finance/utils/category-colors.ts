import type { CategoryColor } from '@/features/finance/types'

/**
 * Tom de cada cor de categoria. São dados do usuário (ele escolhe a cor), por isso
 * ficam fora dos tokens do tema. As classes estão escritas por inteiro para o Tailwind achá-las.
 */
export const categoryColorClasses: Record<CategoryColor, string> = {
  slate: 'bg-slate-400',
  red: 'bg-red-500',
  orange: 'bg-orange-500',
  amber: 'bg-amber-400',
  green: 'bg-green-500',
  teal: 'bg-teal-500',
  sky: 'bg-sky-500',
  indigo: 'bg-indigo-500',
  violet: 'bg-violet-500',
  pink: 'bg-pink-500',
}

export const categoryColorNames: Record<CategoryColor, string> = {
  slate: 'Cinza',
  red: 'Vermelho',
  orange: 'Laranja',
  amber: 'Amarelo',
  green: 'Verde',
  teal: 'Verde-água',
  sky: 'Azul-claro',
  indigo: 'Índigo',
  violet: 'Roxo',
  pink: 'Rosa',
}

/**
 * Degradê em tons claros de cada cor, para o cartão de saldo das contas. O texto por cima é
 * sempre escuro (`balanceCardText`), que contrasta com todos eles no tema claro e no escuro.
 */
export const balanceCardGradients: Record<CategoryColor | 'aurora', string> = {
  slate: 'from-slate-200 via-slate-300 to-zinc-300',
  red: 'from-rose-200 via-red-300 to-orange-200',
  orange: 'from-amber-200 via-orange-300 to-rose-200',
  amber: 'from-yellow-200 via-amber-300 to-orange-200',
  green: 'from-lime-200 via-green-300 to-emerald-200',
  teal: 'from-emerald-200 via-teal-300 to-cyan-200',
  sky: 'from-cyan-200 via-sky-300 to-blue-300',
  indigo: 'from-sky-300 via-indigo-300 to-violet-300',
  violet: 'from-fuchsia-200 via-violet-300 to-indigo-300',
  pink: 'from-orange-200 via-pink-300 to-fuchsia-300',
  /** Saldo de todas as contas juntas (painel). */
  aurora: 'from-lime-200 via-cyan-200 to-indigo-300',
}

/** Texto sobre o degradê: quase preto, e vermelho escuro para valor negativo. */
export const balanceCardText = { base: 'text-zinc-950', muted: 'text-zinc-950/65', negative: 'text-red-700' }
