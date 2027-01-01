import { Exercise } from '@/modules/fitness/domain/enterprise/entities/exercise';

export abstract class ExercisesRepository {
  abstract findById(id: string): Promise<Exercise | null>;
  /** Pelo nome, sem diferenciar maiúsculas. */
  abstract findByName(userId: string, name: string): Promise<Exercise | null>;
  /** Lista do usuário, por nome. */
  abstract findManyByUserId(userId: string): Promise<Exercise[]>;
  /** Os do usuário entre os ids dados (os de outro usuário ficam de fora). */
  abstract findManyByIds(userId: string, ids: string[]): Promise<Exercise[]>;
  abstract create(exercise: Exercise): Promise<void>;
  /** Cria vários de uma vez, ignorando nomes que o usuário já tem (dois primeiros acessos ao mesmo tempo). */
  abstract createMany(exercises: Exercise[]): Promise<void>;
  /** Salva e leva o nome novo às fichas que usam o exercício (os treinos feitos ficam com o nome da época). */
  abstract save(exercise: Exercise): Promise<void>;
  /** Apaga da lista; as fichas e os treinos mantêm o nome. */
  abstract delete(exercise: Exercise): Promise<void>;
}
