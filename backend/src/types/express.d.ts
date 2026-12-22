import type { AuthUser } from '../modules/auth/auth.schemas.js';

declare global {
  namespace Express {
    interface Request {
      /** Preenchido por authMiddleware. */
      user?: AuthUser;
    }
  }
}
