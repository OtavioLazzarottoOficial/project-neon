import type { Roles } from '@/modules/identity';

declare global {
  namespace Express {
    interface Request {
      /** Preenchido pelo middleware EnsureAuthenticated. */
      user?: {
        sub: string;
        role: Roles;
      };
    }
  }
}

export {};
