import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export interface RecurrenceProps {
  /** Dono da recorrência: cada usuário vê só as suas. */
  userId: UniqueEntityID;
  categoryId: UniqueEntityID;
  /** Conta dos lançamentos gerados. */
  accountId: UniqueEntityID;
  /** Despesa ou receita. Não muda depois de criada. */
  type: TransactionType;
  description: string;
  /** Valor de cada mês, em centavos. */
  amount: number;
  /** Dia do mês (1 a 31). Em mês mais curto, o lançamento cai no último dia. */
  day: number;
  /** Data do próximo lançamento a gerar (meia-noite UTC). */
  nextDate: Date;
  createdAt: Date;
  updatedAt: Date | null;
}

/** Lançamento que se repete todo mês: quando chega o dia, vira um lançamento comum. */
export class Recurrence extends Entity<RecurrenceProps> {
  get userId() {
    return this.props.userId;
  }

  get categoryId() {
    return this.props.categoryId;
  }

  get accountId() {
    return this.props.accountId;
  }

  get type() {
    return this.props.type;
  }

  get description() {
    return this.props.description;
  }

  get amount() {
    return this.props.amount;
  }

  get day() {
    return this.props.day;
  }

  get nextDate() {
    return this.props.nextDate;
  }

  set nextDate(nextDate: Date) {
    this.props.nextDate = nextDate;
    this.touch();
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

  /** Muda os próximos lançamentos. Os que já foram gerados ficam como estão. */
  update(data: {
    categoryId: UniqueEntityID;
    accountId: UniqueEntityID;
    description: string;
    amount: number;
    day: number;
    nextDate: Date;
  }) {
    this.props.categoryId = data.categoryId;
    this.props.accountId = data.accountId;
    this.props.description = data.description;
    this.props.amount = data.amount;
    this.props.day = data.day;
    this.props.nextDate = data.nextDate;
    this.touch();
  }

  private touch() {
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<RecurrenceProps, 'createdAt' | 'updatedAt'>, id?: UniqueEntityID) {
    return new Recurrence(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
