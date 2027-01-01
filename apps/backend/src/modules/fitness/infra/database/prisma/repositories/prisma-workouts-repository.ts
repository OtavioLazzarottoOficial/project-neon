import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { ExerciseRef, StrengthSetRecord, WorkoutsRepository } from '@/modules/fitness/domain/application/repositories/workouts-repository';
import { exerciseKey } from '@/modules/fitness/domain/application/usecases/workouts';
import { Workout, WorkoutSet } from '@/modules/fitness/domain/enterprise/entities/workout';
import { PrismaWorkoutMapper, workoutInclude } from '@/modules/fitness/infra/database/prisma/mappers/prisma-workout-mapper';

@injectable()
export class PrismaWorkoutsRepository implements WorkoutsRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Workout | null> {
    const workout = await this.prisma.workout.findUnique({ where: { id }, include: workoutInclude });
    return workout ? PrismaWorkoutMapper.toDomain(workout) : null;
  }

  async findInProgress(userId: string): Promise<Workout | null> {
    const workout = await this.prisma.workout.findFirst({
      where: { userId, finishedAt: null },
      include: workoutInclude,
      orderBy: { startedAt: 'desc' },
    });
    return workout ? PrismaWorkoutMapper.toDomain(workout) : null;
  }

  async findManyByUserIdBetween(userId: string, from: Date, to: Date): Promise<Workout[]> {
    const workouts = await this.prisma.workout.findMany({
      where: { userId, date: { gte: from, lte: to } },
      include: workoutInclude,
      orderBy: [{ date: 'desc' }, { startedAt: 'desc' }],
    });
    return workouts.map(PrismaWorkoutMapper.toDomain);
  }

  async findLastWeights(userId: string, exercises: ExerciseRef[]): Promise<Map<string, (number | null)[]>> {
    const weights = new Map<string, (number | null)[]>();
    await Promise.all(
      exercises.map(async (ref) => {
        const sameName = { name: { equals: ref.name.trim(), mode: 'insensitive' as const } };
        // O exercício (o da lista, ou o de mesmo nome sem lista) do treino mais recente em que teve série feita com carga
        const last = await this.prisma.workoutExercise.findFirst({
          where: {
            kind: 'STRENGTH',
            workout: { userId },
            OR: ref.exerciseId ? [{ exerciseId: ref.exerciseId }, { exerciseId: null, ...sameName }] : [sameName],
            sets: { some: { done: true, weight: { not: null } } },
          },
          orderBy: [{ workout: { date: 'desc' } }, { workout: { startedAt: 'desc' } }],
          select: { sets: { orderBy: { position: 'asc' }, select: { done: true, weight: true } } },
        });
        if (last) weights.set(exerciseKey(ref), last.sets.map((set) => (set.done ? set.weight : null)));
      }),
    );
    return weights;
  }

  async findStrengthSets(userId: string): Promise<StrengthSetRecord[]> {
    const sets = await this.prisma.workoutSet.findMany({
      where: { done: true, weight: { not: null }, exercise: { kind: 'STRENGTH', workout: { userId } } },
      select: {
        reps: true,
        weight: true,
        exercise: { select: { exerciseId: true, name: true, workout: { select: { date: true } } } },
      },
      orderBy: [{ exercise: { workout: { date: 'asc' } } }, { exercise: { workout: { startedAt: 'asc' } } }],
    });
    return sets.map((set) => ({
      exerciseId: set.exercise.exerciseId,
      name: set.exercise.name, date: set.exercise.workout.date, reps: set.reps, weight: set.weight! }));
  }

  async create(workout: Workout): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.workout.create({ data: PrismaWorkoutMapper.toPrisma(workout) }),
      this.prisma.workoutExercise.createMany({ data: PrismaWorkoutMapper.exercisesToPrisma(workout) }),
      this.prisma.workoutSet.createMany({ data: PrismaWorkoutMapper.setsToPrisma(workout) }),
    ]);
  }

  async save(workout: Workout): Promise<void> {
    await this.prisma.workout.update({ where: { id: workout.id.toString() }, data: PrismaWorkoutMapper.toPrisma(workout) });
  }

  async saveSet({ id, ...values }: WorkoutSet): Promise<void> {
    await this.prisma.workoutSet.update({ where: { id }, data: values });
  }

  async createSet(exerciseId: string, set: WorkoutSet, position: number): Promise<void> {
    await this.prisma.workoutSet.create({ data: { ...set, exerciseId, position } });
  }

  async deleteSet(setId: string): Promise<void> {
    await this.prisma.workoutSet.delete({ where: { id: setId } });
  }

  async delete(workout: Workout): Promise<void> {
    await this.prisma.workout.delete({ where: { id: workout.id.toString() } });
  }
}
