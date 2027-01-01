import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { TransactionsRepository } from '@/modules/finance/domain/application/repositories/transactions-repository';

interface DeleteTransactionUseCaseRequest {
  userId: string;
  transactionId: string;
  /** "single": só este lançamento. "all": todas as parcelas da mesma compra. */
  scope: 'single' | 'all';
}

type DeleteTransactionUseCaseResponse = Either<ResourceNotFoundError, null>;

@injectable()
export class DeleteTransactionUseCase {
  constructor(private transactionsRepository: TransactionsRepository) {}

  async execute({ userId, transactionId, scope }: DeleteTransactionUseCaseRequest): Promise<DeleteTransactionUseCaseResponse> {
    const transaction = await this.transactionsRepository.findById(transactionId);

    if (!transaction || !transaction.isOwnedBy(userId)) {
      return left(new ResourceNotFoundError());
    }

    if (scope === 'all' && transaction.installment) {
      await this.transactionsRepository.deleteManyByInstallmentGroupId(userId, transaction.installment.groupId.toString());
    } else {
      await this.transactionsRepository.delete(transaction);
    }

    return right(null);
  }
}
