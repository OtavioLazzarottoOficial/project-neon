import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { ExerciseKind } from '@/modules/fitness/domain/enterprise/entities/exercise-kind';

/** Série planejada: repetições e carga sugerida (em gramas; null = sem carga sugerida). */
export interface PlanSet {
  reps: number;
  weight: number | null;
}

/** Exercício da ficha: o que se pretende fazer. Cargas em gramas. */
export interface PlanExercise {
  id: string;
  /** Exercício da lista do usuário (null se foi apagado da lista; o nome fica). */
  exerciseId: string | null;
  name: string;
  kind: ExerciseKind;
  /** Com carga: as séries em ordem (cada uma com as suas repetições e carga) e o descanso entre elas. Cardio: vazio. */
  sets: PlanSet[];
  restSeconds: number | null;
  /** Cardio: tempo e distância. */
  durationSeconds: number | null;
  distanceMeters: number | null;
}

export type PlanExerciseData = Omit<PlanExercise, 'id'> & { id?: string };

export interface WorkoutPlanProps {
  userId: UniqueEntityID;
  /** "Treino A", "Pernas"... único por usuário. */
  name: string;
  /** Dias da semana (0 = domingo ... 6 = sábado), em ordem; vazio = sem dia fixo. */
  weekdays: number[];
  /** Na ordem em que são feitos. */
  exercises: PlanExercise[];
  createdAt: Date;
  updatedAt: Date | null;
}

/** Ficha de treino: os exercícios e os dias da semana em que é feita. */
export class WorkoutPlan extends Entity<WorkoutPlanProps> {
  get userId() {
    return this.props.userId;
  }

  get name() {
    return this.props.name;
  }

  get weekdays() {
    return this.props.weekdays;
  }

  get exercises() {
    return this.props.exercises;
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

  /** Troca nome, dias e a lista inteira de exercícios (os que vêm com id mantêm o id). */
  update(data: { name: string; weekdays: number[]; exercises: PlanExerciseData[] }) {
    this.props.name = data.name;
    this.props.weekdays = data.weekdays;
    this.props.exercises = WorkoutPlan.withIds(data.exercises);
    this.props.updatedAt = new Date();
  }

  private static withIds(exercises: PlanExerciseData[]): PlanExercise[] {
    return exercises.map((exercise) => ({ ...exercise, id: exercise.id ?? new UniqueEntityID().toString() }));
  }

  static create(
    props: Optional<Omit<WorkoutPlanProps, 'exercises'>, 'createdAt' | 'updatedAt'> & { exercises: PlanExerciseData[] },
    id?: UniqueEntityID,
  ) {
    return new WorkoutPlan(
      {
        ...props,
        exercises: WorkoutPlan.withIds(props.exercises),
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
