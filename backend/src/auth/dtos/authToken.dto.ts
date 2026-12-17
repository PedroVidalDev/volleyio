import { z } from 'zod';

/** Claims carried by VolleyIO JWTs (`sub` is the user id, `ver` the user's session version). */
export const authTokenPayloadDto = z.object({
  sub: z.string(),
  name: z.string(),
  email: z.string(),
  ver: z.number().int().nonnegative(),
});
export type AuthTokenPayload = z.infer<typeof authTokenPayloadDto>;

/**
 * Claims of a guest JWT: an id made up for the session and the chosen name. Account tokens never
 * pass this schema (no `guest`), and guest tokens never pass the account one (no e-mail or version).
 */
export const guestTokenPayloadDto = z.object({
  sub: z.string(),
  name: z.string(),
  guest: z.literal(true),
});
export type GuestTokenPayload = z.infer<typeof guestTokenPayloadDto>;
