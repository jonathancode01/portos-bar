import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authRoutes } from './modules/auth/auth.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';
import { errorHandler } from './shared/middlewares/error-handler.js';

/** Monta a aplicação Express sem abrir porta (facilita testes). */
export const app = express();

app.use(helmet());

// CORS antes das rotas
app.use(
  cors({
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/users', usersRoutes);

// tratamento de erros - DEPOIS das rotas
app.use(errorHandler);
