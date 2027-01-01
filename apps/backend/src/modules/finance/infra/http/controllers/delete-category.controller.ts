import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { DeleteCategoryUseCase } from '@/modules/finance/domain/application/usecases/delete-category';
import { CategoryInUseError } from '@/modules/finance/domain/application/usecases/errors/category-in-use-error';
import { idParamsSchema, validationError } from '@/modules/finance/infra/http/validation/finance-schemas';

@injectable()
export class DeleteCategoryController {
  constructor(private deleteCategory: DeleteCategoryUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const params = idParamsSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json(validationError(params.error));
      return;
    }

    const result = await this.deleteCategory.execute({ userId: req.user!.sub, categoryId: params.data.id });

    if (result.isLeft()) {
      const error = result.value;
      if (error instanceof ResourceNotFoundError) {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error instanceof CategoryInUseError) {
        res.status(409).json({ message: error.message });
        return;
      }
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(204).send();
  }
}
