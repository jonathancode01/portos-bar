import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../../prisma/client.js';
import { AppError } from '../../shared/error/AppError.js';

export async function registerUser({ name, email, password }) {
  const userExists = await prisma.user.findUnique({ where: { email } });
  if (userExists) {
    throw new AppError('Email já cadastrado', 400);
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // o perfil não vem do cadastro: o banco aplica o padrão USER
  await prisma.user.create({
    data: { name, email, password: hashedPassword }
  });
}

export async function loginUser({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email } });

  // mesma mensagem nos dois casos, para não revelar quais emails existem
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Credenciais inválidas', 401);
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  };
}
