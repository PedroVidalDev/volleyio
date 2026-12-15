import { z } from 'zod';

import { emailSchema } from '../../user/dtos/userCreate.dto.js';

export const passwordForgotDto = z.object({ email: emailSchema });
export type PasswordForgotDto = z.infer<typeof passwordForgotDto>;
