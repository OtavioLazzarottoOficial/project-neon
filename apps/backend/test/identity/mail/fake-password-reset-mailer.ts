import { PasswordResetEmail, PasswordResetMailer } from '@/modules/identity/domain/application/mail/password-reset-mailer';

/** Guarda os e-mails em memória em vez de enviar, para os testes lerem o token. */
export class FakePasswordResetMailer implements PasswordResetMailer {
  public sent: PasswordResetEmail[] = [];

  async sendPasswordResetEmail(email: PasswordResetEmail) {
    this.sent.push(email);
  }

  lastTokenSentTo(email: string) {
    return [...this.sent].reverse().find((item) => item.to === email)?.token;
  }
}
