import { z } from 'zod';

export const loginDto = z.object({
  email: z.email('E-mail inválido.').trim().toLowerCase(),
  password: z.string().min(1, 'Informe a senha.'),
});
export type LoginDto = z.infer<typeof loginDto>;
