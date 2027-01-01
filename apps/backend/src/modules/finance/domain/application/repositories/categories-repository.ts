import { Category } from '@/modules/finance/domain/enterprise/entities/category';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export abstract class CategoriesRepository {
  abstract findById(id: string): Promise<Category | null>;
  /** Categoria do usuário com esse tipo e nome (sem diferenciar maiúsculas). */
  abstract findByName(userId: string, type: TransactionType, name: string): Promise<Category | null>;
  /** Todas as categorias do usuário, por tipo e nome. */
  abstract findManyByUserId(userId: string): Promise<Category[]>;
  abstract createMany(categories: Category[]): Promise<void>;
  abstract save(category: Category): Promise<void>;
  abstract delete(category: Category): Promise<void>;
}
