import { createHash, randomBytes } from 'node:crypto';

import { inject, injectable } from 'tsyringe';

import { env } from '../../config/env.js';
import { AppError } from '../../errors/AppError.js';
import { MailService } from '../../mail/services/mail.service.js';
import { UserRepository } from '../../user/repositories/user.repository.js';
import { UserService } from '../../user/services/user.service.js';
import { PasswordResetTokenRepository } from '../repositories/passwordResetToken.repository.js';

const TOKEN_BYTES = 32;
const TOKEN_TTL_MINUTES = 30;
/** One recovery e-mail per account per minute. */
const RESEND_COOLDOWN_MS = 60_000;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Account recovery: e-mails a single-use link, then sets a new password and ends every session. */
@injectable()
export class PasswordResetService {
  constructor(
    @inject(UserRepository) private readonly users: UserRepository,
    @inject(UserService) private readonly userService: UserService,
    @inject(PasswordResetTokenRepository) private readonly tokens: PasswordResetTokenRepository,
    @inject(MailService) private readonly mail: MailService,
  ) {}

  /** Silently does nothing for unknown e-mails, so the endpoint does not reveal who has an account. */
  async requestReset(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user) return;
    const latest = await this.tokens.findLatestForUser(user.id);
    if (latest && Date.now() - latest.createdAt.getTime() < RESEND_COOLDOWN_MS) return;

    const token = randomBytes(TOKEN_BYTES).toString('base64url');
    await this.tokens.deleteForUser(user.id);
    await this.tokens.create({
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + TOKEN_TTL_MINUTES * 60_000),
    });
    const link = `${env.clientOrigin}/reset-password?token=${token}`;
    await this.mail.send({
      to: user.email,
      subject: 'Redefinir sua senha do VolleyIO',
      text:
        `Olá, ${user.name}!\n\nPara criar uma nova senha, abra o link abaixo (vale por ${TOKEN_TTL_MINUTES} minutos):\n` +
        `${link}\n\nSe você não pediu isso, ignore este e-mail: sua senha continua a mesma.`,
      html:
        `<p>Olá, <b>${user.name}</b>!</p>` +
        `<p>Para criar uma nova senha, clique no botão abaixo. O link vale por ${TOKEN_TTL_MINUTES} minutos.</p>` +
        `<p><a href="${link}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#ffd21f;color:#2a2340;font-weight:bold;text-decoration:none">Criar nova senha</a></p>` +
        `<p style="color:#666176">Se você não pediu isso, ignore este e-mail: sua senha continua a mesma.</p>`,
    });
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const record = await this.tokens.findByHash(hashToken(token));
    if (!record || !record.isUsable(new Date())) {
      throw new AppError(400, 'Link inválido ou expirado. Peça um novo e-mail de recuperação.');
    }
    await this.userService.setPassword(record.userId, password);
    await this.tokens.deleteForUser(record.userId);
  }
}
