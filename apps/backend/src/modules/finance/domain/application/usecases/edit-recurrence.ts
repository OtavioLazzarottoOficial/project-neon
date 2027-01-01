import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { CategoriesRepository } from '@/modules/finance/domain/application/repositories/categories-repository';
import { RecurrencesRepository } from '@/modules/finance/domain/application/repositories/recurrences-repository';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { InvalidCategoryError } from '@/modules/finance/domain/application/usecases/errors/invalid-category-error';
import { dateInMonth, monthOf } from '@/modules/finance/domain/application/utils/calendar';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';
import { Recurrence } from '@/modules/finance/domain/enterprise/entities/recurrence';

interface EditRecurrenceUseCaseRequest {
  userId: string;
  recurrenceId: string;
  categoryId: string;
  accountId: string;
  description: string;
  amount: number;
  /** Dia do mês (1 a 31). */
  day: number;
}

type EditRecurrenceUseCaseResponse = Either<
  ResourceNotFoundError | InvalidCategoryError | InvalidAccountError,
  { recurrence: Recurrence }
>;

/** Muda os próximos lançamentos da recorrência; os já gerados ficam como estão. */
@injectable()
export class EditRecurrenceUseCase {
  constructor(
    private categoriesRepository: CategoriesRepository,
    private recurrencesRepository: RecurrencesRepository,
    private accountsRepository: AccountsRepository,
  ) {}

  async execute(request: EditRecurrenceUseCaseRequest): Promise<EditRecurrenceUseCaseResponse> {
    const { userId, recurrenceId, categoryId, accountId, description, amount, day } = request;

    const recurrence = await this.recurrencesRepository.findById(recurrenceId);
    // Recorrência de outro usuário é tratada como inexistente
    if (!recurrence || !recurrence.isOwnedBy(userId)) {
      return left(new ResourceNotFoundError());
    }

    const category = await this.categoriesRepository.findById(categoryId);
    if (!category || !category.isOwnedBy(userId) || category.type !== recurrence.type) {
      return left(new InvalidCategoryError());
    }

    const account = await findOwnedAccount(this.accountsRepository, userId, accountId);
    if (!account) return left(new InvalidAccountError());

    // O próximo lançamento continua no mesmo mês, só muda o dia
    const nextDate = dateInMonth(monthOf(recurrence.nextDate), day);

    recurrence.update({ categoryId: category.id, accountId: account.id, description, amount, day, nextDate });
    await this.recurrencesRepository.save(recurrence);

    return right({ recurrence });
  }
}
