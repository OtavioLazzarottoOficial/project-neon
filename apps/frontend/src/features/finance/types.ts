import { z } from 'zod'

/** Tipos das respostas do backend usados só nas finanças. Valores sempre em centavos. */

export const transactionTypeSchema = z.enum(['EXPENSE', 'INCOME'])

export type TransactionType = z.infer<typeof transactionTypeSchema>

export const categoryColorSchema = z.enum([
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
])

export type CategoryColor = z.infer<typeof categoryColorSchema>

export const categorySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: transactionTypeSchema,
  color: categoryColorSchema.catch('slate'),
  /** Limite de gastos por mês em centavos (só despesas); null = sem limite. */
  monthlyBudget: z.number().nullable().catch(null),
})

export type Category = z.infer<typeof categorySchema>

export const transactionSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  accountId: z.string(),
  type: transactionTypeSchema,
  description: z.string(),
  amount: z.number(),
  /** "2026-12-29" */
  date: z.string(),
  installment: z.object({ groupId: z.string(), number: z.number(), total: z.number() }).nullable(),
  /** Recorrência que gerou o lançamento, se houver. */
  recurrenceId: z.string().nullable().catch(null),
})

export type Transaction = z.infer<typeof transactionSchema>

export const monthSummarySchema = z.object({
  income: z.number(),
  expense: z.number(),
  balance: z.number(),
})

export type MonthSummary = z.infer<typeof monthSummarySchema>

export const dashboardSchema = z.object({
  summary: monthSummarySchema,
  /** Despesas do mês por categoria, da maior para a menor. */
  expensesByCategory: z.array(z.object({ categoryId: z.string(), amount: z.number() })),
  /** Receitas e despesas dos últimos 6 meses, do mais antigo ao mês escolhido. */
  history: z.array(z.object({ month: z.string(), income: z.number(), expense: z.number() })),
  /** Limite de gastos total: o de todo mês e o só deste mês (que vale no lugar dele); null = sem. */
  spendingLimit: z
    .object({ default: z.number().nullable(), month: z.number().nullable() })
    .catch({ default: null, month: null }),
})

export type Dashboard = z.infer<typeof dashboardSchema>

/** Lançamento que se repete todo mês; quando chega o dia, vira um lançamento comum. */
export const recurrenceSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  accountId: z.string(),
  type: transactionTypeSchema,
  description: z.string(),
  /** Valor de cada mês. */
  amount: z.number(),
  /** Dia do mês (1 a 31); em mês mais curto, cai no último dia. */
  day: z.number(),
  /** Próximo lançamento: "2027-01-10". */
  nextDate: z.string(),
})

export type Recurrence = z.infer<typeof recurrenceSchema>

export const accountTypeSchema = z.enum(['CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD', 'INVESTMENT'])

export type AccountType = z.infer<typeof accountTypeSchema>

/** Conta ou carteira. Cartão de crédito fica negativo com os gastos. */
export const accountSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: accountTypeSchema.catch('CHECKING'),
  color: categoryColorSchema.catch('slate'),
  /** Saldo quando a conta começou a ser usada aqui (pode ser negativo). */
  initialBalance: z.number(),
  /** Saldo até hoje: inicial + receitas − despesas ± transferências. */
  balance: z.number(),
})

export type Account = z.infer<typeof accountSchema>

/** Dinheiro movido entre duas contas; não é despesa nem receita. */
export const transferSchema = z.object({
  id: z.string(),
  fromAccountId: z.string(),
  toAccountId: z.string(),
  amount: z.number(),
  /** "2026-12-29" */
  date: z.string(),
  description: z.string(),
})

export type Transfer = z.infer<typeof transferSchema>
