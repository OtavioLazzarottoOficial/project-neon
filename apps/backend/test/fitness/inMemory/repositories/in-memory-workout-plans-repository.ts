import { WorkoutPlansRepository } from '@/modules/fitness/domain/application/repositories/workout-plans-repository';
import { WorkoutPlan } from '@/modules/fitness/domain/enterprise/entities/workout-plan';

export class InMemoryWorkoutPlansRepository implements WorkoutPlansRepository {
  public items: WorkoutPlan[] = [];

  async findById(id: string) {
    return this.items.find((item) => item.id.toString() === id) ?? null;
  }

  async findByName(userId: string, name: string) {
    return this.items.find((item) => item.isOwnedBy(userId) && item.name.toLowerCase() === name.toLowerCase()) ?? null;
  }

  async findManyByUserId(userId: string) {
    return this.items.filter((item) => item.isOwnedBy(userId)).sort((a, b) => a.name.localeCompare(b.name));
  }

  async create(plan: WorkoutPlan) {
    this.items.push(plan);
  }

  async save(plan: WorkoutPlan) {
    this.items = this.items.map((item) => (item.id.equals(plan.id) ? plan : item));
  }

  async delete(plan: WorkoutPlan) {
    this.items = this.items.filter((item) => !item.id.equals(plan.id));
  }
}
