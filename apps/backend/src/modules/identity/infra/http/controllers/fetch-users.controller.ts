import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { FetchUsersUseCase } from '@/modules/identity/domain/application/usecases/fetch-users';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { UserPresenter } from '@/modules/identity/infra/http/presenters/user-presenter';

const fetchUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  // Busca por nome ou e-mail; vazio (ou só espaços) lista todos
  search: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) => value || undefined),
  role: z.enum([Roles.ADMIN, Roles.EMPLOYEE]).optional(),
  // Na query string tudo é texto: só "true" e "false" valem
  active: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === 'true')),
});

@injectable()
export class FetchUsersController {
  constructor(private fetchUsers: FetchUsersUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const query = fetchUsersQuerySchema.safeParse(req.query);

    if (!query.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(query.error).fieldErrors });
      return;
    }

    const result = await this.fetchUsers.execute(query.data);

    if (result.isLeft()) {
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    const { users, page, perPage, total, totalPages } = result.value;

    res.status(200).json({
      users: users.map(UserPresenter.toHTTP),
      meta: { page, perPage, total, totalPages },
    });
  }
}
