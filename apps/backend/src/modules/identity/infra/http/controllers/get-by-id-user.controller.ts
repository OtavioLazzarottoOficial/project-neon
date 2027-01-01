import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { GetUserByIdUseCase } from '@/modules/identity/domain/application/usecases/get-by-id-user';
import { UserPresenter } from '@/modules/identity/infra/http/presenters/user-presenter';

const getUserByIdParamsSchema = z.object({
  id: z.uuid(),
});

@injectable()
export class GetByIdUserController {
  constructor(private getUserById: GetUserByIdUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = getUserByIdParamsSchema.safeParse(req.params);

    if (!params.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(params.error).fieldErrors });
      return;
    }

    const result = await this.getUserById.execute({ id: params.data.id });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(200).json({ user: UserPresenter.toHTTP(result.value.user) });
  }
}
