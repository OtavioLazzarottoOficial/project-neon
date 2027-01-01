import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { GetUserByIdUseCase } from '@/modules/identity/domain/application/usecases/get-by-id-user';
import { UserPresenter } from '@/modules/identity/infra/http/presenters/user-presenter';

@injectable()
export class GetMeController {
  constructor(private getUserById: GetUserByIdUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    // Sempre o usuário do token, preenchido pelo EnsureAuthenticated
    const result = await this.getUserById.execute({ id: req.user!.sub });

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
