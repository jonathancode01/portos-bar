import { existsSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';

// Fora do Docker, lê o .env da raiz do projeto. No Docker, as variáveis vêm do docker-compose.
const envFile = path.resolve(import.meta.dirname, '../../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  JWT_SECRET: z.string({ error: 'não definido' }).min(32, 'precisa ter pelo menos 32 caracteres'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^[1-9]\d*[smhd]$/, 'use um número seguido de s, m, h ou d (ex.: 1d)')
    .default('1d'),
  DATABASE_URL: z
    .string({ error: 'não definida' })
    .regex(/^postgres(ql)?:\/\//, 'precisa começar com postgresql://'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // mostra só o nome da variável e o motivo, nunca o valor
  console.error('Configuração inválida no .env:');
  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = result.data;
