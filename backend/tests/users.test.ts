import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import jwt from 'jsonwebtoken';
import { prisma } from '../src/database/connection.js';
import { createUser, PASSWORD, request, resetUsers, signToken, startApi, stopApi, tokenFor } from './setup/helpers.js';

let admin: Awaited<ReturnType<typeof createUser>>;
let token: string;

before(startApi);
beforeEach(async () => {
  await resetUsers();
  admin = await createUser('admin@exemplo.test', 'ADMIN');
  token = tokenFor(admin);
});
after(stopApi);

const newUser = { name: 'Bia', email: 'bia@exemplo.test', password: PASSWORD };

describe('Acesso a /users', () => {
  const routes: [string, string][] = [
    ['GET', '/users'],
    ['POST', '/users'],
    ['PUT', '/users/1'],
    ['DELETE', '/users/1'],
  ];

  for (const [method, path] of routes) {
    it(`${method} exige login e perfil ADMIN`, async () => {
      const user = await createUser('comum@exemplo.test');

      assert.equal((await request(path, { method })).status, 401);
      assert.equal((await request(path, { method, token: tokenFor(user) })).status, 403);
    });
  }

  it('recusa tokens inválidos', async () => {
    const payload = { id: admin.id, email: admin.email, role: 'ADMIN' };
    const tokens: Record<string, string> = {
      'texto qualquer': 'abc',
      'assinado com outro segredo': jwt.sign(payload, 'outro-segredo-qualquer-com-32-caracteres'),
      'sem assinatura': jwt.sign(payload, '', { algorithm: 'none' }),
      expirado: signToken(payload, { expiresIn: -10 }),
      'sem perfil': signToken({ id: admin.id, email: admin.email }),
      'com perfil desconhecido': signToken({ ...payload, role: 'CHEFE' }),
    };

    for (const [title, value] of Object.entries(tokens)) {
      assert.equal((await request('/users', { token: value })).status, 401, title);
    }
  });

  it('recusa cabeçalho fora do formato Bearer', async () => {
    for (const Authorization of [token, `Basic ${token}`, 'Bearer', `Bearer ${token} extra`]) {
      assert.equal((await request('/users', { headers: { Authorization } })).status, 401);
    }
  });
});

describe('CRUD de /users', () => {
  it('lista os usuários sem o hash da senha', async () => {
    const response = await request('/users', { token });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert.deepEqual(Object.keys(response.body[0]).sort(), ['createdAt', 'email', 'id', 'name', 'role', 'updatedAt']);
  });

  it('cria usuário como USER por padrão, sem devolver a senha', async () => {
    const response = await request('/users', { method: 'POST', token, body: newUser });

    assert.equal(response.status, 201);
    assert.equal(response.body.role, 'USER');
    assert.ok(!('password' in response.body));
  });

  it('permite ao ADMIN criar outro ADMIN', async () => {
    const response = await request('/users', { method: 'POST', token, body: { ...newUser, role: 'ADMIN' } });

    assert.equal(response.status, 201);
    assert.equal(response.body.role, 'ADMIN');
  });

  it('recusa dados inválidos ao criar', async () => {
    const cases: [unknown, string][] = [
      [{ ...newUser, email: admin.email }, 'Email já cadastrado'],
      [{ name: 'Bia' }, 'Informe o email. Informe a senha'],
      [{ ...newUser, role: 'CHEFE' }, 'Perfil inválido. Use: ADMIN ou USER'],
    ];

    for (const [body, message] of cases) {
      const response = await request('/users', { method: 'POST', token, body });
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { message });
    }
  });

  it('atualiza só os campos enviados e ignora o id do corpo', async () => {
    const user = await createUser('bia@exemplo.test');
    const response = await request(`/users/${user.id}`, { method: 'PUT', token, body: { name: 'Beatriz', id: 999 } });

    assert.equal(response.status, 200);
    assert.equal(response.body.id, user.id);
    assert.equal(response.body.name, 'Beatriz');

    const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.equal(saved.password, user.password);
    assert.equal(saved.email, user.email);
  });

  it('troca a senha: a nova entra e a antiga não', async () => {
    const user = await createUser('bia@exemplo.test');
    await request(`/users/${user.id}`, { method: 'PUT', token, body: { password: 'senha-nova' } });

    const login = (password: string) =>
      request('/auth/login', { method: 'POST', body: { email: user.email, password } });
    assert.equal((await login('senha-nova')).status, 200);
    assert.equal((await login(PASSWORD)).status, 401);
  });

  it('recusa atualização vazia ou com email de outra pessoa', async () => {
    const user = await createUser('bia@exemplo.test');
    const update = (body: unknown) => request(`/users/${user.id}`, { method: 'PUT', token, body });

    assert.deepEqual((await update({})).body, { message: 'Nenhum campo para atualizar' });
    assert.deepEqual((await update({ email: admin.email })).body, { message: 'Email já cadastrado' });
  });

  it('remove o usuário', async () => {
    const user = await createUser('bia@exemplo.test');

    assert.equal((await request(`/users/${user.id}`, { method: 'DELETE', token })).status, 204);
    assert.equal(await prisma.user.count({ where: { id: user.id } }), 0);
  });

  it('responde 404 para id inexistente e 400 para id inválido', async () => {
    for (const method of ['PUT', 'DELETE']) {
      const send = (id: string) => request(`/users/${id}`, { method, token, body: { name: 'X' } });

      assert.equal((await send('2147483647')).status, 404);
      for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
        assert.equal((await send(id)).status, 400, `${method} ${id}`);
      }
    }
  });
});
