import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Exercise } from '@/modules/fitness/domain/enterprise/entities/exercise';
import { Exercise as PrismaExercise, Prisma } from '@/generated/prisma/client';

export class PrismaExerciseMapper {
  static toDomain(raw: PrismaExercise) {
    return Exercise.create(
      {
        userId: new UniqueEntityID(raw.userId),
        name: raw.name,
        muscleGroup: raw.muscleGroup,
        videoUrl: raw.videoUrl,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      },
      new UniqueEntityID(raw.id),
    );
  }

  static toPrisma(exercise: Exercise): Prisma.ExerciseUncheckedCreateInput {
    return {
      id: exercise.id.toString(),
      userId: exercise.userId.toString(),
      name: exercise.name,
      muscleGroup: exercise.muscleGroup,
      videoUrl: exercise.videoUrl,
      createdAt: exercise.createdAt,
      updatedAt: exercise.updatedAt,
    };
  }
}
