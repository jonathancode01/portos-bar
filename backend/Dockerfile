FROM node:24-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 3000

# "npm run dev" gera o Prisma Client antes de iniciar
CMD ["npm", "run", "dev"]
