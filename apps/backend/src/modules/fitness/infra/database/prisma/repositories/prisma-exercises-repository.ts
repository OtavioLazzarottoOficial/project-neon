import { injectable } from 'tsyringe';
import { PrismaService } from '@/infra/database/prisma/prisma.service';
import { ExercisesRepository } from '@/modules/fitness/domain/application/repositories/exercises-repository';
import { Exercise } from '@/modules/fitness/domain/enterprise/entities/exercise';
import { PrismaExerciseMapper } from '@/modules/fitness/infra/database/prisma/mappers/prisma-exercise-mapper';

@injectable()
export class PrismaExercisesRepository implements ExercisesRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Exercise | null> {
    const exercise = await this.prisma.exercise.findUnique({ where: { id } });
    return exercise ? PrismaExerciseMapper.toDomain(exercise) : null;
  }

  async findByName(userId: string, name: string): Promise<Exercise | null> {
    const exercise = await this.prisma.exercise.findFirst({ where: { userId, name: { equals: name, mode: 'insensitive' } } });
    return exercise ? PrismaExerciseMapper.toDomain(exercise) : null;
  }

  async findManyByUserId(userId: string): Promise<Exercise[]> {
    const exercises = await this.prisma.exercise.findMany({ where: { userId }, orderBy: { name: 'asc' } });
    return exercises.map(PrismaExerciseMapper.toDomain);
  }

  async findManyByIds(userId: string, ids: string[]): Promise<Exercise[]> {
    const exercises = await this.prisma.exercise.findMany({ where: { userId, id: { in: ids } } });
    return exercises.map(PrismaExerciseMapper.toDomain);
  }

  async create(exercise: Exercise): Promise<void> {
    await this.prisma.exercise.create({ data: PrismaExerciseMapper.toPrisma(exercise) });
  }

  async createMany(exercises: Exercise[]): Promise<void> {
    await this.prisma.exercise.createMany({ data: exercises.map(PrismaExerciseMapper.toPrisma), skipDuplicates: true });
  }

  async save(exercise: Exercise): Promise<void> {
    const id = exercise.id.toString();
    await this.prisma.$transaction([
      this.prisma.exercise.update({ where: { id }, data: PrismaExerciseMapper.toPrisma(exercise) }),
      // As fichas guardam o nome também, para ele ficar se o exercício sair da lista
      this.prisma.planExercise.updateMany({ where: { exerciseId: id }, data: { name: exercise.name } }),
    ]);
  }

  async delete(exercise: Exercise): Promise<void> {
    await this.prisma.exercise.delete({ where: { id: exercise.id.toString() } });
  }
}
