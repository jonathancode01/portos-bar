import { Router } from 'express';
import { login, logout, me, register } from './auth.controller.js';
import { authMiddleware } from './auth.middleware.js';

export const authRoutes = Router();

authRoutes.post('/register', register);
authRoutes.post('/login', login);
authRoutes.post('/logout', logout);
authRoutes.get('/me', authMiddleware, me);
