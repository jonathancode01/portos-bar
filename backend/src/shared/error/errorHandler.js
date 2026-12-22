import { AppError } from './AppError.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // erros do próprio Express, ex.: JSON inválido no corpo
  if (err.expose && err.status) {
    return res.status(err.status).json({ message: 'Requisição inválida' });
  }

  console.error(err);
  return res.status(500).json({ message: 'Erro interno do servidor' });
}
