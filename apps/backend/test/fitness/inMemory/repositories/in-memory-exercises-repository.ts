import { ExercisesRepository } from '@/modules/fitness/domain/application/repositories/exercises-repository';
import { Exercise } from '@/modules/fitness/domain/enterprise/entities/exercise';

export class InMemoryExercisesRepository implements ExercisesRepository {
  public items: Exercise[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findByName(userId: string, name: string) {
    return this.items.find((item) => item.isOwnedBy(userId) && item.name.toLowerCase() === name.toLowerCase()) ?? null;
  }

  async findManyByUserId(userId: string) {
    return this.items.filter((item) => item.isOwnedBy(userId)).sort((a, b) => a.name.localeCompare(b.name));
  }

  async findManyByIds(userId: string, ids: string[]) {
    return this.items.filter((item) => item.isOwnedBy(userId) && ids.includes(item.id.toString()));
  }

  async create(exercise: Exercise) {
    this.items.push(exercise);
  }

  async createMany(exercises: Exercise[]) {
    for (const exercise of exercises) {
      if (!(await this.findByName(exercise.userId.toString(), exercise.name))) this.items.push(exercise);
    }
  }

  async save(exercise: Exercise) {
    this.items = this.items.map((item) => (item.id.equals(exercise.id) ? exercise : item));
  }

  async delete(exercise: Exercise) {
    this.items = this.items.filter((item) => !item.id.equals(exercise.id));
  }
}
