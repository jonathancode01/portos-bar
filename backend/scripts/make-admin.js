// Promove um usuário já cadastrado a administrador.
// Uso: npm run make-admin -- email@exemplo.com
import 'dotenv/config';
import prisma from '../src/prisma/client.js';

const email = process.argv[2];

if (!email) {
  console.error('Uso: npm run make-admin -- email@exemplo.com');
  process.exit(1);
}

try {
  const { count } = await prisma.user.updateMany({ where: { email }, data: { role: 'ADMIN' } });
  if (count === 0) {
    console.error(`Nenhum usuário com o email ${email}`);
    process.exitCode = 1;
  } else {
    console.log(`${email} agora é ADMIN. Faça login novamente para o perfil valer.`);
  }
} finally {
  await prisma.$disconnect();
}
