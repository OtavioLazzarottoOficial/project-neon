import type { AccountType, TransactionType } from '@/features/finance/types'

export const transactionTypeLabels: Record<TransactionType, { singular: string; plural: string }> = {
  EXPENSE: { singular: 'Despesa', plural: 'Despesas' },
  INCOME: { singular: 'Receita', plural: 'Receitas' },
}

export const accountTypeLabels: Record<AccountType, string> = {
  CHECKING: 'Conta corrente',
  SAVINGS: 'Poupança',
  CASH: 'Dinheiro',
  CREDIT_CARD: 'Cartão de crédito',
  INVESTMENT: 'Investimento',
}
