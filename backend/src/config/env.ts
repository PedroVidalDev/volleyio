import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

function readNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(value) ? value : fallback;
}

function readRequired(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}: copy backend/.env.example to backend/.env.`);
  return value;
}

/** SMTP settings, or undefined when SMTP_HOST is not set (e-mails are then printed in dev). */
function readSmtp() {
  const host = process.env.SMTP_HOST;
  if (!host) return undefined;
  return {
    host,
    port: readNumber('SMTP_PORT', 587),
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  };
}

export const env = {
  port: readNumber('PORT', 2567),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  jwtSecret: readRequired('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  isProduction: process.env.NODE_ENV === 'production',
  smtp: readSmtp(),
  mailFrom: process.env.MAIL_FROM ?? 'VolleyIO <no-reply@volleyio.local>',
} as const;
