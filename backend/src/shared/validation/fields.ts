import { z } from 'zod';

export const nameField = z.string({ error: 'Informe o nome' }).trim().min(1, 'Informe o nome');

export const emailField = z.string({ error: 'Informe o email' }).pipe(z.email('Email inválido'));

/** Para criar ou trocar a senha. O bcrypt ignora tudo o que passa de 72 bytes. */
export const newPasswordField = z
  .string({ error: 'Informe a senha' })
  .refine((value) => value.trim().length > 0, 'Informe a senha')
  .refine((value) => Buffer.byteLength(value) <= 72, 'A senha pode ter no máximo 72 bytes');
