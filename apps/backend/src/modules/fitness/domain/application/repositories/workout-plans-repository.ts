import { WorkoutPlan } from '@/modules/fitness/domain/enterprise/entities/workout-plan';

export abstract class WorkoutPlansRepository {
  abstract findById(id: string): Promise<WorkoutPlan | null>;
  abstract findByName(userId: string, name: string): Promise<WorkoutPlan | null>;
  /** Fichas do usuário, por nome. */
  abstract findManyByUserId(userId: string): Promise<WorkoutPlan[]>;
  abstract create(plan: WorkoutPlan): Promise<void>;
  /** Salva a ficha e troca a lista de exercícios. */
  abstract save(plan: WorkoutPlan): Promise<void>;
  /** Apaga a ficha; os treinos feitos com ela ficam no histórico. */
  abstract delete(plan: WorkoutPlan): Promise<void>;
}
