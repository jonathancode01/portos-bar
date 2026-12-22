# PORTO'S BAR

Sistema de gestão de eventos de open bar: orçamento, contrato, pagamento e organização. Responda em português.
Stack, comandos e rotas: `README.md`. Fases, arquitetura e decisões em aberto: `docs/plano-do-sistema.md`.

## Autorização

- **Documentação ou plano aprovado não autoriza a implementação.** Cada fase ou incremento exige um "pode iniciar" próprio.
- Uma fase por vez, em incrementos pequenos. Não antecipe funcionalidades futuras.
- Antes de implementar, apresente objetivo, arquitetura, estrutura de diretórios, responsabilidades, dependências e plano de execução.
- Em pedidos de revisão, primeiro só aponte os problemas; corrija depois de autorizado.
- Commit e push somente a pedido explícito.
- Migration: apresente para revisão e aguarde autorização antes de executar, inclusive no banco de testes. Nunca altere uma já aplicada; crie outra.
- Não faça reset de banco, não apague dados e não altere configurações de produção.

## Dados e segredos

- **Nunca use dados reais de clientes** em desenvolvimento, testes, documentação ou Git. Use dados fictícios e e-mails `@exemplo.test`.
- Não exponha senhas, tokens ou segredos em logs, código ou respostas.
- Nunca versione `.env`, `*.dump` ou contratos preenchidos. O repositório é público.

## Nome

- O sistema se chama **PORTO'S BAR**. Pasta, repositório e projeto Docker: `portos-bar`. Banco: `portos_bar`. O nome antigo era `sistec`.
- Não mude o `name` do `docker-compose.yml`: o volume do banco depende dele, e outro nome abre um banco vazio.

## Regras de negócio

- Não invente nem presuma preços, descontos, multas, prazos, parcelas ou cláusulas de contrato. Registre a origem de cada regra.
- Decisões em aberto ficam na seção 6 do plano; pergunte antes de implementar o que depende delas.
- Dinheiro: guarde em centavos (inteiro), nunca em ponto flutuante. Totais são calculados no backend.
- Orçamento enviado e contrato assinado não são editados: mudança gera nova versão.

## Segurança

- Toda autorização é validada no backend; esconder um botão não é proteção.
- Cadastro público nunca cria `ADMIN`, e a API não muda o perfil de uma conta. O dono vira `ADMIN` por `npm run make-admin`, no servidor.
- O cliente (`USER`) só vê o que é dele; nunca vê lucro nem custos.
- Nenhuma resposta da API devolve hash de senha.

## Desenvolvimento

- Analise os arquivos antes de editar; altere só o necessário e explique motivo e impacto. Reutilize o que existe e evite dependências novas.
- Execute os testes de cada etapa e não avance com falhas.
- Ao concluir, informe arquivos alterados, comandos, resultados e pendências. Não declare nada pronto sem evidência.

## Situação atual (22/12/2026; atualize quando mudar)

- Funciona: landing, cadastro, login, dashboard (só o nome e o botão Sair) e API `/users` só para `ADMIN`.
- **Fase 1 concluída em 22/12/2026:** 1.1 (limpeza), 1.2 (backend em TypeScript, com zod e helmet), 1.3 (Docker, Node 24, Prisma 7) e 1.4 (testes).
- Verificações: `docker compose exec api npm test` (banco `portos_bar_test`, nunca o real); `npm run typecheck` em `backend/`; `npm run lint` e `npm run build` em `frontend/`.
- `npm audit` sem avisos. O `overrides` do `backend/package.json` força versões corrigidas de `mysql2` e `effect`, usadas só pela CLI do Prisma 7.10.1; remova-o quando o Prisma as atualizar. O `latest` do Prisma no npm é a 8 em testes: não instale.
- O `.env` fica na raiz. O Prisma Client é gerado em `backend/src/generated` (fora do Git) por `npm run dev`, `build` e `typecheck`.
- O GitHub roda tipos, testes, lint e build a cada PR (`.github/workflows/testes.yml`). O frontend ainda não tem testes próprios.
- Componentes shadcn/ui sem uso foram removidos: adicione só os necessários, com `npx shadcn@latest add <nome>`.
- Fase 2: incremento 2.1 (sessão no banco, cookie `HttpOnly` de 7 dias) concluído em 22/12/2026. O `JWT_SECRET` deixou de existir.
- **Próximo passo: incremento 2.2 (bloqueio por tentativas), aguardando "pode iniciar".**
