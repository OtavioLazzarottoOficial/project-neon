import { Food } from '@/modules/nutrition/domain/enterprise/entities/food';

export abstract class FoodsRepository {
  abstract findById(id: string): Promise<Food | null>;
  /** Pelo nome, sem diferenciar maiúsculas. */
  abstract findByName(userId: string, name: string): Promise<Food | null>;
  /** Lista do usuário, por nome. */
  abstract findManyByUserId(userId: string): Promise<Food[]>;
  abstract create(food: Food): Promise<void>;
  /** Cria vários de uma vez, ignorando nomes que o usuário já tem (dois primeiros acessos ao mesmo tempo). */
  abstract createMany(foods: Food[]): Promise<void>;
  abstract save(food: Food): Promise<void>;
  /** Apaga da lista; os registros das refeições mantêm nome e valores. */
  abstract delete(food: Food): Promise<void>;
}
