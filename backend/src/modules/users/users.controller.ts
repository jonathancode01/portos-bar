import type { Request, Response } from 'express';
import { parse } from '../../shared/validation/parse.js';
import { createUserSchema, updateUserSchema, userIdSchema } from './users.schemas.js';
import * as usersService from './users.service.js';

// o Express 5 encaminha erros de funções async para o errorHandler

export async function list(_req: Request, res: Response): Promise<void> {
  res.json(await usersService.listUsers());
}

export async function create(req: Request, res: Response): Promise<void> {
  res.status(201).json(await usersService.createUser(parse(createUserSchema, req.body)));
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parse(userIdSchema, req.params.id);
  res.json(await usersService.updateUser(id, parse(updateUserSchema, req.body)));
}

export async function remove(req: Request, res: Response): Promise<void> {
  await usersService.deleteUser(parse(userIdSchema, req.params.id));
  res.status(204).send();
}
