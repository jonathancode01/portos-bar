import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../config/env.js';
import { SESSION_DURATION_MS } from './session.service.js';

const COOKIE_NAME = 'portos_session';

const options: CookieOptions = {
  httpOnly: true, // o JavaScript da página não lê
  sameSite: 'lax', // não acompanha envios vindos de outros sites
  secure: env.NODE_ENV === 'production', // em produção, só por HTTPS
  path: '/',
};

export function readSessionToken(req: Request): string | undefined {
  const value: unknown = req.cookies?.[COOKIE_NAME];
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, { ...options, maxAge: SESSION_DURATION_MS });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, options);
}
