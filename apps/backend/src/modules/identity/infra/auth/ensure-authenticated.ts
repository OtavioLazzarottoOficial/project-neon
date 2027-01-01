import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { UsersRepository } from '@/modules/identity/domain/application/repositories/users-repository';
import { JWT_ALGORITHM, jwtPublicKey } from '@/modules/identity/infra/auth/jwt-keys';

const tokenPayloadSchema = z.object({
  sub: z.uuid(),
  /** Versão dos tokens do usuário quando este token foi emitido. */
  ver: z.number().int().nonnegative(),
});

@injectable()
export class EnsureAuthenticated {
  constructor(private usersRepository: UsersRepository) {}

  async handle(req: Request, res: Response, next: NextFunction): Promise<void> {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    let payload: unknown;

    try {
      payload = jwt.verify(token, jwtPublicKey, { algorithms: [JWT_ALGORITHM] });
    } catch {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const parsed = tokenPayloadSchema.safeParse(payload);

    if (!parsed.success) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // Confere no banco: usuário excluído ou desativado perde o acesso
    // mesmo com um token ainda dentro da validade. O mesmo vale para tokens
    // emitidos antes da última troca de senha (versão desatualizada).
    const user = await this.usersRepository.findById(parsed.data.sub);

    if (!user || !user.active || user.tokenVersion !== parsed.data.ver) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    req.user = {
      sub: user.id.toString(),
      role: user.roles,
    };

    next();
  }
}
