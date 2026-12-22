import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { prisma } from '../src/database/connection.js';
import { createUser, PASSWORD, request, resetUsers, sessionFor, startApi, stopApi } from './setup/helpers.js';

let admin: Awaited<ReturnType<typeof createUser>>;
let session: string;

before(startApi);
beforeEach(async () => {
  await resetUsers();
  admin = await createUser('admin@exemplo.test', 'ADMIN');
  session = await sessionFor(admin);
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
      assert.equal((await request(path, { method, session: await sessionFor(user) })).status, 403);
    });
  }

  it('recusa sessões inválidas', async () => {
    const { tokenHash } = await prisma.session.findFirstOrThrow();
    const expired = await sessionFor(admin);
    // vence depois de criada: abrir outra sessão apagaria as vencidas e esconderia o erro
    await prisma.session.updateMany({
      where: { tokenHash: { not: tokenHash } },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const sessions: Record<string, string> = {
      vencida: expired,
      inventada: 'abc',
      'com um caractere a mais': `${session}x`,
      'hash copiado do banco': tokenHash,
    };
    for (const [title, value] of Object.entries(sessions)) {
      assert.equal((await request('/users', { session: value })).status, 401, title);
    }
    assert.equal(await prisma.session.count(), 2); // a vencida ainda está no banco
    assert.equal((await request('/users', { session })).status, 200);
  });

  it('não aceita mais o token antigo no cabeçalho', async () => {
    const headers = { Authorization: `Bearer ${session}` };
    assert.equal((await request('/users', { headers })).status, 401);
  });

  it('perder o perfil ou a conta vale na hora, sem novo login', async () => {
    await prisma.user.update({ where: { id: admin.id }, data: { role: 'USER' } });
    assert.equal((await request('/users', { session })).status, 403);

    await prisma.user.delete({ where: { id: admin.id } });
    assert.equal((await request('/users', { session })).status, 401);
  });
});

describe('CRUD de /users', () => {
  it('lista os usuários sem o hash da senha', async () => {
    const response = await request('/users', { session });

    assert.equal(response.status, 200);
    assert.equal(response.body.length, 1);
    assert.deepEqual(Object.keys(response.body[0]).sort(), ['createdAt', 'email', 'id', 'name', 'role', 'updatedAt']);
  });

  it('cria usuário como USER por padrão, sem devolver a senha', async () => {
    const response = await request('/users', { method: 'POST', session, body: newUser });

    assert.equal(response.status, 201);
    assert.equal(response.body.role, 'USER');
    assert.ok(!('password' in response.body));
  });

  it('permite ao ADMIN criar outro ADMIN', async () => {
    const response = await request('/users', { method: 'POST', session, body: { ...newUser, role: 'ADMIN' } });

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
      const response = await request('/users', { method: 'POST', session, body });
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { message });
    }
  });

  it('atualiza só os campos enviados e ignora o id do corpo', async () => {
    const user = await createUser('bia@exemplo.test');
    const response = await request(`/users/${user.id}`, { method: 'PUT', session, body: { name: 'Beatriz', id: 999 } });

    assert.equal(response.status, 200);
    assert.equal(response.body.id, user.id);
    assert.equal(response.body.name, 'Beatriz');

    const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.equal(saved.password, user.password);
    assert.equal(saved.email, user.email);
  });

  it('troca a senha: a nova entra e a antiga não', async () => {
    const user = await createUser('bia@exemplo.test');
    await request(`/users/${user.id}`, { method: 'PUT', session, body: { password: 'senha-nova' } });

    const login = (password: string) =>
      request('/auth/login', { method: 'POST', body: { email: user.email, password } });
    assert.equal((await login('senha-nova')).status, 200);
    assert.equal((await login(PASSWORD)).status, 401);
  });

  it('trocar a senha encerra os logins da pessoa; trocar o nome, não', async () => {
    const user = await createUser('bia@exemplo.test');
    const theirs = await sessionFor(user);
    const update = (body: unknown) => request(`/users/${user.id}`, { method: 'PUT', session, body });

    await update({ name: 'Beatriz' });
    assert.equal((await request('/auth/me', { session: theirs })).status, 200);
    await update({ password: 'senha-nova' });
    assert.equal((await request('/auth/me', { session: theirs })).status, 401);
    assert.equal((await request('/auth/me', { session })).status, 200);
  });

  it('não promove cliente a ADMIN, nem junto com outros campos', async () => {
    const user = await createUser('bia@exemplo.test');

    for (const body of [{ role: 'ADMIN' }, { name: 'Beatriz', role: 'ADMIN' }]) {
      const response = await request(`/users/${user.id}`, { method: 'PUT', session, body });
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { message: 'O perfil não pode ser alterado' });
    }
    const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    assert.equal(saved.role, 'USER');
    assert.equal(saved.name, user.name);
  });

  it('recusa atualização vazia ou com email de outra pessoa', async () => {
    const user = await createUser('bia@exemplo.test');
    const update = (body: unknown) => request(`/users/${user.id}`, { method: 'PUT', session, body });

    assert.deepEqual((await update({})).body, { message: 'Nenhum campo para atualizar' });
    assert.deepEqual((await update({ email: admin.email })).body, { message: 'Email já cadastrado' });
  });

  it('remove o usuário', async () => {
    const user = await createUser('bia@exemplo.test');

    assert.equal((await request(`/users/${user.id}`, { method: 'DELETE', session })).status, 204);
    assert.equal(await prisma.user.count({ where: { id: user.id } }), 0);
  });

  it('responde 404 para id inexistente e 400 para id inválido', async () => {
    for (const method of ['PUT', 'DELETE']) {
      const send = (id: string) => request(`/users/${id}`, { method, session, body: { name: 'X' } });

      assert.equal((await send('2147483647')).status, 404);
      for (const id of ['abc', '0', '-1', '1.5', '2147483648']) {
        assert.equal((await send(id)).status, 400, `${method} ${id}`);
      }
    }
  });
});
