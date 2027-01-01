import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { FoodGroup } from '@/modules/nutrition/domain/enterprise/entities/food-group';
import { Nutrients } from '@/modules/nutrition/domain/enterprise/entities/nutrients';

/** Porção do alimento (ex.: "fatia" de 25 g). */
export interface Serving {
  name: string;
  grams: number;
}

export interface FoodProps extends Nutrients {
  userId: UniqueEntityID;
  /** Único por usuário (sem diferenciar maiúsculas). */
  name: string;
  group: FoodGroup;
  serving: Serving | null;
  createdAt: Date;
  updatedAt: Date | null;
}

export type FoodData = Pick<FoodProps, 'name' | 'group' | 'calories' | 'protein' | 'carbs' | 'fat' | 'serving'>;

/** Alimento da lista do usuário, com os valores de 100 g. */
export class Food extends Entity<FoodProps> {
  get userId() {
    return this.props.userId;
  }

  get name() {
    return this.props.name;
  }

  get group() {
    return this.props.group;
  }

  /** Valores de 100 g. */
  get nutrients(): Nutrients {
    const { calories, protein, carbs, fat } = this.props;
    return { calories, protein, carbs, fat };
  }

  get serving() {
    return this.props.serving;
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

  update(data: FoodData) {
    Object.assign(this.props, data);
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<FoodProps, 'createdAt' | 'updatedAt' | 'serving'>, id?: UniqueEntityID) {
    return new Food(
      { ...props, serving: props.serving ?? null, createdAt: props.createdAt ?? new Date(), updatedAt: props.updatedAt ?? null },
      id,
    );
  }
}
