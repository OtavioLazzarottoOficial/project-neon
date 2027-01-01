import { Category } from '@/modules/finance/domain/enterprise/entities/category';

export class CategoryPresenter {
  static toHTTP(category: Category) {
    return {
      id: category.id.toString(),
      name: category.name,
      type: category.type,
      color: category.color,
      monthlyBudget: category.monthlyBudget,
    };
  }
}
