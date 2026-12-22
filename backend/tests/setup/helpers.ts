import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import bcrypt from 'bcrypt';
import { app } from '../../src/app.js';
import { prisma } from '../../src/database/connection.js';
import type { Role } from '../../src/generated/prisma/client.js';
import { createSession } from '../../src/modules/auth/session.service.js';
import { assertTestDatabaseName } from './test-database.js';

export const PASSWORD = 'senha-de-teste';

export interface ApiResponse {
  status: number;
  headers: Headers;
  // o formato varia por rota; cada teste confere o que espera
  body: any;
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Corpo enviado como está, sem converter para JSON. */
  rawBody?: string;
  /** Código da sessão, enviado no cookie. */
  session?: string;
  headers?: Record<string, string>;
}

let server: Server | undefined;

/** Sobe a API numa porta livre, conectada ao banco de testes. */
export async function startApi(): Promise<void> {
  const [row] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`;
  assertTestDatabaseName(row?.name ?? '');

  const started = app.listen(0);
  server = started;
  await new Promise<void>((resolve, reject) => {
    started.once('listening', resolve);
    started.once('error', reject);
  });
}

export async function stopApi(): Promise<void> {
  const running = server;
  if (running) {
    running.closeAllConnections();
    await new Promise<void>((resolve) => running.close(() => resolve()));
  }
  await prisma.$disconnect();
}

export async function request(path: string, options: RequestOptions = {}): Promise<ApiResponse> {
  if (!server) throw new Error('Chame startApi() antes');
  const { port } = server.address() as AddressInfo;

  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...options.headers };
  if (options.session) headers.Cookie = `portos_session=${options.session}`;
  const body = options.rawBody ?? (options.body === undefined ? undefined : JSON.stringify(options.body));

  const response = await fetch(`http://127.0.0.1:${port}${path}`, {
    method: options.method ?? 'GET',
    headers,
    ...(body === undefined ? {} : { body }),
  });
  const text = await response.text();

  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // resposta sem JSON, ex.: 204
  }
  return { status: response.status, headers: response.headers, body: parsed };
}

/** Esvazia a tabela de usuários, só depois de confirmar com o servidor que é o banco de testes. */
export async function resetUsers(): Promise<void> {
  const [row] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database()::text AS name`;
  assertTestDatabaseName(row?.name ?? '');
  await prisma.user.deleteMany();
}

export async function createUser(email: string, role: Role = 'USER') {
  // custo mínimo do bcrypt: aqui importa a velocidade, não a proteção
  const password = await bcrypt.hash(PASSWORD, 4);
  return prisma.user.create({ data: { name: 'Pessoa Fictícia', email, password, role } });
}

/** Abre uma sessão direto no banco, sem passar pelo login. */
export function sessionFor(user: { id: number }): Promise<string> {
  return createSession(user.id);
}

/** Código e atributos do cookie de sessão recebido na resposta. */
export function sessionCookie(response: ApiResponse): { value: string; attributes: string } {
  const cookie = response.headers.getSetCookie().find((item) => item.startsWith('portos_session='));
  if (!cookie) throw new Error('A resposta não trouxe o cookie de sessão');
  const [pair = '', ...attributes] = cookie.split('; ');
  return { value: pair.slice('portos_session='.length), attributes: attributes.join('; ') };
}
