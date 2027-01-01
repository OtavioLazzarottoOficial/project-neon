import type { NextFunction, Request, Response } from 'express';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';
import { ensureRole } from '@/modules/identity/infra/auth/ensure-role';

function makeResponse() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  return res;
}

function run(user: Request['user']) {
  const req = { user } as Request;
  const res = makeResponse();
  const next = vi.fn() as unknown as NextFunction;

  ensureRole(Roles.ADMIN)(req, res as unknown as Response, next);

  return { res, next };
}

describe('ensureRole middleware', () => {
  it('should call next for a user with the required role', () => {
    const { res, next } = run({ sub: 'user-1', role: Roles.ADMIN });

    expect(next).toHaveBeenCalledOnce();
    expect(res.statusCode).toBe(0);
  });

  it('should return 403 for a user without the required role', () => {
    const { res, next } = run({ sub: 'user-1', role: Roles.EMPLOYEE });

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(403);
    expect(res.body).toEqual({ message: 'Forbidden' });
  });

  it('should return 401 when there is no authenticated user', () => {
    const { res, next } = run(undefined);

    expect(next).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(401);
  });
});
