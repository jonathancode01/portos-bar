import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { authUserSchema } from './auth.schemas.js';

/** Exige um token válido no cabeçalho "Authorization: Bearer <token>". */
export const authMiddleware: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({ message: 'Token não fornecido' });
    return;
  }

  const [scheme, token, ...rest] = authHeader.split(' ');

  if (!token || rest.length > 0 || scheme?.toLowerCase() !== 'bearer') {
    res.status(401).json({ message: 'Token mal formatado' });
    return;
  }

  try {
    req.user = authUserSchema.parse(jwt.verify(token, env.JWT_SECRET));
  } catch {
    res.status(401).json({ message: 'Token inválido ou expirado' });
    return;
  }

  next();
};
