import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';
import { Meal } from '@/modules/nutrition/domain/enterprise/entities/meal';
import { Nutrients, scaleNutrients } from '@/modules/nutrition/domain/enterprise/entities/nutrients';

export interface MealEntryProps {
  userId: UniqueEntityID;
  /** Dia sem hora (meia-noite UTC). */
  date: Date;
  meal: Meal;
  /** Alimento da lista; null se ele foi apagado depois. */
  foodId: UniqueEntityID | null;
  /** Nome e valores de 100 g copiados do alimento na hora do registro. */
  name: string;
  per100g: Nutrients;
  grams: number;
  createdAt: Date;
}

/** Um alimento comido numa refeição do dia. */
export class MealEntry extends Entity<MealEntryProps> {
  get userId() {
    return this.props.userId;
  }

  get date() {
    return this.props.date;
  }

  get meal() {
    return this.props.meal;
  }

  get foodId() {
    return this.props.foodId;
  }

  get name() {
    return this.props.name;
  }

  get per100g() {
    return this.props.per100g;
  }

  get grams() {
    return this.props.grams;
  }

  /** Valores da quantidade comida (sem arredondar). */
  get nutrients(): Nutrients {
    return scaleNutrients(this.props.per100g, this.props.grams);
  }

  get createdAt() {
    return this.props.createdAt;
  }

  isOwnedBy(userId: string) {
    return this.props.userId.toString() === userId;
  }

  update(data: Partial<Pick<MealEntryProps, 'meal' | 'grams'>>) {
    if (data.meal !== undefined) this.props.meal = data.meal;
    if (data.grams !== undefined) this.props.grams = data.grams;
  }

  static create(props: Optional<MealEntryProps, 'createdAt'>, id?: UniqueEntityID) {
    return new MealEntry({ ...props, createdAt: props.createdAt ?? new Date() }, id);
  }
}
