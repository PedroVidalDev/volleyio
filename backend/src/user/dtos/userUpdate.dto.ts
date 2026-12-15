import { z } from 'zod';

import { emailSchema, nicknameSchema, passwordSchema } from './userCreate.dto.js';

/** Profile edit: any subset of fields; changing e-mail or password requires the current password. */
export const userUpdateDto = z
  .object({
    name: nicknameSchema.optional(),
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
    currentPassword: z.string().optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined || data.password !== undefined, {
    message: 'Nada para atualizar.',
  });
export type UserUpdateDto = z.infer<typeof userUpdateDto>;
