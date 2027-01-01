import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ActivateUserUseCase } from '@/modules/identity/domain/application/usecases/activate-user';

const activateUserParamsSchema = z.object({
  id: z.uuid(),
});

@injectable()
export class ActivateUserController {
  constructor(private activateUser: ActivateUserUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = activateUserParamsSchema.safeParse(req.params);

    if (!params.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(params.error).fieldErrors });
      return;
    }

    const result = await this.activateUser.execute({ userId: params.data.id });

    if (result.isLeft()) {
      const error = result.value;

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
