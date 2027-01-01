import { injectable } from 'tsyringe';
import { PasswordResetEmail, PasswordResetMailer } from '@/modules/identity/domain/application/mail/password-reset-mailer';
import { env } from '@/infra/config/env';
import { mailTransport } from '@/modules/identity/infra/mail/mail-transport';

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

@injectable()
export class NodemailerPasswordResetMailer implements PasswordResetMailer {
  async sendPasswordResetEmail({ to, name, token, expiresAt }: PasswordResetEmail): Promise<void> {
    const url = new URL(env.PASSWORD_RESET_URL);
    url.searchParams.set('token', token);
    const link = url.toString();

    const expiresAtText = expiresAt.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    await mailTransport.sendMail({
      from: env.MAIL_FROM,
      to,
      subject: 'Recuperação de senha',
      text: [
        `Olá, ${name}!`,
        '',
        'Recebemos um pedido para redefinir a sua senha. Para criar uma nova senha, acesse:',
        link,
        '',
        `Se preferir, use este código: ${token}`,
        '',
        `O link vale até ${expiresAtText} e só pode ser usado uma vez.`,
        'Se você não pediu a recuperação, ignore este e-mail: sua senha continua a mesma.',
      ].join('\n'),
      html: `
        <p>Olá, ${escapeHtml(name)}!</p>
        <p>Recebemos um pedido para redefinir a sua senha.</p>
        <p><a href="${escapeHtml(link)}">Criar uma nova senha</a></p>
        <p>Se preferir, use este código: <code>${escapeHtml(token)}</code></p>
        <p>O link vale até ${escapeHtml(expiresAtText)} e só pode ser usado uma vez.</p>
        <p>Se você não pediu a recuperação, ignore este e-mail: sua senha continua a mesma.</p>
      `,
    });
  }
}
