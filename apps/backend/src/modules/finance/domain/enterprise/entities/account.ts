import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { AccountType } from '@/modules/finance/domain/enterprise/entities/account-type';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';

export interface AccountProps {
  /** Dono da conta: cada usuário tem as suas. */
  userId: UniqueEntityID;
  name: string;
  type: AccountType;
  color: CategoryColor;
  /** Saldo no dia em que a conta começou a ser usada aqui, em centavos (pode ser negativo). */
  initialBalance: number;
  createdAt: Date;
  updatedAt: Date | null;
}

/** Conta ou carteira onde o dinheiro fica. O saldo é o inicial mais os lançamentos e transferências. */
export class Account extends Entity<AccountProps> {
  get userId() {
    return this.props.userId;
  }

  get name() {
    return this.props.name;
  }

  get type() {
    return this.props.type;
  }

  get color() {
    return this.props.color;
  }

  get initialBalance() {
    return this.props.initialBalance;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }

  isOwnedBy(userId: string) {
    return this.props.userId.toString() === userId;
  }

  update(data: { name: string; type: AccountType; color: CategoryColor; initialBalance: number }) {
    this.props.name = data.name;
    this.props.type = data.type;
    this.props.color = data.color;
    this.props.initialBalance = data.initialBalance;
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<AccountProps, 'initialBalance' | 'createdAt' | 'updatedAt'>, id?: UniqueEntityID) {
    return new Account(
      {
        ...props,
        initialBalance: props.initialBalance ?? 0,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
