import type { RequestHandler } from 'express';

const READ_ONLY = ['GET', 'HEAD', 'OPTIONS'];

/** Recusa alterações pedidas por páginas de outro endereço, já que o navegador envia o cookie sozinho. */
export function requireOrigin(allowed: string): RequestHandler {
  return (req, res, next) => {
    const { origin } = req.headers;
    // sem Origin, o pedido não veio de uma página (ex.: linha de comando)
    if (origin !== undefined && origin !== allowed && !READ_ONLY.includes(req.method)) {
      res.status(403).json({ message: 'Origem não permitida' });
      return;
    }
    next();
  };
}
