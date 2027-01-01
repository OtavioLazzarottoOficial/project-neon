import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { InvalidRefreshTokenError } from '@/modules/identity/domain/application/usecases/errors/invalid-refresh-token-error';
import { RefreshSessionUseCase } from '@/modules/identity/domain/application/usecases/refresh-session';

const refreshSessionBodySchema = z.object({
  refresh_token: z.string().min(1),
});

@injectable()
export class RefreshSessionController {
  constructor(private refreshSession: RefreshSessionUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = refreshSessionBodySchema.safeParse(req.body ?? {});

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    const result = await this.refreshSession.execute({ refreshToken: body.data.refresh_token });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof InvalidRefreshTokenError) {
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
