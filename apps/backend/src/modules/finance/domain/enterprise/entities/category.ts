import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { CategoryColor } from '@/modules/finance/domain/enterprise/entities/category-color';
import { TransactionType } from '@/modules/finance/domain/enterprise/entities/transaction-type';

export interface CategoryProps {
  /** Dono da categoria: cada usuário tem as suas. */
  userId: UniqueEntityID;
  name: string;
  /** Despesa ou receita. Não muda depois de criada (os lançamentos dependem dele). */
  type: TransactionType;
  color: CategoryColor;
  /** Limite de gastos por mês, em centavos. Só em categorias de despesa; null = sem limite. */
  monthlyBudget: number | null;
  createdAt: Date;
  updatedAt: Date | null;
}

export class Category extends Entity<CategoryProps> {
  get userId() {
    return this.props.userId;
  }

  get name() {
    return this.props.name;
  }

  set name(name: string) {
    this.props.name = name;
    this.touch();
  }

  get type() {
    return this.props.type;
  }

  get color() {
    return this.props.color;
  }

  set color(color: CategoryColor) {
    this.props.color = color;
    this.touch();
  }

  get monthlyBudget() {
    return this.props.monthlyBudget;
  }

  set monthlyBudget(monthlyBudget: number | null) {
    this.props.monthlyBudget = monthlyBudget;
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

  private touch() {
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<CategoryProps, 'monthlyBudget' | 'createdAt' | 'updatedAt'>, id?: UniqueEntityID) {
    return new Category(
      {
        ...props,
        monthlyBudget: props.monthlyBudget ?? null,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
      },
      id,
    );
  }
}
