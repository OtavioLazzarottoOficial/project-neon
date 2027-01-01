import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { CreateUserUseCase } from '@/modules/identity/domain/application/usecases/create-user';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { UserPresenter } from '@/modules/identity/infra/http/presenters/user-presenter';

const createUserBodySchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: z.string().min(6),
});

@injectable()
export class CreateUserController {
  constructor(private createUser: CreateUserUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = createUserBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.createUser.execute({
      ...body.data,
      // Sem autenticação ainda, toda conta criada por esta rota é EMPLOYEE.
      roles: Roles.EMPLOYEE,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof UserAlreadyExistsError) {
        res.status(409).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(201).json({ user: UserPresenter.toHTTP(result.value.user) });
  }
}
