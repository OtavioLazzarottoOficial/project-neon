import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';

export interface WaterIntakeProps {
  userId: UniqueEntityID;
  date: Date;
  ml: number;
  createdAt: Date;
}

/** Água bebida: cada "+250 ml" é um registro, e desfazer apaga um. */
export class WaterIntake extends Entity<WaterIntakeProps> {
  get userId() {
    return this.props.userId;
  }

  get date() {
    return this.props.date;
  }

  get ml() {
    return this.props.ml;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  isOwnedBy(userId: string) {
    return this.props.userId.toString() === userId;
  }

  static create(props: Optional<WaterIntakeProps, 'createdAt'>, id?: UniqueEntityID) {
    return new WaterIntake({ ...props, createdAt: props.createdAt ?? new Date() }, id);
  }
}
