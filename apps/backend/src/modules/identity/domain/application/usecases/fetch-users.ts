import { injectable } from 'tsyringe';
import { Either, right } from '@/core/either';
import { USERS_PER_PAGE, UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { Roles, User } from '@/modules/identity/domain/enterprise/entities/user';

interface FetchUsersUseCaseRequest {
  page: number;
  search?: string;
  role?: Roles;
  active?: boolean;
}

type FetchUsersUseCaseResponse = Either<
  null,
  {
    users: User[];
    page: number;
    perPage: number;
    /** Quantos usuários passam nos filtros, somando todas as páginas. */
    total: number;
    /** Pelo menos 1, mesmo sem nenhum usuário. */
    totalPages: number;
  }
>;

@injectable()
export class FetchUsersUseCase {
  constructor(private usersRepository: UsersRepository) {}

  async execute({ page, search, role, active }: FetchUsersUseCaseRequest): Promise<FetchUsersUseCaseResponse> {
    const { users, total } = await this.usersRepository.findMany({ page, search, role, active });

    return right({
      users,
      page,
      perPage: USERS_PER_PAGE,
      total,
      totalPages: Math.max(1, Math.ceil(total / USERS_PER_PAGE)),
    });
  }
}
