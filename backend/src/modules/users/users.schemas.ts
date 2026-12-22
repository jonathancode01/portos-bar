import { Role } from '../../generated/prisma/client.js';
import { z } from 'zod';
import { emailField, nameField, newPasswordField } from '../../shared/validation/fields.js';

const bodyError = { error: 'Envie os dados em JSON' };
const roleField = z.enum(Role, { error: `Perfil inválido. Use: ${Object.values(Role).join(' ou ')}` });

export const createUserSchema = z.object(
  { name: nameField, email: emailField, password: newPasswordField, role: roleField.optional() },
  bodyError,
);

export const updateUserSchema = createUserSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), 'Nenhum campo para atualizar');

/** Id vindo da URL; o limite é o do tipo inteiro do PostgreSQL. */
export const userIdSchema = z
  .string()
  .regex(/^\d{1,10}$/, 'Id inválido')
  .transform(Number)
  .refine((id) => id >= 1 && id <= 2147483647, 'Id inválido');

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
