# Plano do sistema: PORTO'S BAR

**Status:** Fase 1 concluída em 22/12/2026; Fase 2 em andamento; incremento 2.1 (sessão segura) concluído em 22/12/2026. Este documento não autoriza implementação.

Segue o método do Thayná Analytics: fases pequenas, autorizadas uma a uma, com testes e regras registradas antes do código.

## 1. Objetivo

Levar um evento do primeiro contato à realização num só lugar:

pedido de orçamento → proposta → contrato → pagamentos → organização do evento

## 2. Fases

Cada fase depende da anterior.

| Fase | Entrega | Pronta quando |
|---|---|---|
| 1. Fundação | TypeScript, configuração validada, Docker com migrations automáticas, testes | `docker compose up` funciona do zero e os testes passam |
| 2. Acesso | Sessão segura por cookie, bloqueio por tentativas, auditoria, troca de senha | Testes cobrem acesso negado, expirado e bloqueado |
| 3. Painel | Estrutura da área logada, botão de sair, tela de usuários | Admin gerencia usuários pela interface |
| 4. Clientes e eventos | Cadastro de clientes e dos eventos de cada um | Cadastrar, editar, buscar e arquivar |
| 5. Orçamento | Pacotes, itens, cálculo do total, proposta em versões, pedido pela landing | O total confere com casos calculados à mão |
| 6. Contrato | Contrato gerado do orçamento aceito, com situação e histórico | O contrato reflete a versão aceita |
| 7. Pagamentos | Parcelas, vencimentos, baixa manual e custos do evento | O saldo confere em pagamento parcial e atraso |
| 8. Organização | Agenda, checklist e responsáveis por evento | Conflitos de data são avisados |
| 9. Indicadores | Painel do dono: eventos, recebido, a receber, atrasos, lucro e gráficos | Cada número confere com casos calculados à mão |
| 10. Produção | Hospedagem, HTTPS, backup e restauração testada | Um backup foi restaurado com sucesso |

## 3. Arquitetura

### O que vem do Thayná Analytics

| Tema | Hoje no PORTO'S BAR | Proposta |
|---|---|---|
| Linguagem do backend | JavaScript | TypeScript em modo `strict` |
| Node.js | 18 na API, 20 no frontend | 24 nos dois |
| Validação de entrada | Manual e parcial | zod, em `*.schemas.ts` |
| Login | JWT no `localStorage` | Sessão no banco, com cookie `HttpOnly` |
| Migrations no Docker | Comando manual | Serviço `migrate`, que roda antes da API |
| Banco | Porta aberta na rede, senha fixa | Só `127.0.0.1`, senha no `.env` |
| Testes | Nenhum | `node:test`, com banco separado `*_test` |

### O que fica diferente

- **Frontend:** continua em React, Vite e shadcn/ui. A landing está pronta e refazê-la não traz ganho.
- **PostgreSQL:** continua na versão 16. Ir para a 17 exige exportar e importar os dados, sem benefício agora.
- **Isolamento por conta no banco (RLS):** não se aplica, porque há uma só empresa.
- **Segundo fator:** fica para antes da produção, se for decidido (seção 6).

### Estrutura de diretórios

```
portos-bar/
├── CLAUDE.md               # regras permanentes e situação atual
├── README.md               # como rodar, rotas e scripts
├── docker-compose.yml      # db → migrate → api → frontend
├── .env.example
├── docs/                   # plano e especificação de cada fase
├── backend/
│   ├── prisma/             # schema e migrations
│   ├── src/
│   │   ├── app.ts          # monta o Express sem abrir porta
│   │   ├── server.ts       # abre a porta
│   │   ├── config/         # variáveis de ambiente validadas
│   │   ├── database/       # conexão única do Prisma
│   │   ├── modules/        # um diretório por assunto
│   │   ├── scripts/        # comandos de terminal (make-admin)
│   │   └── shared/         # erros, middlewares, utilitários
│   └── tests/
└── frontend/
    ├── src/
    │   ├── components/     # landing/, layout/ e ui/
    │   ├── features/       # um diretório por assunto, igual ao backend
    │   ├── pages/
    │   ├── routes/
    │   └── services/       # cliente único da API
    └── tests/
```

Módulos previstos: `auth`, `users`, `audit`, `clients`, `events`, `packages`, `quotes`, `contracts`, `payments`, `tasks`. Cada diretório nasce só na fase que o usa.

### Responsabilidade de cada arquivo do módulo

