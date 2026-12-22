/** Cria o banco de testes, se preciso, e aplica as migrations. Roda sozinho antes de "npm test". */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { testDatabaseUrl } from './test-database.js';

const backendDir = path.resolve(import.meta.dirname, '../..');
const prismaCli = path.join(backendDir, 'node_modules/prisma/build/index.js');

let url: string;
try {
  url = testDatabaseUrl();
} catch (error) {
  console.error(`[testes] ${(error as Error).message}`);
  process.exit(1);
}

// "migrate deploy" cria o banco quando ele não existe e nunca apaga dados
const result = spawnSync(process.execPath, [prismaCli, 'migrate', 'deploy'], {
  cwd: backendDir,
  env: { ...process.env, DATABASE_URL: url },
  encoding: 'utf8',
});

if (result.status !== 0) {
  console.error('[testes] Não foi possível preparar o banco de testes. Ele está no ar?');
  console.error(result.stderr || result.error?.message);
  process.exit(1);
}

console.log(`[testes] Banco "${new URL(url).pathname.slice(1)}" pronto`);
