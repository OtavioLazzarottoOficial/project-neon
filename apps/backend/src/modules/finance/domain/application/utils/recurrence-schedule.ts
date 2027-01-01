import { dateInMonth, monthOf, shiftMonth } from '@/modules/finance/domain/application/utils/calendar';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';
import { Transaction } from '@/modules/finance/domain/enterprise/entities/transaction';

/** Data do lançamento no mês seguinte ao da data dada, no dia da recorrência. */
export function nextOccurrence(date: Date, day: number): Date {
  return dateInMonth(shiftMonth(monthOf(date), 1), day);
}

/**
 * Cria os lançamentos da recorrência que já chegaram (data até hoje) e avança a
 * próxima data. Quem chama salva os lançamentos e a recorrência.
 */
export function generateDueTransactions(recurrence: Recurrence, today: Date): Transaction[] {
  const transactions: Transaction[] = [];
  let date = recurrence.nextDate;

  while (date.getTime() <= today.getTime()) {
    transactions.push(
      Transaction.create({
        userId: recurrence.userId,
        categoryId: recurrence.categoryId,
        accountId: recurrence.accountId,
        type: recurrence.type,
        description: recurrence.description,
        amount: recurrence.amount,
        date,
        recurrenceId: recurrence.id,
      }),
    );
    date = nextOccurrence(date, recurrence.day);
  }

  if (transactions.length > 0) recurrence.nextDate = date;
  return transactions;
}
