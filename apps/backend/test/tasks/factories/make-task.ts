import { faker } from '@faker-js/faker';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Task, TaskProps } from '@/modules/tasks/domain/enterprise/entities/task';

export function makeTask(override: Partial<TaskProps> = {}, id?: UniqueEntityID) {
  return Task.create(
    {
      userId: new UniqueEntityID(),
      title: faker.lorem.words(3),
      notes: null,
      date: new Date('2026-12-29T00:00:00.000Z'),
      time: null,
      important: false,
      weekdays: [],
      ...override,
    },
    id,
  );
}
