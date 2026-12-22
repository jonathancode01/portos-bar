import prisma from '../../prisma/client.js';

// nunca devolve o hash da senha
const publicFields = {
    id: true,
    name: true,
    email: true,
    role: true,
    createdAt: true,
    updatedAt: true
};

export class UserRepository {
    findAll() {
        return prisma.user.findMany({ select: publicFields, orderBy: { id: 'asc' } });
    }

    create(data) {
        return prisma.user.create({ data, select: publicFields });
    }

    update(id, data) {
        return prisma.user.update({ where: { id }, data, select: publicFields });
    }

    delete(id) {
        return prisma.user.delete({ where: { id }, select: publicFields });
    }
}
