import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { ExerciseKind } from '@/modules/fitness/domain/enterprise/entities/exercise-kind';

/** Uma série: repetições e carga (gramas) ou, no cardio, tempo e distância. */
export interface WorkoutSet {
  id: string;
  reps: number | null;
  weight: number | null;
  durationSeconds: number | null;
  distanceMeters: number | null;
  done: boolean;
}

export type WorkoutSetValues = Pick<WorkoutSet, 'reps' | 'weight' | 'durationSeconds' | 'distanceMeters' | 'done'>;

export interface WorkoutExercise {
  id: string;
  /** Exercício da lista do usuário (null se foi apagado da lista; o nome fica). */
  exerciseId: string | null;
  name: string;
  kind: ExerciseKind;
  restSeconds: number | null;
  sets: WorkoutSet[];
}

export interface WorkoutProps {
  userId: UniqueEntityID;
  /** Ficha de origem (null se ela foi apagada). */
  planId: UniqueEntityID | null;
  /** Nome da ficha no dia do treino. */
  name: string;
  /** Dia do treino (meia-noite UTC). */
  date: Date;
  startedAt: Date;
  /** null = em andamento. */
  finishedAt: Date | null;
  notes: string | null;
  exercises: WorkoutExercise[];
  createdAt: Date;
  updatedAt: Date | null;
}

/** Treino feito (ou em andamento): cópia da ficha, com o que foi feito em cada série. */
export class Workout extends Entity<WorkoutProps> {
  get userId() {
    return this.props.userId;
  }

  get planId() {
    return this.props.planId;
  }

  get name() {
    return this.props.name;
  }

  get date() {
    return this.props.date;
  }

  get startedAt() {
    return this.props.startedAt;
  }

  get finishedAt() {
    return this.props.finishedAt;
  }

  get notes() {
    return this.props.notes;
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

  get inProgress() {
    return this.props.finishedAt === null;
  }

  isOwnedBy(userId: string) {
    return this.props.userId.toString() === userId;
  }

  findSet(setId: string) {
    for (const exercise of this.props.exercises) {
      const set = exercise.sets.find((item) => item.id === setId);
      if (set) return { exercise, set };
    }
    return null;
  }

  findExercise(exerciseId: string) {
    return this.props.exercises.find((exercise) => exercise.id === exerciseId) ?? null;
  }

  /** Muda os valores de uma série. Devolve a série, ou null se ela não é deste treino. */
  updateSet(setId: string, values: Partial<WorkoutSetValues>) {
    const found = this.findSet(setId);
    if (!found) return null;
    Object.assign(found.set, values);
    this.touch();
    return found.set;
  }

  /** Nova série no fim do exercício, com os valores da última (ainda não feita). */
  addSet(exerciseId: string): { set: WorkoutSet; exerciseId: string; position: number } | null {
    const exercise = this.findExercise(exerciseId);
    if (!exercise) return null;
    const last = exercise.sets.at(-1);
    const set: WorkoutSet = {
      id: new UniqueEntityID().toString(),
      reps: last?.reps ?? null,
      weight: last?.weight ?? null,
      durationSeconds: last?.durationSeconds ?? null,
      distanceMeters: last?.distanceMeters ?? null,
      done: false,
    };
    exercise.sets.push(set);
    this.touch();
    return { set, exerciseId: exercise.id, position: exercise.sets.length - 1 };
  }

  removeSet(setId: string) {
    const found = this.findSet(setId);
    if (!found) return false;
    found.exercise.sets = found.exercise.sets.filter((set) => set.id !== setId);
    this.touch();
    return true;
  }

  /** Termina o treino (se já terminou, só troca as observações). */
  finish(notes: string | null, now = new Date()) {
    this.props.finishedAt ??= now;
    this.props.notes = notes;
    this.touch();
  }

  private touch() {
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<WorkoutProps, 'createdAt' | 'updatedAt' | 'finishedAt' | 'notes'>, id?: UniqueEntityID) {
    return new Workout(
      {
        ...props,
        finishedAt: props.finishedAt ?? null,
        notes: props.notes ?? null,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
