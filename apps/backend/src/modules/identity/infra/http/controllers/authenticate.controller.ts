import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { AuthenticateUserUseCase } from '@/modules/identity/domain/application/usecases/authenticate-user';
import { WrongCredentialsError } from '@/modules/identity/domain/application/usecases/errors/wrong-credentials-error';

const authenticateBodySchema = z.object({
  email: z.email(),
  password: z.string().min(6).max(100),
});

@injectable()
export class AuthenticateController {
  constructor(private authenticateUser: AuthenticateUserUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = authenticateBodySchema.safeParse(req.body);

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.authenticateUser.execute(body.data);

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof WrongCredentialsError) {
        res.status(401).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(200).json({
      access_token: result.value.accessToken,
      refresh_token: result.value.refreshToken,
    });
  }
}
