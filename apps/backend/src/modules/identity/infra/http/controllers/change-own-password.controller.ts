import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ChangeOwnPasswordUseCase } from '@/modules/identity/domain/application/usecases/change-own-password';
import { InvalidCurrentPasswordError } from '@/modules/identity/domain/application/usecases/errors/invalid-current-password-error';

const changeOwnPasswordBodySchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6).max(100),
  })
  .refine((body) => body.newPassword !== body.currentPassword, {
    message: 'A nova senha precisa ser diferente da atual.',
    path: ['newPassword'],
  });

@injectable()
export class ChangeOwnPasswordController {
  constructor(private changeOwnPassword: ChangeOwnPasswordUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = changeOwnPasswordBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.changeOwnPassword.execute({
      // Sempre o usuário do token: não há id na URL, então ninguém altera a senha de outra pessoa
      userId: req.user!.sub,
      currentPassword: body.data.currentPassword,
      newPassword: body.data.newPassword,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof InvalidCurrentPasswordError) {
        res.status(400).json({ message: error.message });
        return;
      }

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    // Os tokens antigos (inclusive o usado nesta requisição) deixaram de valer
    res.status(200).json({
      access_token: result.value.accessToken,
      refresh_token: result.value.refreshToken,
    });
  }
}
