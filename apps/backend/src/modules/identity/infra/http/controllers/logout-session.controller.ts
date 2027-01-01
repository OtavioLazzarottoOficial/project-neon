import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { LogoutSessionUseCase } from '@/modules/identity/domain/application/usecases/logout-session';

const logoutSessionBodySchema = z.object({
  refresh_token: z.string().min(1),
});

@injectable()
export class LogoutSessionController {
  constructor(private logoutSession: LogoutSessionUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const body = logoutSessionBodySchema.safeParse(req.body ?? {});

    if (!body.success) {
      res.status(400).json({ message: 'Validation failed', errors: z.flattenError(body.error).fieldErrors });
      return;
    }

    await this.logoutSession.execute({ refreshToken: body.data.refresh_token });

    res.status(204).send();
  }
}
