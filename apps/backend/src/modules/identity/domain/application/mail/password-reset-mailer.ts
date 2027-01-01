export interface PasswordResetEmail {
  to: string;
  name: string;
  /** Token em texto puro, que o usuário usa para redefinir a senha. */
  token: string;
  expiresAt: Date;
}

export abstract class PasswordResetMailer {
  abstract sendPasswordResetEmail(email: PasswordResetEmail): Promise<void>;
}
