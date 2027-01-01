import { makeTask } from '@test/tasks/factories/make-task';
import { InMemoryTasksRepository } from '@test/tasks/inMemory/repositories/in-memory-tasks-repository';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { CreateTaskUseCase } from '@/modules/tasks/domain/application/usecases/create-task';
import { DeleteTaskUseCase } from '@/modules/tasks/domain/application/usecases/delete-task';
import { EditTaskUseCase } from '@/modules/tasks/domain/application/usecases/edit-task';
import { TaskNotOnDateError } from '@/modules/tasks/domain/application/usecases/errors/task-not-on-date-error';
import { FetchDayTasksUseCase } from '@/modules/tasks/domain/application/usecases/fetch-day-tasks';
import { SetTaskDoneUseCase } from '@/modules/tasks/domain/application/usecases/set-task-done';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const userId = new UniqueEntityID('user-1');
let tasksRepository: InMemoryTasksRepository;

describe('Tasks use cases', () => {
  beforeEach(() => {
    tasksRepository = new InMemoryTasksRepository();
  });

  it('should create a task for the logged user', async () => {
    const result = await new CreateTaskUseCase(tasksRepository).execute({
      userId: 'user-1',
      title: 'Pagar a luz',
      notes: null,
      date: day('2026-12-29'),
      time: '09:00',
      important: true,
      weekdays: [],
    });

    expect(result.value.task.isOwnedBy('user-1')).toBe(true);
    expect(tasksRepository.items).toHaveLength(1);
  });

  it('should list the day: important first, then by time, without time last', async () => {
    const late = makeTask({ userId, title: 'Ler', time: '21:00' });
    const noTime = makeTask({ userId, title: 'Mercado' });
    const early = makeTask({ userId, title: 'Academia', time: '07:00', weekdays: [2] }); // terça
    const important = makeTask({ userId, title: 'Remédio', time: '22:00', important: true });
    const otherDay = makeTask({ userId, date: day('2026-12-30') });
    const foreign = makeTask();
    tasksRepository.items.push(late, noTime, early, important, otherDay, foreign);

    const result = await new FetchDayTasksUseCase(tasksRepository).execute({ userId: 'user-1', day: day('2026-12-29') });

    expect(result.value.tasks.map(({ task }) => task.title)).toEqual(['Remédio', 'Academia', 'Ler', 'Mercado']);
  });

  it('should return overdue one-off tasks not done, but not repeating ones', async () => {
    const overdue = makeTask({ userId, date: day('2026-12-27') });
    const doneBefore = makeTask({ userId, date: day('2026-12-27'), completedAt: new Date() });
    const repeating = makeTask({ userId, date: day('2026-12-20'), weekdays: [0, 1, 2, 3, 4, 5, 6] });
    tasksRepository.items.push(overdue, doneBefore, repeating);

    const result = await new FetchDayTasksUseCase(tasksRepository).execute({ userId: 'user-1', day: day('2026-12-29') });

    expect(result.value.overdue).toEqual([overdue]);
  });

  it('should mark a repeating task done only on that day', async () => {
    const gym = makeTask({ userId, date: day('2026-12-28'), weekdays: [1, 2] }); // segunda e terça
    tasksRepository.items.push(gym);
    const setDone = new SetTaskDoneUseCase(tasksRepository);
    const fetch = new FetchDayTasksUseCase(tasksRepository);

    await setDone.execute({ userId: 'user-1', taskId: gym.id.toString(), done: true, date: day('2026-12-29') });

    expect((await fetch.execute({ userId: 'user-1', day: day('2026-12-29') })).value.tasks[0].done).toBe(true);
    expect((await fetch.execute({ userId: 'user-1', day: day('2026-12-28') })).value.tasks[0].done).toBe(false);

    await setDone.execute({ userId: 'user-1', taskId: gym.id.toString(), done: false, date: day('2026-12-29') });
    expect((await fetch.execute({ userId: 'user-1', day: day('2026-12-29') })).value.tasks[0].done).toBe(false);
  });

  it('should refuse marking a repeating task on a day it does not occur or without a day', async () => {
    const gym = makeTask({ userId, date: day('2026-12-28'), weekdays: [1] });
    tasksRepository.items.push(gym);
    const setDone = new SetTaskDoneUseCase(tasksRepository);

    const wrongDay = await setDone.execute({ userId: 'user-1', taskId: gym.id.toString(), done: true, date: day('2026-12-29') });
    const noDay = await setDone.execute({ userId: 'user-1', taskId: gym.id.toString(), done: true });

    expect(wrongDay.value).toBeInstanceOf(TaskNotOnDateError);
    expect(noDay.value).toBeInstanceOf(TaskNotOnDateError);
  });

  it('should mark a one-off task done for good', async () => {
    const task = makeTask({ userId, date: day('2026-12-27') });
    tasksRepository.items.push(task);

    await new SetTaskDoneUseCase(tasksRepository).execute({ userId: 'user-1', taskId: task.id.toString(), done: true });

    expect(task.completedAt).toBeInstanceOf(Date);
    const result = await new FetchDayTasksUseCase(tasksRepository).execute({ userId: 'user-1', day: day('2026-12-29') });
    expect(result.value.overdue).toEqual([]);
  });

  it('should not edit, delete or mark tasks of another user', async () => {
    const foreign = makeTask();
    tasksRepository.items.push(foreign);
    const id = foreign.id.toString();
    const data = { title: 'X', notes: null, date: day('2026-12-29'), time: null, important: false, weekdays: [] };

    expect((await new EditTaskUseCase(tasksRepository).execute({ userId: 'user-1', taskId: id, ...data })).value).toBeInstanceOf(
      ResourceNotFoundError,
    );
    expect((await new DeleteTaskUseCase(tasksRepository).execute({ userId: 'user-1', taskId: id })).value).toBeInstanceOf(
      ResourceNotFoundError,
    );
    expect(
      (await new SetTaskDoneUseCase(tasksRepository).execute({ userId: 'user-1', taskId: id, done: true })).value,
    ).toBeInstanceOf(ResourceNotFoundError);
    expect(tasksRepository.items).toEqual([foreign]);
  });

  it('should delete a repeating task with its history', async () => {
    const task = makeTask({ userId, weekdays: [2] });
    tasksRepository.items.push(task);
    await tasksRepository.setDoneOn(task.id.toString(), day('2026-12-29'), true);

    await new DeleteTaskUseCase(tasksRepository).execute({ userId: 'user-1', taskId: task.id.toString() });

    expect(tasksRepository.items).toEqual([]);
    expect(tasksRepository.completions.size).toBe(0);
  });
});
