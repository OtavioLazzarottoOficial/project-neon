import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';

export interface PasswordResetTokenProps {
  userId: UniqueEntityID;
  /** Hash SHA-256 do token: o token em texto puro só existe no e-mail enviado. */
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

export class PasswordResetToken extends Entity<PasswordResetTokenProps> {
  get userId() {
    return this.props.userId;
  }

  get tokenHash() {
    return this.props.tokenHash;
  }

  get expiresAt() {
    return this.props.expiresAt;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  isExpired(now: Date = new Date()) {
    return now.getTime() >= this.props.expiresAt.getTime();
  }

  static create(props: Optional<PasswordResetTokenProps, 'createdAt'>, id?: UniqueEntityID) {
    return new PasswordResetToken(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
      },
      id,
    );
  }
}
