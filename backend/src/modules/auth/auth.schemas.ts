import type { Role } from '../../generated/prisma/client.js';
import { z } from 'zod';
import { emailField, nameField, newPasswordField } from '../../shared/validation/fields.js';

const bodyError = { error: 'Envie os dados em JSON' };

/** O perfil não é aceito aqui: campos desconhecidos são descartados. */
export const registerSchema = z.object(
  { name: nameField, email: emailField, password: newPasswordField },
  bodyError,
);

/** No login não se julga o formato: dados errados resultam em "Credenciais inválidas". */
export const loginSchema = z.object(
  {
    email: z.string({ error: 'Informe o email' }).min(1, 'Informe o email'),
    password: z.string({ error: 'Informe a senha' }).min(1, 'Informe a senha'),
  },
  bodyError,
);

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

/** Usuário logado, sem a senha. */
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}
