import { existsSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'prisma/config';

// Fora do Docker, lê o .env da raiz do projeto. No Docker, as variáveis vêm do docker-compose.
const envFile = path.resolve(import.meta.dirname, '..', '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // "prisma generate" não usa o banco e funciona sem a variável
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
