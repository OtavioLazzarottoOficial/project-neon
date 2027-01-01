import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

/** Posição do lançamento numa compra parcelada (ex.: parcela 2 de 3). */
export interface Installment {
  /** Igual em todas as parcelas da mesma compra. */
  groupId: UniqueEntityID;
  number: number;
  total: number;
}

export interface TransactionProps {
  /** Dono do lançamento: cada usuário vê só os seus. */
  userId: UniqueEntityID;
  categoryId: UniqueEntityID;
  /** Conta de onde o dinheiro sai (despesa) ou para onde entra (receita). */
  accountId: UniqueEntityID;
  type: TransactionType;
  description: string;
  /** Valor em centavos, sempre positivo (o tipo diz se entra ou sai). */
  amount: number;
  /** Dia do lançamento (sem hora), em UTC à meia-noite. */
  date: Date;
  installment: Installment | null;
  /** Recorrência que gerou o lançamento; null se foi lançado à mão (ou a recorrência foi parada). */
  recurrenceId: UniqueEntityID | null;
  createdAt: Date;
  updatedAt: Date | null;
}

export class Transaction extends Entity<TransactionProps> {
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

  get date() {
    return this.props.date;
  }

  get installment() {
    return this.props.installment;
  }

  get recurrenceId() {
    return this.props.recurrenceId;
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

  update(data: {
    type: TransactionType;
    categoryId: UniqueEntityID;
    accountId: UniqueEntityID;
    description: string;
    amount: number;
    date: Date;
  }) {
    this.props.type = data.type;
    this.props.categoryId = data.categoryId;
    this.props.accountId = data.accountId;
    this.props.description = data.description;
    this.props.amount = data.amount;
    this.props.date = data.date;
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<TransactionProps, 'createdAt' | 'updatedAt' | 'installment' | 'recurrenceId'>, id?: UniqueEntityID) {
    return new Transaction(
      {
        ...props,
        installment: props.installment ?? null,
        recurrenceId: props.recurrenceId ?? null,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
