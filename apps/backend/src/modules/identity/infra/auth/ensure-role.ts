import type { NextFunction, Request, Response } from 'express';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

/**
 * Exige que o usuário autenticado tenha um dos papéis informados.
 * Deve vir depois do EnsureAuthenticated, que preenche req.user.
 */
export function ensureRole(...roles: Roles[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }

    next();
  };
}
