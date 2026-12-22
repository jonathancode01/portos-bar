import { Router } from 'express';
import { authMiddleware } from '../auth/auth.middleware.js';
import { authorizeRoles } from '../auth/role.middleware.js';
import { create, list, remove, update } from './users.controller.js';

export const usersRoutes = Router();

usersRoutes.use(authMiddleware);
usersRoutes.use(authorizeRoles('ADMIN'));

usersRoutes.get('/', list);
usersRoutes.post('/', create);
usersRoutes.put('/:id', update);
usersRoutes.delete('/:id', remove);
