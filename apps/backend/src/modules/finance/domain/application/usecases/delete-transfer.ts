import { injectable } from 'tsyringe';
import { Either, left, right } from '@/core/either';
import { ResourceNotFoundError } from '@/core/erros/errors/resource-not-found-error';
import { TransfersRepository } from '@/modules/finance/domain/application/repositories/transfers-repository';

@injectable()
export class DeleteTransferUseCase {
  constructor(private transfersRepository: TransfersRepository) {}

  async execute({ userId, transferId }: { userId: string; transferId: string }): Promise<Either<ResourceNotFoundError, null>> {
    const transfer = await this.transfersRepository.findById(transferId);
    // Transferência de outro usuário é tratada como inexistente
    if (!transfer || !transfer.isOwnedBy(userId)) return left(new ResourceNotFoundError());

    await this.transfersRepository.delete(transfer);
    return right(null);
  }
}
