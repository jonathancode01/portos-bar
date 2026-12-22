import type { Role } from '../../generated/prisma/client.js';
import type { RequestHandler } from 'express';

/** Libera a rota só para os perfis informados. Use depois de authMiddleware. */
export function authorizeRoles(...roles: Role[]): RequestHandler {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Acesso negado' });
      return;
    }
    next();
  };
}
