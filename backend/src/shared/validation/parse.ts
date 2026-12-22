import type { z } from 'zod';
import { AppError } from '../errors/app-error.js';

/** Valida a entrada; em caso de erro, responde 400 com todos os motivos. */
export function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(result.error.issues.map((issue) => issue.message).join('. '), 400);
  }
  return result.data;
}
