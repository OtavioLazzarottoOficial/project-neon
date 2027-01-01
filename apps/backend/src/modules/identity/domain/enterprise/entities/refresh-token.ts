import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';

export interface RefreshTokenProps {
  userId: UniqueEntityID;
  /** Hash SHA-256 do token: o token em texto puro só fica com o cliente. */
  tokenHash: string;
  /**
   * user.tokenVersion quando o token foi emitido. Se a versão do usuário mudar
   * (troca de senha, logout-all), este refresh token deixa de valer.
   */
  tokenVersion: number;
  expiresAt: Date;
  /** Preenchido quando o token é trocado por um novo (rotação). */
  usedAt: Date | null;
  createdAt: Date;
}

export class RefreshToken extends Entity<RefreshTokenProps> {
  get userId() {
    return this.props.userId;
  }

  get tokenHash() {
    return this.props.tokenHash;
  }

  get tokenVersion() {
    return this.props.tokenVersion;
  }

  get expiresAt() {
    return this.props.expiresAt;
  }

  get usedAt() {
    return this.props.usedAt;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  isExpired(now: Date = new Date()) {
    return now.getTime() >= this.props.expiresAt.getTime();
  }

  isUsed() {
    return this.props.usedAt !== null;
  }

  static create(props: Optional<RefreshTokenProps, 'createdAt' | 'usedAt'>, id?: UniqueEntityID) {
    return new RefreshToken(
      {
        ...props,
        usedAt: props.usedAt ?? null,
        createdAt: props.createdAt ?? new Date(),
      },
      id,
    );
  }
}
