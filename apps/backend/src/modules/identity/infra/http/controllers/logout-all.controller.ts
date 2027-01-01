import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { LogoutAllUseCase } from '@/modules/identity/domain/application/usecases/logout-all';

@injectable()
export class LogoutAllController {
  constructor(private logoutAll: LogoutAllUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    // Sempre o usuário do token: encerra as sessões de quem está logado
    const result = await this.logoutAll.execute({ userId: req.user!.sub });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    // Todas as sessões foram encerradas, inclusive a desta requisição
    res.status(204).send();
  }
}
