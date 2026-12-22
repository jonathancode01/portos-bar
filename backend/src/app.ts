import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { authRoutes } from './modules/auth/auth.routes.js';
import { usersRoutes } from './modules/users/users.routes.js';
import { errorHandler } from './shared/middlewares/error-handler.js';
import { requireOrigin } from './shared/middlewares/same-origin.js';

const SITE_ORIGIN = 'http://localhost:5173';

/** Monta a aplicação Express sem abrir porta (facilita testes). */
export const app = express();

app.use(helmet());

// CORS antes das rotas
app.use(
  cors({
    origin: SITE_ORIGIN,
    credentials: true, // permite o cookie da sessão
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type'],
  }),
);

app.use(requireOrigin(SITE_ORIGIN));
app.use(cookieParser());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/users', usersRoutes);

// tratamento de erros - DEPOIS das rotas
app.use(errorHandler);
