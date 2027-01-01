import { Roles, User } from '@/modules/identity/domain/enterprise/entities/user';

/** Quantos usuários vêm em cada página da listagem. */
export const USERS_PER_PAGE = 20;

export interface FindManyUsersParams {
  page: number;
  /** Trecho do nome ou do e-mail, sem diferenciar maiúsculas de minúsculas. */
  search?: string;
  /** Só usuários com este perfil. */
  role?: Roles;
  /** Só ativos (true) ou só inativos (false). */
  active?: boolean;
}

export interface FindManyUsersResult {
  /** Usuários da página pedida. */
  users: User[];
  /** Quantos usuários passam nos filtros, somando todas as páginas. */
  total: number;
}

export abstract class UsersRepository {
  abstract findByEmail(email: string): Promise<User | null>;
  abstract findById(id: string): Promise<User | null>;
  abstract findMany(params: FindManyUsersParams): Promise<FindManyUsersResult>;
  abstract countActiveAdmins(): Promise<number>;
  abstract create(user: User): Promise<void>;
  abstract save(user: User): Promise<void>;
  abstract delete(user: User): Promise<void>;
}
