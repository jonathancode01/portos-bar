import bcrypt from 'bcrypt';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../database/connection.js';
import { isUniqueViolation } from '../../database/errors.js';
import { AppError } from '../../shared/errors/app-error.js';
import type { AuthUser, LoginInput, RegisterInput } from './auth.schemas.js';

export async function registerUser({ name, email, password }: RegisterInput): Promise<void> {
  const hashedPassword = await bcrypt.hash(password, 10);

  try {
    // o perfil não vem do cadastro: o banco aplica o padrão USER
    await prisma.user.create({ data: { name, email, password: hashedPassword } });
  } catch (error) {
    if (isUniqueViolation(error)) throw new AppError('Email já cadastrado', 400);
    throw error;
  }
}

export async function loginUser({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });

  // mesma mensagem nos dois casos, para não revelar quais emails existem
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Credenciais inválidas', 401);
  }

  const payload: AuthUser = { id: user.id, email: user.email, role: user.role };
  const token = jwt.sign(payload, env.JWT_SECRET, {
    // formato já conferido em config/env.ts
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  });

  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}
