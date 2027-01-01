import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { z } from 'zod';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { ChangeUserRoleUseCase } from '@/modules/identity/domain/application/usecases/change-user-role';
import { LastAdminError } from '@/modules/identity/domain/application/usecases/errors/last-admin-error';
import { OwnAccountChangeError } from '@/modules/identity/domain/application/usecases/errors/own-account-change-error';
import { Roles } from '@/modules/identity/domain/enterprise/entities/user';

const changeUserRoleParamsSchema = z.object({
  id: z.uuid(),
});

const changeUserRoleBodySchema = z.object({
  roles: z.enum([Roles.ADMIN, Roles.EMPLOYEE]),
});

@injectable()
export class ChangeUserRoleController {
  constructor(private changeUserRole: ChangeUserRoleUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = changeUserRoleParamsSchema.safeParse(req.params);
    const body = changeUserRoleBodySchema.safeParse(req.body);

    if (!params.success || !body.success) {
      res.status(400).json({
        message: 'Validation failed',
        errors: {
          ...(params.success ? {} : z.flattenError(params.error).fieldErrors),
          ...(body.success ? {} : z.flattenError(body.error).fieldErrors),
        },
      });
      return;
    }

    const result = await this.changeUserRole.execute({
      // req.user é preenchido pelo EnsureAuthenticated, que roda antes nesta rota
      actorId: req.user!.sub,
      userId: params.data.id,
      role: body.data.roles,
    });

    if (result.isLeft()) {
      const error = result.value;

      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }

      if (error instanceof OwnAccountChangeError || error instanceof LastAdminError) {
        res.status(409).json({ message: error.message });
        return;
      }

      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
