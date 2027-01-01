import { Entity } from '@/core/entities/entity';
import { UniqueEntityID } from '@/core/entities/unique-entity-id';
import { Optional } from '@/core/types/optional';

export enum Roles {
  EMPLOYEE = 'EMPLOYEE',
  ADMIN = 'ADMIN',
}

export interface UserProps {
  name: string;
  email: string;
  password: string;
  active: boolean;
  roles: Roles;
  /**
   * Versão das sessões do usuário. Vai dentro do JWT; quando aumenta,
   * todos os tokens emitidos antes deixam de valer.
   */
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date | null;
}

export class User extends Entity<UserProps> {
  get name() {
    return this.props.name;
  }

  set name(name: string) {
    this.props.name = name;
    this.touch();
  }

  get email() {
    return this.props.email;
  }

  set email(email: string) {
    this.props.email = email;
    this.touch();
  }

  get password() {
    return this.props.password;
  }

  /**
   * Recebe a senha já com hash: a entidade nunca guarda a senha em texto puro.
   * Trocar a senha também invalida os tokens JWT emitidos antes.
   */
  set password(password: string) {
    this.props.password = password;
    this.revokeTokens();
  }

  get roles() {
    return this.props.roles;
  }

  get createdAt() {
    return this.props.createdAt;
  }

  get active() {
    return this.props.active;
  }

  get updatedAt() {
    return this.props.updatedAt;
  }

  get tokenVersion() {
    return this.props.tokenVersion;
  }

  /** Invalida todos os tokens JWT já emitidos para este usuário. */
  revokeTokens() {
    this.props.tokenVersion += 1;
    this.touch();
  }

  disable() {
    this.props.active = false;
    this.touch();
  }

  changeRole(role: Roles) {
    this.props.roles = role;
    this.touch();
  }

  activate() {
    this.props.active = true;
    this.touch();
  }

  private touch() {
    this.props.updatedAt = new Date();
  }

  static create(props: Optional<UserProps, 'createdAt' | 'updatedAt' | 'tokenVersion'>, id?: UniqueEntityID) {
    const user = new User(
      {
        ...props,
        createdAt: props.createdAt ?? new Date(),
        updatedAt: props.updatedAt ?? null,
        tokenVersion: props.tokenVersion ?? 0,
      },
      id,
    );
    return user;
  }
}
