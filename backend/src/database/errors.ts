import { Prisma } from '../generated/prisma/client.js';

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** Valor repetido num campo único, ex.: email. */
export const isUniqueViolation = (error: unknown): boolean => hasCode(error, 'P2002');

/** O registro a alterar ou remover não existe. */
export const isNotFound = (error: unknown): boolean => hasCode(error, 'P2025');
