import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { InvalidPasswordResetTokenError } from '@/modules/identity/domain/application/usecases/errors/invalid-password-reset-token-error';
import { ResetPasswordUseCase } from '@/modules/identity/domain/application/usecases/reset-password';

const resetPasswordBodySchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(6).max(100),
});

@injectable()
export class ResetPasswordController {
  constructor(private resetPassword: ResetPasswordUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = resetPasswordBodySchema.safeParse(req.body ?? {});

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.resetPassword.execute(body.data);

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof InvalidPasswordResetTokenError) {
        res.status(400).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
