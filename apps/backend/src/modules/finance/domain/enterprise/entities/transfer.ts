import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';

export interface TransferProps {
  userId: UniqueEntityID;
  fromAccountId: UniqueEntityID;
  toAccountId: UniqueEntityID;
  /** Em centavos, sempre positivo. */
  amount: number;
  /** Dia (sem hora), meia-noite UTC. */
  date: Date;
  description: string;
  createdAt: Date;
  updatedAt: Date | null;
}

/** Dinheiro movido entre duas contas do usuário. Não conta como despesa nem receita. */
export class Transfer extends Entity<TransferProps> {
  get userId() {
    return this.props.userId;
  }

  get fromAccountId() {
    return this.props.fromAccountId;
  }

  get toAccountId() {
    return this.props.toAccountId;
  }

  get amount() {
    return this.props.amount;
  }

  get date() {
    return this.props.date;
  }

  get description() {
    return this.props.description;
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

  static create(props: Optional<TransferProps, 'description' | 'createdAt' | 'updatedAt'>, id?: UniqueEntityID) {
    return new Transfer(
      {
        ...props,
        description: props.description ?? '',
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
