import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { request, startApi, stopApi } from './setup/helpers.js';

before(startApi);
after(stopApi);

describe('API', () => {
  it('responde em /health', async () => {
    const response = await request('/health');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, { status: 'ok' });
  });

  it('envia cabeçalhos de segurança e não revela o Express', async () => {
    const { headers } = await request('/health');

    assert.equal(headers.get('x-content-type-options'), 'nosniff');
    assert.equal(headers.get('x-powered-by'), null);
  });

  it('libera no CORS só o endereço do site', async () => {
    const { headers } = await request('/health', { headers: { Origin: 'https://outro-site.test' } });

    assert.equal(headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.equal(headers.get('access-control-allow-credentials'), 'true');
  });

  it('responde 404 para rota inexistente', async () => {
    assert.equal((await request('/nao-existe')).status, 404);
  });

  it('responde 400 para JSON malformado, sem detalhes internos', async () => {
    const response = await request('/auth/login', { method: 'POST', rawBody: '{ruim' });

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { message: 'Requisição inválida' });
  });
});
