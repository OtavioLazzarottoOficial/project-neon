import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteUserUseCase } from '@/modules/identity/domain/application/usecases/delete-user';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountDeletionError } from '@/modules/identity/domain/application/usecases/errors/own-account-deletion-error';

const deleteUserParamsSchema = z.object({
  id: z.uuid(),
});

@injectable()
export class DeleteUserController {
  constructor(private deleteUser: DeleteUserUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = deleteUserParamsSchema.safeParse(req.params);

    if (!params.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(params.error).fieldErrors });
      return;
    }

    const result = await this.deleteUser.execute({
      // req.user é preenchido pelo EnsureAuthenticated, que roda antes nesta rota
      actorId: req.user!.sub,
      userId: params.data.id,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      if (error instanceof OwnAccountDeletionError || error instanceof LastAdminError) {
        res.status(409).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
