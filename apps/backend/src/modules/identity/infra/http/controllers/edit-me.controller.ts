import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { EditUserUseCase } from '@/modules/identity/domain/application/usecases/edit-user';
import { UserAlreadyExistsError } from '@/modules/identity/domain/application/usecases/errors/user-already-exists-error';

const editMeBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.email(),
});

@injectable()
export class EditMeController {
  constructor(private editUser: EditUserUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = editMeBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.editUser.execute({
      // Sempre o usuário do token: só é possível editar os próprios dados
      userId: req.user!.sub,
      name: body.data.name,
      email: body.data.email,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof UserAlreadyExistsError) {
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
