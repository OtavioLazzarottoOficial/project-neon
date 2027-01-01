import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditUserUseCase } from '@/modules/identity/domain/application/usecases/edit-user';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';

const editUserParamsSchema = z.object({
  id: z.uuid(),
});

const editUserBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.email(),
});

@injectable()
export class EditUserController {
  constructor(private editUser: EditUserUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = editUserParamsSchema.safeParse(req.params);
    const body = editUserBodySchema.safeParse(req.body);

    if (!params.success || !body.success) {
      res.status(400).json({
        message: 'Validation failed',
        errors: {
          ...(params.success ? {} : z.flattenError(params.error).fieldErrors),
          ...(body.success ? {} : z.flattenError(body.error).fieldErrors),
        },
      });
      return;
    }

    const result = await this.editUser.execute({
      userId: params.data.id,
      name: body.data.name,
      email: body.data.email,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      if (error instanceof UserAlreadyExistsError) {
        res.status(409).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
