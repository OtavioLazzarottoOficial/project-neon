import { makeTask } from '@test/tasks/factories/make-task';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('Task', () => {
  it('should occur only on its own day when it does not repeat', () => {
    const task = makeTask({ date: day('2026-12-29') });

    expect(task.occursOn(day('2026-12-29'))).toBe(true);
    expect(task.occursOn(day('2026-12-30'))).toBe(false);
  });

  it('should occur on the chosen weekdays from the start day on', () => {
    // 29/12/2026 é terça (2); repete segunda (1) e quinta (4)
    const task = makeTask({ date: day('2026-12-29'), weekdays: [1, 4] });

    expect(task.occursOn(day('2026-12-29'))).toBe(false);
    expect(task.occursOn(day('2026-12-31'))).toBe(true);
    expect(task.occursOn(day('2027-01-04'))).toBe(true);
    expect(task.occursOn(day('2026-12-28'))).toBe(false); // segunda, mas antes do início
  });

  it('should clear the completion when it starts repeating', () => {
    const task = makeTask();
    task.setCompleted(true);
    expect(task.completedAt).toBeInstanceOf(Date);

    task.update({ title: 'Academia', notes: null, date: task.date, time: '07:00', important: false, weekdays: [1, 3, 5] });

    expect(task.repeats).toBe(true);
    expect(task.completedAt).toBeNull();
  });
});
