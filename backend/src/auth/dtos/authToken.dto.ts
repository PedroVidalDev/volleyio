import { z } from 'zod';

/** Claims carried by VolleyIO JWTs (`sub` is the user id). */
export const authTokenPayloadDto = z.object({
  sub: z.string(),
  name: z.string(),
  email: z.string(),
});
export type AuthTokenPayload = z.infer<typeof authTokenPayloadDto>;
