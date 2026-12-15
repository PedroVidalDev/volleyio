import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

function readNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  const value = raw ? Number(raw) : Number.NaN;
  return Number.isFinite(value) ? value : fallback;
}

export const env = {
  port: readNumber('PORT', 2567),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
} as const;
