import { PrismaClient } from '@prisma/client';
import { env } from '../config/env.js';

/** Conexão única com o banco, compartilhada por toda a API. */
export const prisma = new PrismaClient({ datasourceUrl: env.DATABASE_URL });
