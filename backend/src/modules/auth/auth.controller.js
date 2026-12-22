import { AppError } from '../../shared/error/AppError.js';
import { registerUser, loginUser } from './auth.service.js';

// o frontend lê a mensagem no campo "error" nas rotas de autenticação
function sendError(res, error, fallback) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  return res.status(500).json({ error: fallback });
}

export async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    await registerUser({ name, email, password });
    return res.status(201).json({ message: 'Usuário criado com sucesso' });
  } catch (error) {
    return sendError(res, error, 'Erro ao criar usuário');
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body;
    return res.json(await loginUser({ email, password }));
  } catch (error) {
    return sendError(res, error, 'Erro no login');
  }
}
