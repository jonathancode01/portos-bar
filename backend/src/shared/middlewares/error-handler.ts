import type { ErrorRequestHandler } from 'express';
import { AppError } from '../errors/app-error.js';

/** Erros do próprio Express que indicam pedido malformado, ex.: JSON inválido no corpo. */
function clientErrorStatus(err: unknown): number | undefined {
  if (!(err instanceof Error) || !('status' in err) || !('expose' in err)) return undefined;
  return err.expose === true && typeof err.status === 'number' ? err.status : undefined;
}

export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  const status = clientErrorStatus(err);
  if (status) {
    res.status(status).json({ message: 'Requisição inválida' });
    return;
  }

  console.error(err);
  res.status(500).json({ message: 'Erro interno do servidor' });
};
