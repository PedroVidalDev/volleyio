import { z } from 'zod';

import { passwordSchema } from '../../user/dtos/userCreate.dto.js';

export const passwordResetDto = z.object({
  token: z.string().trim().min(20, 'Link inválido.').max(200, 'Link inválido.'),
  password: passwordSchema,
});
export type PasswordResetDto = z.infer<typeof passwordResetDto>;
