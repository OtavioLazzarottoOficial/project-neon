import type { Request, Response } from 'express';
import { injectable } from 'tsyringe';
import { FetchAccountsUseCase } from '@/modules/finance/domain/application/usecases/fetch-accounts';
import { GenerateDueRecurrencesUseCase } from '@/modules/finance/domain/application/usecases/generate-due-recurrences';
import { today } from '@/modules/finance/domain/application/utils/calendar';
import { AccountPresenter } from '@/modules/finance/infra/http/presenters/account-presenter';

@injectable()
export class FetchAccountsController {
  constructor(
    private fetchAccounts: FetchAccountsUseCase,
    private generateDueRecurrences: GenerateDueRecurrencesUseCase,
  ) {}

  async handle(req: Request, res: Response): Promise<void> {
    const userId = req.user!.sub;
    const now = today();

    // Recorrências que chegaram entram no saldo
    await this.generateDueRecurrences.execute({ userId, today: now });

    const result = await this.fetchAccounts.execute({ userId, today: now });
    const { accounts } = result.value;

    res.status(200).json({
      accounts: accounts.map(({ account, balance }) => AccountPresenter.toHTTP(account, balance)),
    });
  }
}
