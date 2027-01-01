import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { TransfersRepository } from '@/modules/finance/domain/application/repositories/transfers-repository';
import { InvalidAccountError } from '@/modules/finance/domain/application/usecases/errors/invalid-account-error';
import { SameAccountTransferError } from '@/modules/finance/domain/application/usecases/errors/same-account-transfer-error';
import { findOwnedAccount } from '@/modules/finance/domain/application/utils/owned-account';
import { Transfer } from '@/modules/finance/domain/enterprise/entities/transfer';

interface CreateTransferUseCaseRequest {
  userId: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: Date;
  description?: string;
}

/** Move dinheiro entre duas contas do usuário (ex.: saque, pagar a fatura do cartão). */
@injectable()
export class CreateTransferUseCase {
  constructor(
    private accountsRepository: AccountsRepository,
    private transfersRepository: TransfersRepository,
  ) {}

  async execute(
    request: CreateTransferUseCaseRequest,
  ): Promise<Either<SameAccountTransferError | InvalidAccountError, { transfer: Transfer }>> {
    const { userId, fromAccountId, toAccountId, amount, date, description } = request;

    if (fromAccountId === toAccountId) return left(new SameAccountTransferError());

    const [from, to] = await Promise.all([
      findOwnedAccount(this.accountsRepository, userId, fromAccountId),
      findOwnedAccount(this.accountsRepository, userId, toAccountId),
    ]);
    if (!from || !to) return left(new InvalidAccountError());

    const transfer = Transfer.create({
      userId: new UniqueEntityID(userId),
      fromAccountId: from.id,
      toAccountId: to.id,
      amount,
      date,
      description,
    });
    await this.transfersRepository.create(transfer);

    return right({ transfer });
  }
}
