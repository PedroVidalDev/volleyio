import type { AuthTokenPayload } from '../auth/dtos/authToken.dto.js';

declare global {
  namespace Express {
    interface Request {
      /** Set by authenticateToken from a verified JWT. */
      user?: AuthTokenPayload;
    }
  }
}

export {};
