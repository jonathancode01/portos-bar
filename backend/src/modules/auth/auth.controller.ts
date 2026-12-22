import type { Request, Response } from 'express';
import { AppError } from '../../shared/errors/app-error.js';
import { parse } from '../../shared/validation/parse.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import { loginUser, registerUser } from './auth.service.js';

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
    res.json(await loginUser(parse(loginSchema, req.body)));
  } catch (error) {
    sendError(res, error, 'Erro no login');
  }
}
