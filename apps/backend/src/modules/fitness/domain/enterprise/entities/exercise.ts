import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { kindOf, MuscleGroup } from '@/modules/fitness/domain/enterprise/entities/muscle-group';

export interface ExerciseProps {
  userId: UniqueEntityID;
  /** Único por usuário (sem diferenciar maiúsculas). */
  name: string;
  muscleGroup: MuscleGroup;
  /** Link do YouTube, já normalizado (https://www.youtube.com/watch?v=ID); null = sem vídeo. */
  videoUrl: string | null;
  createdAt: Date;
  updatedAt: Date | null;
}

/** Exercício da lista do usuário, escolhido ao montar as fichas. */
export class Exercise extends Entity<ExerciseProps> {
  get userId() {
    return this.props.userId;
  }

  get name() {
    return this.props.name;
  }

  get muscleGroup() {
    return this.props.muscleGroup;
  }

  /** Cardio (tempo e distância) ou com carga, conforme o grupo. */
  get kind() {
    return kindOf(this.props.muscleGroup);
  }

  get videoUrl() {
    return this.props.videoUrl;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }

  isOwnedBy(userId: string) {
    return this.props.userId.toString() === userId;
  }

  update(data: Pick<ExerciseProps, 'name' | 'muscleGroup' | 'videoUrl'>) {
    Object.assign(this.props, data);
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<ExerciseProps, 'createdAt' | 'updatedAt' | 'videoUrl'>, id?: UniqueEntityID) {
    return new Exercise(
      { ...props, videoUrl: props.videoUrl ?? null, createdAt: props.createdAt ?? new Date(), updatedAt: props.updatedAt ?? null },
      id,
    );
  }
}
