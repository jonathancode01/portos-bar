import type { Request, Response } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import { parse } from '../../shared/validation/parse.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { loginUser, registerUser } from './auth.service.js';
import { clearSessionCookie, readSessionToken, setSessionCookie } from './session.cookie.js';
import { createSession, deleteSession } from './session.service.js';

// o frontend lê a mensagem no campo "error" nas rotas de autenticação
function sendError(res: Response, error: unknown, fallback: string): void {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ error: fallback });
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    await registerUser(parse(registerSchema, req.body));
    res.status(201).json({ message: 'Usuário criado com sucesso' });
  } catch (error) {
    sendError(res, error, 'Erro ao criar usuário');
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const user = await loginUser(parse(loginSchema, req.body));

    // entrar de novo no mesmo navegador substitui a sessão anterior
    const previous = readSessionToken(req);
    if (previous) await deleteSession(previous);

    setSessionCookie(res, await createSession(user.id));
    res.json({ user });
  } catch (error) {
    sendError(res, error, 'Erro no login');
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  try {
    const token = readSessionToken(req);
    if (token) await deleteSession(token);
    clearSessionCookie(res);
    res.status(204).send();
  } catch (error) {
    sendError(res, error, 'Erro ao sair');
  }
}

/** Quem está logado; o site consulta ao abrir. */
export function me(req: Request, res: Response): void {
  res.json({ user: req.user });
}
