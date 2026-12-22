/**
 * Carregado com --import antes de cada arquivo de teste, para a aplicação
 * já ler o ambiente apontando para o banco de testes.
 */
import { testDatabaseUrl } from './test-database.js';

try {
  process.env.DATABASE_URL = testDatabaseUrl();
  process.env.NODE_ENV = 'test';
} catch (error) {
  console.error(`[testes] ${(error as Error).message}`);
  process.exit(1);
}
