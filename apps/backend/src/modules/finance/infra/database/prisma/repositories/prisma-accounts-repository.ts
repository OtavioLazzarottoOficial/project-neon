import { injectable } from 'tsyringe';
import { AccountsRepository } from '@/modules/finance/domain/application/repositories/accounts-repository';
import { Account } from '@/modules/finance/domain/enterprise/entities/account';
import { PrismaAccountMapper } from '@/modules/finance/infra/database/prisma/mappers/prisma-account-mapper';
import { PrismaService } from '@/infra/database/prisma/prisma.service';

@injectable()
export class PrismaAccountsRepository implements AccountsRepository {
  constructor(private prisma: PrismaService) {}

  async findById(id: string): Promise<Account | null> {
    const account = await this.prisma.account.findUnique({ where: { id } });
    return account ? PrismaAccountMapper.toDomain(account) : null;
  }

  async findByName(userId: string, name: string): Promise<Account | null> {
    const account = await this.prisma.account.findFirst({
      where: { userId, name: { equals: name, mode: 'insensitive' } },
    });
    return account ? PrismaAccountMapper.toDomain(account) : null;
  }

  async findManyByUserId(userId: string): Promise<Account[]> {
    const accounts = await this.prisma.account.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
    return accounts.map(PrismaAccountMapper.toDomain);
  }

  async create(account: Account): Promise<void> {
    await this.prisma.account.create({ data: PrismaAccountMapper.toPrisma(account) });
  }

  async save(account: Account): Promise<void> {
    const { id, ...data } = PrismaAccountMapper.toPrisma(account);
    await this.prisma.account.update({ where: { id }, data });
  }

  async delete(account: Account): Promise<void> {
    await this.prisma.account.delete({ where: { id: account.id.toString() } });
  }
}
