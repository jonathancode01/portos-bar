import express from 'express';
import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import { errorHandler } from './shared/error/errorHandler.js';
import cors from 'cors';

const app = express();

// ✅ CORS - ANTES de tudo
app.use(cors({                                    // ← ADICIONAR
  origin: 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}))

app.use(express.json()); // 👈 SEM ISSO, req.body = undefined

// rota de saúde (obrigatória)
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/users', userRoutes);

// tratamento de erros - DEPOIS das rotas
app.use(errorHandler);

export default app;