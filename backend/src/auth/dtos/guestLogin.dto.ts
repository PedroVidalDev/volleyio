import { z } from 'zod';

import { nicknameSchema } from '../../user/dtos/userCreate.dto.js';

/** A guest only picks the name shown in game (same rules as an account nickname). */
export const guestLoginDto = z.object({ name: nicknameSchema });
export type GuestLoginDto = z.infer<typeof guestLoginDto>;
