import { existsSync } from 'node:fs';
import path from 'node:path';

const TEST_DB_NAME = /^[a-z0-9_]+_test$/;

/** Barra qualquer operação de teste fora de um banco cujo nome termine em "_test". */
export function assertTestDatabaseName(name: string): void {
  if (!TEST_DB_NAME.test(name)) {
    throw new Error(`Operação abortada: "${name}" não é um banco de testes`);
  }
}

/**
 * Monta a conexão do banco de testes a partir de DATABASE_URL, trocando só o nome do banco:
 * portos_bar vira portos_bar_test. Assim, os testes nunca recebem a conexão do banco real.
 */
export function testDatabaseUrl(): string {
  // Fora do Docker, lê o .env da raiz do projeto; variáveis já definidas têm prioridade.
  const envFile = path.resolve(import.meta.dirname, '../../../.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL não definida');

  let url: URL;
  try {
    url = new URL(process.env.DATABASE_URL);
  } catch {
    // sem repetir o valor: ele contém a senha
    throw new Error('DATABASE_URL não é uma URL válida');
  }

  const name = url.pathname.slice(1);
  if (!name.endsWith('_test')) url.pathname = `/${name}_test`;
  assertTestDatabaseName(url.pathname.slice(1));
  return url.toString();
}
