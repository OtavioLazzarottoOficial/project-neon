import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

/** Categorias com que cada usuário começa. Ele pode renomear, apagar e criar outras. */
export const DEFAULT_CATEGORIES: { name: string; type: TransactionType; color: CategoryColor }[] = [
  { name: 'Moradia', type: TransactionType.EXPENSE, color: 'indigo' },
  { name: 'Mercado', type: TransactionType.EXPENSE, color: 'green' },
  { name: 'Alimentação', type: TransactionType.EXPENSE, color: 'orange' },
  { name: 'Transporte', type: TransactionType.EXPENSE, color: 'sky' },
  { name: 'Saúde', type: TransactionType.EXPENSE, color: 'red' },
  { name: 'Educação', type: TransactionType.EXPENSE, color: 'violet' },
  { name: 'Lazer', type: TransactionType.EXPENSE, color: 'pink' },
  { name: 'Contas e serviços', type: TransactionType.EXPENSE, color: 'amber' },
  { name: 'Compras', type: TransactionType.EXPENSE, color: 'teal' },
  { name: 'Outros', type: TransactionType.EXPENSE, color: 'slate' },
  { name: 'Salário', type: TransactionType.INCOME, color: 'green' },
  { name: 'Freelance', type: TransactionType.INCOME, color: 'teal' },
  { name: 'Investimentos', type: TransactionType.INCOME, color: 'indigo' },
  { name: 'Outros', type: TransactionType.INCOME, color: 'slate' },
];
