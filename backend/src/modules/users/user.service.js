import bcrypt from 'bcrypt';
import { UserRepository } from './user.repository.js';
import { AppError } from '../../shared/error/AppError.js';

const ROLES = ['ADMIN', 'USER'];

function parseId(id) {
    const parsed = Number(id);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 2147483647) {
        throw new AppError('Id inválido', 400);
    }
    return parsed;
}

// aceita só os campos conhecidos e valida os que foram enviados
function pickFields(body) {
    const data = {};

    for (const field of ['name', 'email', 'password']) {
        const value = body?.[field];
        if (value === undefined) continue;
        if (typeof value !== 'string' || !value.trim()) {
            throw new AppError(`Campo inválido: ${field}`, 400);
        }
        data[field] = value;
    }

    if (body?.role !== undefined) {
        if (!ROLES.includes(body.role)) {
            throw new AppError(`Perfil inválido. Use: ${ROLES.join(' ou ')}`, 400);
        }
        data.role = body.role;
    }

    return data;
}

// traduz os erros conhecidos do Prisma
function translateError(error) {
    if (error.code === 'P2002') return new AppError('Email já cadastrado', 400);
    if (error.code === 'P2025') return new AppError('Usuário não encontrado', 404);
    return error;
}

export class UserService {
    constructor() {
        this.userRepository = new UserRepository();
    }

    listUsers() {
        return this.userRepository.findAll();
    }

    async createUser(body) {
        const data = pickFields(body);
        if (!data.name || !data.email || !data.password) {
            throw new AppError('Nome, email e senha são obrigatórios', 400);
        }
        data.password = await bcrypt.hash(data.password, 10);

        try {
            return await this.userRepository.create(data);
        } catch (error) {
            throw translateError(error);
        }
    }

    async updateUser(id, body) {
        const userId = parseId(id);
        const data = pickFields(body);
        if (Object.keys(data).length === 0) {
            throw new AppError('Nenhum campo para atualizar', 400);
        }
        if (data.password) {
            data.password = await bcrypt.hash(data.password, 10);
        }

        try {
            return await this.userRepository.update(userId, data);
        } catch (error) {
            throw translateError(error);
        }
    }

    async deleteUser(id) {
        try {
            await this.userRepository.delete(parseId(id));
        } catch (error) {
            throw translateError(error);
        }
    }
}
