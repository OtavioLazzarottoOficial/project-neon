import type { DependencyContainer } from 'tsyringe';
import { token } from '@/infra/container/token';
import { ExercisesRepository } from '@/modules/fitness/domain/application/repositories/exercises-repository';
import { WorkoutPlansRepository } from '@/modules/fitness/domain/application/repositories/workout-plans-repository';
import { WorkoutsRepository } from '@/modules/fitness/domain/application/repositories/workouts-repository';
import { PrismaExercisesRepository } from '@/modules/fitness/infra/database/prisma/repositories/prisma-exercises-repository';
import { PrismaWorkoutPlansRepository } from '@/modules/fitness/infra/database/prisma/repositories/prisma-workout-plans-repository';
import { PrismaWorkoutsRepository } from '@/modules/fitness/infra/database/prisma/repositories/prisma-workouts-repository';

export function registerFitnessModule(container: DependencyContainer) {
  container.registerSingleton(token(ExercisesRepository), PrismaExercisesRepository);
  container.registerSingleton(token(WorkoutPlansRepository), PrismaWorkoutPlansRepository);
  container.registerSingleton(token(WorkoutsRepository), PrismaWorkoutsRepository);
}
