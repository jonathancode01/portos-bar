import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import bcrypt from 'bcrypt';
import { prisma } from '../src/database/connection.js';
import {
  createUser,
  PASSWORD,
  request,
  resetUsers,
  sessionCookie,
  sessionFor,
  startApi,
  stopApi,
} from './setup/helpers.js';

before(startApi);
beforeEach(resetUsers);
after(stopApi);

const register = (body: unknown) => request('/auth/register', { method: 'POST', body });
const login = (body: unknown) => request('/auth/login', { method: 'POST', body });

const valid = { name: 'Ana', email: 'ana@exemplo.test', password: PASSWORD };

describe('POST /auth/register', () => {
  it('cria a conta e guarda só o hash da senha', async () => {
    const response = await register(valid);

    assert.equal(response.status, 201);
    assert.deepEqual(response.body, { message: 'Usuário criado com sucesso' });

    const user = await prisma.user.findUniqueOrThrow({ where: { email: valid.email } });
    assert.equal(user.name, 'Ana');
    assert.notEqual(user.password, PASSWORD);
    assert.ok(await bcrypt.compare(PASSWORD, user.password));
  });

  it('nunca cria ADMIN, mesmo que o perfil seja enviado', async () => {
    assert.equal((await register({ ...valid, role: 'ADMIN' })).status, 201);

    const user = await prisma.user.findUniqueOrThrow({ where: { email: valid.email } });
    assert.equal(user.role, 'USER');
  });

  it('recusa email já cadastrado', async () => {
    await register(valid);
    const response = await register(valid);

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: 'Email já cadastrado' });
  });

  it('aceita só um de dois cadastros simultâneos com o mesmo email', async () => {
    const responses = await Promise.all([register(valid), register(valid)]);

    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 400]);
    assert.equal(await prisma.user.count(), 1);
  });

  const invalid: [string, unknown, string][] = [
    ['corpo vazio', {}, 'Informe o nome. Informe o email. Informe a senha'],
    ['nome em branco', { ...valid, name: '   ' }, 'Informe o nome'],
    ['email inválido', { ...valid, email: 'sem-arroba' }, 'Email inválido'],
    ['senha em branco', { ...valid, password: '   ' }, 'Informe a senha'],
    // 37 letras "é" ocupam 74 bytes: o limite é em bytes, não em letras
    ['senha acima de 72 bytes', { ...valid, password: 'é'.repeat(37) }, 'A senha pode ter no máximo 72 bytes'],
  ];

  for (const [title, body, error] of invalid) {
    it(`recusa ${title}`, async () => {
      const response = await register(body);

      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error });
      assert.equal(await prisma.user.count(), 0);
    });
  }
});

describe('POST /auth/login', () => {
  it('abre a sessão num cookie protegido e devolve o usuário, sem a senha', async () => {
    const user = await createUser(valid.email, 'ADMIN');
    const response = await login({ email: valid.email, password: PASSWORD });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      user: { id: user.id, name: user.name, email: user.email, role: 'ADMIN' },
    });

    const { attributes } = sessionCookie(response);
    assert.match(attributes, /HttpOnly/);
    assert.match(attributes, /SameSite=Lax/);
    assert.match(attributes, /Max-Age=604800/); // 7 dias
  });

  it('guarda no banco só o hash da sessão, com validade de 7 dias', async () => {
    const user = await createUser(valid.email);
    const { value } = sessionCookie(await login({ email: valid.email, password: PASSWORD }));

    const session = await prisma.session.findFirstOrThrow({ where: { userId: user.id } });
    assert.notEqual(session.tokenHash, value);
    assert.equal(session.tokenHash, createHash('sha256').update(value).digest('hex'));
    const days = (session.expiresAt.getTime() - Date.now()) / 86_400_000;
    assert.ok(days > 6.99 && days <= 7, `${days} dias`);
  });

  it('entrar de novo no mesmo navegador encerra a sessão anterior', async () => {
    const user = await createUser(valid.email);
    const old = await sessionFor(user);
    const response = await request('/auth/login', {
      method: 'POST',
      session: old,
      body: { email: valid.email, password: PASSWORD },
    });

    assert.equal((await request('/auth/me', { session: old })).status, 401);
    assert.equal((await request('/auth/me', { session: sessionCookie(response).value })).status, 200);
  });

  it('apaga as sessões vencidas', async () => {
    const user = await createUser(valid.email);
    await sessionFor(user);
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    await login({ email: valid.email, password: PASSWORD });

    assert.equal(await prisma.session.count(), 1);
  });

  it('dá a mesma resposta para senha errada e email inexistente', async () => {
    await createUser(valid.email);
    const wrongPassword = await login({ email: valid.email, password: 'errada' });
    const unknownEmail = await login({ email: 'ninguem@exemplo.test', password: PASSWORD });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(wrongPassword.body, { error: 'Credenciais inválidas' });
    assert.deepEqual(unknownEmail.body, wrongPassword.body);
    assert.equal(await prisma.session.count(), 0);
  });

  it('recusa campos faltando ou de outro tipo', async () => {
    for (const body of [{}, { email: valid.email }, { email: { contains: '@' }, password: PASSWORD }]) {
      assert.equal((await login(body)).status, 400);
    }
  });
});

describe('GET /auth/me', () => {
  it('devolve o usuário da sessão, sem a senha', async () => {
    const user = await createUser(valid.email);
    const response = await request('/auth/me', { session: await sessionFor(user) });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body, {
      user: { id: user.id, name: user.name, email: user.email, role: 'USER' },
    });
  });

  it('recusa quem não tem sessão', async () => {
    assert.equal((await request('/auth/me')).status, 401);
  });
});

describe('POST /auth/logout', () => {
  it('encerra só a sessão atual, que deixa de valer mesmo se copiada', async () => {
    const user = await createUser(valid.email);
    const [current, other] = [await sessionFor(user), await sessionFor(user)];
    const response = await request('/auth/logout', { method: 'POST', session: current });

    assert.equal(response.status, 204);
    assert.equal(sessionCookie(response).value, '');
    assert.equal((await request('/auth/me', { session: current })).status, 401);
    assert.equal((await request('/auth/me', { session: other })).status, 200);
  });

  it('não falha sem sessão', async () => {
    assert.equal((await request('/auth/logout', { method: 'POST' })).status, 204);
  });
});

describe('Pedidos de outros sites', () => {
  it('são recusados quando alteram algo', async () => {
    const session = await sessionFor(await createUser(valid.email));
    const send = (Origin: string) => request('/auth/logout', { method: 'POST', session, headers: { Origin } });

    for (const origin of ['https://outro-site.test', 'http://localhost:9999', 'null']) {
      assert.equal((await send(origin)).status, 403, origin);
    }
    assert.equal((await request('/auth/me', { session })).status, 200);
    assert.equal((await send('http://localhost:5173')).status, 204);
  });
});
