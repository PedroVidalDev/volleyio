import { z } from 'zod';

export const friendRequestDto = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'O código de amigo tem 6 dígitos.'),
});
export type FriendRequestDto = z.infer<typeof friendRequestDto>;
