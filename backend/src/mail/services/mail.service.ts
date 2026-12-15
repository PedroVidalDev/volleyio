import nodemailer, { type Transporter } from 'nodemailer';
import { injectable } from 'tsyringe';

import { env } from '../../config/env.js';
import type { MailMessage } from '../types.js';

/** Sends e-mail through SMTP. Without SMTP settings it prints the message in development. */
@injectable()
export class MailService {
  private readonly transporter: Transporter | undefined = env.smtp
    ? nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.secure,
        auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      })
    : undefined;

  async send(message: MailMessage): Promise<void> {
    if (this.transporter) {
      await this.transporter.sendMail({ from: env.mailFrom, ...message });
      return;
    }
    if (env.isProduction) {
      console.error(`[mail] SMTP is not configured: e-mail "${message.subject}" was not sent.`);
      return;
    }
    console.info(
      `[mail] SMTP is not configured, printing instead.\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`,
    );
  }
}
