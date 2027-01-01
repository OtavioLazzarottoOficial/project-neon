import { addMonths, monthRange, splitAmount } from '@/modules/finance/domain/application/utils/calendar';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('calendar', () => {
  it('monthRange returns the first day of the month and of the next one', () => {
    expect(monthRange('2026-12')).toEqual({ from: day('2026-12-01'), to: day('2027-01-01') });
  });

  it('addMonths keeps the day, or uses the last day of shorter months', () => {
    expect(addMonths(day('2026-01-15'), 1)).toEqual(day('2026-02-15'));
    expect(addMonths(day('2026-01-31'), 1)).toEqual(day('2026-02-28'));
    expect(addMonths(day('2028-01-31'), 1)).toEqual(day('2028-02-29'));
    expect(addMonths(day('2026-11-30'), 3)).toEqual(day('2027-02-28'));
  });

  it('splitAmount puts the remainder in the first part', () => {
    expect(splitAmount(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitAmount(500, 1)).toEqual([500]);
  });
});
