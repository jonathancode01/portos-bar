import type { Prisma } from '../../generated/prisma/client.js';
import bcrypt from 'bcrypt';
import { prisma } from '../../database/connection.js';
import { isNotFound, isUniqueViolation } from '../../database/errors.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { CreateUserInput, UpdateUserInput } from './users.schemas.js';

// nunca devolve o hash da senha
const publicFields = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

function translateError(error: unknown): unknown {
  if (isUniqueViolation(error)) return new AppError('Email já cadastrado', 400);
  if (isNotFound(error)) return new AppError('Usuário não encontrado', 404);
  return error;
}

export function listUsers() {
  return prisma.user.findMany({ select: publicFields, orderBy: { id: 'asc' } });
}

export async function createUser({ password, ...data }: CreateUserInput) {
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    return await prisma.user.create({
      data: { ...data, password: hashedPassword },
      select: publicFields,
    });
  } catch (error) {
    throw translateError(error);
  }
}

export async function updateUser(id: number, { name, email, password }: UpdateUserInput) {
  const changes: Prisma.UserUpdateInput = {};
  if (name !== undefined) changes.name = name;
  if (email !== undefined) changes.email = email;
  if (password !== undefined) {
    changes.password = await bcrypt.hash(password, 10);
    changes.sessions = { deleteMany: {} }; // senha nova encerra os logins abertos
  }

  try {
    return await prisma.user.update({ where: { id }, data: changes, select: publicFields });
  } catch (error) {
    throw translateError(error);
  }
}

export async function deleteUser(id: number): Promise<void> {
  try {
    await prisma.user.delete({ where: { id }, select: { id: true } });
  } catch (error) {
    throw translateError(error);
  }
}
