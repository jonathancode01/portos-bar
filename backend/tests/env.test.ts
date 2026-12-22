import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { assertTestDatabaseName } from './setup/test-database.js';

const envModule = pathToFileURL(path.resolve(import.meta.dirname, '../src/config/env.ts')).href;

/** Carrega config/env.ts em outro processo, porque ele encerra o processo quando algo está errado. */
function loadEnv(variables: Record<string, string>) {
  const code = `const { env } = await import(${JSON.stringify(envModule)}); console.log(JSON.stringify(env));`;
  return spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '--eval', code], {
    cwd: path.resolve(import.meta.dirname, '..'),
    env: { ...process.env, ...variables },
    encoding: 'utf8',
  });
}

describe('Variáveis de ambiente', () => {
  it('aceita uma configuração válida', () => {
    const result = loadEnv({ PORT: '4000' });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(result.stdout).PORT, 4000);
  });

  it('impede a API de iniciar com valores inválidos, sem mostrar o valor', () => {
    const cases: [string, string][] = [
      ['JWT_SECRET', ''],
      ['JWT_SECRET', 'segredo-curto'],
      ['JWT_EXPIRES_IN', 'amanha'],
      ['DATABASE_URL', 'mysql://usuario:senha-secreta@servidor/banco'],
      ['PORT', '99999'],
    ];

    for (const [name, value] of cases) {
      const result = loadEnv({ [name]: value });
      assert.equal(result.status, 1, `${name}="${value}"`);
      assert.match(result.stderr, new RegExp(`- ${name}: `));
      if (value) assert.ok(!result.stderr.includes(value), `${name} apareceu na mensagem`);
    }
  });
});

describe('Proteção do banco real', () => {
  it('só aceita bancos com nome terminado em _test', () => {
    assert.doesNotThrow(() => assertTestDatabaseName('portos_bar_test'));
    for (const name of ['portos_bar', 'postgres', '', 'test', 'portos_bar_test_old']) {
      assert.throws(() => assertTestDatabaseName(name), /não é um banco de testes/);
    }
  });
});
