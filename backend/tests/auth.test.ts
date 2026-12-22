import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../src/database/connection.js';
import { createUser, PASSWORD, request, resetUsers, startApi, stopApi } from './setup/helpers.js';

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
  it('devolve token e usuário, sem a senha', async () => {
    const user = await createUser(valid.email, 'ADMIN');
    const response = await login({ email: valid.email, password: PASSWORD });

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.user, { id: user.id, name: user.name, email: user.email, role: 'ADMIN' });

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    assert.equal(payload.id, user.id);
    assert.equal(payload.role, 'ADMIN');
    assert.equal((payload.exp ?? 0) - (payload.iat ?? 0), 3600);
  });

  it('dá a mesma resposta para senha errada e email inexistente', async () => {
    await createUser(valid.email);
    const wrongPassword = await login({ email: valid.email, password: 'errada' });
    const unknownEmail = await login({ email: 'ninguem@exemplo.test', password: PASSWORD });

    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(wrongPassword.body, { error: 'Credenciais inválidas' });
    assert.deepEqual(unknownEmail.body, wrongPassword.body);
  });

  it('recusa campos faltando ou de outro tipo', async () => {
    for (const body of [{}, { email: valid.email }, { email: { contains: '@' }, password: PASSWORD }]) {
      assert.equal((await login(body)).status, 400);
    }
  });
});
