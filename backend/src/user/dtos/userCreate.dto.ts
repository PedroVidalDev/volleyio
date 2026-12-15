import { z } from 'zod';

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 16;
export const PASSWORD_MIN_LENGTH = 6;

export const nicknameSchema = z
  .string()
  .trim()
  .min(NAME_MIN_LENGTH, `O nome precisa ter pelo menos ${NAME_MIN_LENGTH} caracteres.`)
  .max(NAME_MAX_LENGTH, `O nome pode ter no máximo ${NAME_MAX_LENGTH} caracteres.`)
  .regex(/^[\p{L}\p{N} _.-]+$/u, 'Use apenas letras, números, espaço, ponto, _ ou -.');
export const emailSchema = z.email('E-mail inválido.').trim().toLowerCase();
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`)
  .max(72, 'A senha pode ter no máximo 72 caracteres.');

export const userCreateDto = z.object({ name: nicknameSchema, email: emailSchema, password: passwordSchema });
export type UserCreateDto = z.infer<typeof userCreateDto>;
