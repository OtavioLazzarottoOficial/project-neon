import { Workout, WorkoutSet } from '@/modules/fitness/domain/enterprise/entities/workout';

/** Exercício pelo item da lista (se houver) e pelo nome. */
export interface ExerciseRef {
  exerciseId: string | null;
  name: string;
}

/** Série feita de um exercício com carga, para a evolução. */
export interface StrengthSetRecord {
  exerciseId: string | null;
  name: string;
  date: Date;
  reps: number | null;
  weight: number;
}

export abstract class WorkoutsRepository {
  abstract findById(id: string): Promise<Workout | null>;
  /** Treino em andamento do usuário (não terminado), o mais recente. */
  abstract findInProgress(userId: string): Promise<Workout | null>;
  /** Treinos com dia entre `from` e `to` (inclusive), do mais novo para o mais antigo. */
  abstract findManyByUserIdBetween(userId: string, from: Date, to: Date): Promise<Workout[]>;
  /**
   * Cargas da última vez que cada exercício foi feito, série a série (na ordem; null = série não feita ou sem
   * carga), para sugerir no próximo treino. Pelo exercício da lista ou, nos treinos antigos sem ele, pelo nome
   * (sem diferenciar maiúsculas). Chave: `exerciseKey`. Exercício nunca feito com carga fica fora.
   */
  abstract findLastWeights(userId: string, exercises: ExerciseRef[]): Promise<Map<string, (number | null)[]>>;
  /** Séries feitas com carga de todos os treinos do usuário, do mais antigo para o mais novo. */
  abstract findStrengthSets(userId: string): Promise<StrengthSetRecord[]>;
  /** Cria o treino com os exercícios e as séries. */
  abstract create(workout: Workout): Promise<void>;
  /** Salva só os dados do treino (terminar, observações), sem mexer nas séries. */
  abstract save(workout: Workout): Promise<void>;
  /**
   * As séries são gravadas uma a uma, para que marcar duas séries ao mesmo tempo
   * não faça uma requisição desfazer a outra.
   */
  abstract saveSet(set: WorkoutSet): Promise<void>;
  abstract createSet(exerciseId: string, set: WorkoutSet, position: number): Promise<void>;
  abstract deleteSet(setId: string): Promise<void>;
  abstract delete(workout: Workout): Promise<void>;
}
