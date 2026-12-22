import { createHash, randomBytes } from 'node:crypto';
import { prisma } from '../../database/connection.js';
import type { AuthUser } from './auth.schemas.js';

/** Decisão registrada em docs/plano-do-sistema.md (seção 6). */
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

// o banco guarda só o hash: quem ler a tabela não consegue usar as sessões
const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** Abre uma sessão e devolve o código que vai no cookie. */
export async function createSession(userId: number): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();

  // aproveita o login para limpar as sessões vencidas
  await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date(now) } } });
  await prisma.session.create({
    data: { userId, tokenHash: hashToken(token), expiresAt: new Date(now + SESSION_DURATION_MS) },
  });
  return token;
}

/** Usuário dono da sessão, com o perfil atual do banco, ou null se ela não vale mais. */
export async function findSessionUser(token: string): Promise<AuthUser | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token), expiresAt: { gt: new Date() } },
    select: { user: { select: { id: true, name: true, email: true, role: true } } },
  });
  return session?.user ?? null;
}

export async function deleteSession(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}
