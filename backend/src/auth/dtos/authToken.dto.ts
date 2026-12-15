import { z } from 'zod';

/** Claims carried by VolleyIO JWTs (`sub` is the user id, `ver` the user's session version). */
export const authTokenPayloadDto = z.object({
  sub: z.string(),
  name: z.string(),
  email: z.string(),
  ver: z.number().int().nonnegative(),
});
export type AuthTokenPayload = z.infer<typeof authTokenPayloadDto>;
