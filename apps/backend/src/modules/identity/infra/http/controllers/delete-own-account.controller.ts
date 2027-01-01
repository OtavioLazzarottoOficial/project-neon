import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteOwnAccountUseCase } from '@/modules/identity/domain/application/usecases/delete-own-account';
import { InvalidCurrentPasswordError } from '@/modules/identity/domain/application/usecases/errors/invalid-current-password-error';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';

const deleteOwnAccountBodySchema = z.object({
  password: z.string().min(1),
});

@injectable()
export class DeleteOwnAccountController {
  constructor(private deleteOwnAccount: DeleteOwnAccountUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = deleteOwnAccountBodySchema.safeParse(req.body ?? {});

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.deleteOwnAccount.execute({
      // Sempre o usuário do token: só é possível excluir a própria conta
      userId: req.user!.sub,
      password: body.data.password,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof InvalidCurrentPasswordError) {
        res.status(400).json({ message: error.message });
        return;
      }

      if (error instanceof LastAdminError) {
        res.status(409).json({ message: error.message });
        return;
      }

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
