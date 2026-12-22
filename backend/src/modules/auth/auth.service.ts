import bcrypt from 'bcrypt';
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

/** Confere email e senha. */
export async function loginUser({ email, password }: LoginInput): Promise<AuthUser> {
  const user = await prisma.user.findUnique({ where: { email } });

  // mesma mensagem nos dois casos, para não revelar quais emails existem
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Credenciais inválidas', 401);
  }

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
