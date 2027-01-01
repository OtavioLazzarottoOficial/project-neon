import { ExerciseRef, StrengthSetRecord, WorkoutsRepository } from '@/modules/fitness/domain/application/repositories/workouts-repository';
import { exerciseKey } from '@/modules/fitness/domain/application/usecases/workouts';
import { Workout } from '@/modules/fitness/domain/enterprise/entities/workout';

export class InMemoryWorkoutsRepository implements WorkoutsRepository {
  public items: Workout[] = [];

  private byNewest(a: Workout, b: Workout) {
    return b.date.getTime() - a.date.getTime() || b.startedAt.getTime() - a.startedAt.getTime();
  }

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findInProgress(userId: string) {
    return this.items.filter((item) => item.isOwnedBy(userId) && item.inProgress).sort((a, b) => this.byNewest(a, b))[0] ?? null;
  }

  async findManyByUserIdBetween(userId: string, from: Date, to: Date) {
    return this.items
      .filter((item) => item.isOwnedBy(userId) && item.date >= from && item.date <= to)
      .sort((a, b) => this.byNewest(a, b));
  }

  async findLastWeights(userId: string, exercises: ExerciseRef[]) {
    const wanted = new Set(exercises.map(exerciseKey));
    const weights = new Map<string, (number | null)[]>();
    for (const workout of this.items.filter((item) => item.isOwnedBy(userId)).sort((a, b) => this.byNewest(a, b))) {
      for (const exercise of workout.exercises) {
        const key = exerciseKey(exercise);
        if (exercise.kind !== 'STRENGTH' || !wanted.has(key) || weights.has(key)) continue;
        if (exercise.sets.some((set) => set.done && set.weight !== null)) {
          weights.set(key, exercise.sets.map((set) => (set.done ? set.weight : null)));
        }
      }
    }
    return weights;
  }

  async findStrengthSets(userId: string) {
    const records: StrengthSetRecord[] = [];
    for (const workout of this.items.filter((item) => item.isOwnedBy(userId)).sort((a, b) => this.byNewest(b, a))) {
      for (const exercise of workout.exercises.filter((item) => item.kind === 'STRENGTH')) {
        for (const set of exercise.sets.filter((item) => item.done && item.weight !== null)) {
          records.push({ exerciseId: exercise.exerciseId, name: exercise.name, date: workout.date, reps: set.reps, weight: set.weight! });
        }
      }
    }
    return records;
  }

  async create(workout: Workout) {
    this.items.push(workout);
  }

  async save(workout: Workout) {
    this.items = this.items.map((item) => (item.id.equals(workout.id) ? workout : item));
  }

  // Os objetos em memória já mudaram na entidade: não há o que gravar à parte
  async saveSet() {}

  async createSet() {}

  async deleteSet() {}

  async delete(workout: Workout) {
    this.items = this.items.filter((item) => !item.id.equals(workout.id));
  }
}
