import type { RequestHandler } from 'express';
import { readSessionToken } from './session.cookie.js';
import { findSessionUser } from './session.service.js';

/** Exige uma sessão válida no cookie. */
export const authMiddleware: RequestHandler = async (req, res, next) => {
  const token = readSessionToken(req);
  const user = token ? await findSessionUser(token) : null;

  if (!user) {
    res.status(401).json({ message: 'Faça login para continuar' });
    return;
  }

  req.user = user;
  next();
};
