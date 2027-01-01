import { makeRecurrence } from '@test/finance/factories/make-recurrence';
import { generateDueTransactions, nextOccurrence } from '@/modules/finance/domain/application/utils/recurrence-schedule';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Recurrence schedule', () => {
  it('should keep the day of the month, using the last day in shorter months', () => {
    expect(nextOccurrence(day('2027-01-31'), 31)).toEqual(day('2027-02-28'));
    expect(nextOccurrence(day('2027-02-28'), 31)).toEqual(day('2027-03-31'));
    expect(nextOccurrence(day('2026-12-10'), 10)).toEqual(day('2027-01-10'));
  });

  it('should create one transaction per month until today and move the next date', () => {
    const recurrence = makeRecurrence({ day: 31, amount: 5000, nextDate: day('2026-10-31') });

    const transactions = generateDueTransactions(recurrence, day('2026-12-30'));

    expect(transactions.map((item) => item.date)).toEqual([day('2026-10-31'), day('2026-11-30')]);
    expect(transactions.every((item) => item.recurrenceId?.equals(recurrence.id) && item.amount === 5000)).toBe(true);
    expect(recurrence.nextDate).toEqual(day('2026-12-31'));
  });

  it('should create nothing before the day arrives', () => {
    const recurrence = makeRecurrence({ nextDate: day('2027-01-10') });

    expect(generateDueTransactions(recurrence, day('2027-01-09'))).toEqual([]);
    expect(recurrence.nextDate).toEqual(day('2027-01-10'));
    expect(generateDueTransactions(recurrence, day('2027-01-10'))).toHaveLength(1);
  });
});
