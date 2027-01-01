import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { FetchCategoriesUseCase } from '@/modules/finance/domain/application/usecases/fetch-categories';
import { CategoryPresenter } from '@/modules/finance/infra/http/presenters/category-presenter';

@injectable()
export class FetchCategoriesController {
  constructor(private fetchCategories: FetchCategoriesUseCase) {}

  async handle(req: Request, res: Response): Promise<void> {
    const result = await this.fetchCategories.execute({ userId: req.user!.sub });

    if (result.isLeft()) {
      res.status(400).json({ message: 'Bad request' });
      return;
    }

    res.status(200).json({ categories: result.value.categories.map(CategoryPresenter.toHTTP) });
  }
}
