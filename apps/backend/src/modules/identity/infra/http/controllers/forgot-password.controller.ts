import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { RequestPasswordResetUseCase } from '@/modules/identity/domain/application/usecases/request-password-reset';

const forgotPasswordBodySchema = z.object({
  email: z.email(),
});

@injectable()
export class ForgotPasswordController {
  constructor(private requestPasswordReset: RequestPasswordResetUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = forgotPasswordBodySchema.safeParse(req.body ?? {});

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    await this.requestPasswordReset.execute({ email: body.data.email });

    // Mesma resposta exista ou não a conta, para não revelar quais e-mails estão cadastrados
    res.status(202).json({
      message: 'Se o e-mail estiver cadastrado, você vai receber um link para redefinir a senha.',
    });
  }
}
