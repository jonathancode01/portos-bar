# PORTO'S BAR — Sistema de Gestão de Eventos

Sistema web para automatizar a **contratação, orçamento, contrato, pagamento e organização de eventos de open bar**.

---

## Visão Geral

O Porto's Bar é um sistema desenvolvido para centralizar e automatizar todo o fluxo de um evento de open bar: desde o primeiro contato com o cliente, passando pela geração de orçamento e contrato, até o controle de pagamento e organização do evento.

---

## Stack

### Backend
- **Node.js 24** + **Express 5** + **TypeScript** (modo `strict`)
- **zod** para validar entradas e variáveis de ambiente
- **helmet** para os cabeçalhos de segurança
- **Prisma 7** + **PostgreSQL 16**
- **Sessão no banco**, com cookie `HttpOnly`, para autenticação
- **bcrypt** para hash de senhas
- Arquitetura modular: `routes / schemas / controller / service`

### Frontend
- **React 19** + **Vite**
- **TailwindCSS v4**
- **shadcn/ui** + **Radix UI**
- **React Router v7**
- **Framer Motion**

---

## Funcionalidades Previstas

- **Orçamento** — geração de proposta com valores, pacotes e personalização do evento
- **Contrato** — criação e gestão de contratos por evento
- **Pagamento** — controle de parcelas, status e confirmações
- **Organização do Evento** — agenda, checklist e responsáveis
- **Autenticação** — acesso diferenciado por perfil (admin / usuário)

---

## Estrutura do Projeto

```
portos-bar/
├── docker-compose.yml       # postgres → migrate → api → frontend
├── .env.example
├── .github/workflows/       # testes automáticos no GitHub
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── tests/               # testes da API; setup/ prepara o banco de testes
│   └── src/
│       ├── app.ts           # monta o Express sem abrir porta
│       ├── server.ts        # abre a porta
│       ├── config/          # variáveis de ambiente validadas
│       ├── database/        # conexão única do Prisma
│       ├── modules/
│       │   ├── auth/        # cadastro, login, sessão por cookie
│       │   └── users/       # CRUD de usuários (admin only)
│       ├── scripts/         # make-admin
│       └── shared/          # erros, middlewares e validação
└── frontend/
    └── src/
        ├── pages/           # Index, Login, Dashboard
        ├── components/
        │   ├── landing/     # HeroSection, Navbar, PlansSection...
        │   └── ui/          # Componentes shadcn/ui
        ├── auth/            # AuthContext + AuthProvider
        ├── services/        # auth.service.js
        └── routes/          # AppRoutes + ProtectedRoute
```

---

## Rodando o Projeto

### Pré-requisitos
- Docker e Docker Compose instalados

### Variáveis de ambiente

```powershell
Copy-Item .env.example .env
```

Preencha no `.env` da raiz:

- `POSTGRES_PASSWORD`: um valor aleatório, só com letras e números

### Subindo os serviços

```bash
docker compose up --build
```

As migrations pendentes são aplicadas sozinhas pelo serviço `migrate`, antes de a API subir.

Quando as dependências mudarem, use `-V` para o Docker não reaproveitar o `node_modules` antigo
(os dados do banco são mantidos):

```bash
docker compose up --build -d -V
```

| Serviço       | URL                     |
|---------------|-------------------------|
| Frontend      | http://localhost:5173   |
| API           | http://localhost:3000   |
| PostgreSQL    | localhost:5432          |

As portas só respondem no próprio computador, não na rede.

### Trocar a senha do banco

O PostgreSQL só lê `POSTGRES_PASSWORD` ao criar o banco. Para trocar depois:

1. Com o sistema no ar, rode `docker compose exec postgres psql -U postgres -d portos_bar` e, dentro dele, `\password postgres`
2. Coloque a mesma senha no `.env`, em `POSTGRES_PASSWORD` e `DATABASE_URL`
3. Rode `docker compose up -d`

---

## Autenticação

| Método | Rota           | Descrição         | Acesso  |
|--------|----------------|-------------------|---------|
| POST   | /auth/register | Cadastrar usuário | Público |
| POST   | /auth/login    | Fazer login       | Público |
| POST   | /auth/logout   | Sair              | Público |
| GET    | /auth/me       | Quem está logado  | Logado  |
| GET    | /users         | Listar usuários   | Admin   |
| POST   | /users         | Criar usuário     | Admin   |
| PUT    | /users/:id     | Atualizar usuário | Admin   |
| DELETE | /users/:id     | Remover usuário   | Admin   |

---

## Banco de Dados

### Modelo atual

```prisma
model User {
  id        Int      @id @default(autoincrement())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(USER) // ADMIN ou USER
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  sessions  Session[]
}

// um login ativo; o banco guarda só o hash do código do cookie
model Session {
  id        Int      @id @default(autoincrement())
  tokenHash String   @unique
  userId    Int
  expiresAt DateTime
  createdAt DateTime @default(now())
}
```

### Migrations

O `docker compose up` aplica as pendentes. Para criar uma nova, preencha `DATABASE_URL` no `.env` e, com o banco no ar:

```bash
cd backend
npm install
npx prisma migrate dev --name nome-da-mudanca
```

---

## Scripts

### Backend

```bash
npm run dev    # Desenvolvimento com hot reload
npm run typecheck  # Verifica os tipos
npm test       # Testes automáticos
npm run build  # Compila para dist/
npm start      # Produção (depois do build)
npm run make-admin -- email@exemplo.com   # Torna um usuário já cadastrado admin
```

### Frontend

```bash
npm run dev    # Servidor de desenvolvimento
npm run build  # Build de produção
npm run lint   # Verificar código
```

---

## Testes

Com o sistema no ar:

```bash
docker compose exec api npm test
```

Os testes usam um banco separado, `portos_bar_test`, criado automaticamente, e se recusam a rodar em
um banco cujo nome não termine em `_test`. Os dados do `portos_bar` não são tocados.

No GitHub, tipos, testes, lint e build rodam a cada pull request e a cada envio para a `main`
(`.github/workflows/testes.yml`).

---

## Licença

Projeto privado — Porto's Bar © 2026