| Arquivo | Faz |
|---|---|
| `x.routes.ts` | Caminhos e exigência de login e perfil |
| `x.schemas.ts` | Validação da entrada |
| `x.controller.ts` | Traduz HTTP para o serviço, sem regra de negócio |
| `x.service.ts` | Regra de negócio e acesso ao banco |

O `repository` separado deixa de existir, como no Thayná: o Prisma já cumpre esse papel.

## 4. Modelo de dados previsto

Rascunho para orientar as fases. Cada tabela será detalhada na especificação da sua fase.

```
Client 1─N Event 1─N Quote (versões) 1─N QuoteItem
                 │        └── aceito → Contract 1─N Installment 1─N Payment
                 └─N Task
Package 1─N PackageItem
```

- O orçamento copia nomes e preços do pacote. Mudar o catálogo não altera propostas antigas.
- Clientes e eventos são arquivados, não apagados.

## 5. Fase 1 em detalhe: fundação

**Objetivo:** base segura e testável, sem mudar o que o usuário vê.

| Incremento | Conteúdo |
|---|---|
| 1.1 Limpeza (concluído) | Remover arquivos vazios e código sem uso, unificar os dois caminhos de autenticação, corrigir os 8 erros de lint |
| 1.2 TypeScript (concluído) | Converter o backend, validar as variáveis de ambiente, usar uma só conexão do Prisma, adicionar `helmet` |
| 1.3 Docker (concluído) | Node 24, Prisma 7, serviço `migrate`, banco só em `127.0.0.1`, `.dockerignore`, `.env` na raiz |
| 1.4 Testes (concluído) | Banco `*_test`, testes de saúde, autenticação, usuários e variáveis de ambiente; execução automática no GitHub |

- **Dependências novas:** `typescript`, `tsx`, `zod`, `helmet` e os tipos. Saem `bcryptjs`, `nodemon` e, no frontend, os componentes sem uso.
- **Banco:** nenhuma migration nesta fase. Os dados atuais são mantidos.
- **Riscos:** mudar o `.env` de lugar exige ajustar o arquivo local. Trocar a senha padrão do banco num volume existente exige um comando no PostgreSQL. Os dois passos serão documentados antes de executar.
- **Fora do escopo:** sessão por cookie (Fase 2) e qualquer tela nova.

## 6. Decisões em aberto (responsável pelo Porto's Bar)

Nenhuma bloqueia a Fase 1.

**Decidido em 22/12/2026 (Fase 2)**

1. O dono (`ADMIN`) vê tudo: solicitações, clientes, pagamentos, histórico e indicadores.
2. O cliente (`USER`) tem conta e vê só as próprias solicitações e eventos. Nunca vê lucro nem custos.
3. O cadastro público continua ligado, para os clientes.
4. Conta de cliente não vira `ADMIN`. A do dono é criada por um comando no servidor.
5. Sessão de 7 dias; bloqueio de 15 minutos após 5 senhas erradas; senha com no mínimo 8 caracteres.

**Antes da Fase 4**

- O sistema poderá enviar emails? Sem confirmar o email, não se deve ligar uma conta a eventos já cadastrados.
- Haverá funcionários com acesso? Se sim, é preciso um terceiro perfil, sem acesso ao lucro.
- Quais ideias para a área do cliente entram: linha do tempo, aceite da proposta, parcelas, contrato e recibos?

**Antes da Fase 5**

4. O preço é por convidado, por pacote fechado ou por hora? Quais são os valores?
5. Como se cobram convidado extra, hora extra, deslocamento e bebidas?
6. Quem pode dar desconto, e até quanto?
7. Por quantos dias a proposta vale?

A landing já anuncia estes pacotes, sem preço. Confirmar se continuam valendo:

| Pacote | Convidados | Drinks | Equipe | Duração |
|---|---|---|---|---|
| Basic | Até 100 | 5 opções | 1 bartender | 4 horas |
| Standard | Até 300 | 10 opções, com autorais | 2 bartenders | 6 horas |
| Premium | Ilimitados | Cardápio personalizado | Equipe completa | "Estendida" |

"Ilimitados" e "estendida" precisam de um limite para o cálculo.

**Antes da Fase 6**

8. Existe um modelo de contrato em uso? As cláusulas devem vir dele ou de um advogado.
9. A assinatura será em papel ou digital?

**Antes da Fase 7**

10. Qual é o sinal, em quantas vezes se parcela e qual é a multa por cancelamento?
11. A baixa é manual, ou haverá integração com Pix ou cartão?

**Antes da Fase 10**

12. Por quanto tempo guardar dados de clientes (LGPD) e quem pode pedir a exclusão?
13. O segundo fator será obrigatório para `ADMIN`?
