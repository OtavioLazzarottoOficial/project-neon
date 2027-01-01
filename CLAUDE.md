# Instruções do projeto

## Estrutura (monorepo Turborepo + npm workspaces)

- `apps/backend`: API (Express, Prisma, tsyringe). Tem o próprio `.env` e o `docker-compose.yml`.
- `apps/frontend`: web (Vite, React, TanStack Router, axios, zod, react-hook-form, Tailwind, shadcn).
- Instale dependências pela raiz: `npm install <pkg> -w backend` ou `-w frontend`.
- Comandos de raiz: `npm run dev`, `build`, `typecheck`, `lint`, `test`, `test:e2e`, `services:up`.
- Componentes shadcn: `npx shadcn@latest add <componente>` dentro de `apps/frontend`.

## Publicação (passo a passo em `DEPLOY.md`)

- Frontend na **Vercel** (Root Directory `apps/frontend`, configuração em `apps/frontend/vercel.json`: instala só o
  workspace `frontend` a partir da raiz, `npm run build`, saída `dist` e rewrite de tudo para `index.html`, para as
  rotas do TanStack Router abrirem ao recarregar). A URL da API vem de `VITE_API_URL` (no build).
- API no **Render** (`render.yaml` na raiz, Blueprint): instala com `--include=dev`, `npm run build -w backend`,
  `npm run db:deploy -w backend` (`prisma migrate deploy`) e `npm run start -w backend`. Postgres na **Neon**,
  Redis na **Upstash** (`rediss://`), e-mail pelo SMTP do **Resend**; tudo em us-east-1.
- CORS: o backend só responde ao navegador das origens em `CORS_ORIGIN` (lista por vírgula, sem barra no fim;
  vazio = sem CORS, como em desenvolvimento, onde o proxy `/api` do Vite deixa tudo na mesma origem).
  Middleware em `infra/http/middlewares/cors.ts`. Variável nova do backend: acrescente no `.env.example` e,
  se a produção precisar, no `render.yaml`. Variável nova do frontend: no painel da Vercel.
- Deploy é `git push` na `main` (repositório no GitHub). O `devEngines` da raiz aceita qualquer npm 11 (só avisa),
  porque a Vercel e o Render não têm a mesma versão do npm local.

## Identidade visual do frontend

Siga o guia `apps/frontend/STYLEGUIDE.md` (cores, fonte, cantos, logo e padrões de tela).
Use sempre os tokens do tema (`bg-primary`, `text-muted-foreground`...), nunca cores fixas.
O nome do produto é provisório e fica só em `apps/frontend/src/config/brand.ts`.

## Produto e módulos

Organizador pessoal da rotina, com um módulo por assunto: `finance` (controle de gastos), `tasks` (tarefas),
`fitness` (academia) e `nutrition` (alimentação).

- **Tela Hoje** (`/`, `app/routes/_authenticated/index.tsx`): saudação e um cartão do dia por módulo
  (`today-tasks-card.tsx`, `today-fitness-card.tsx`, `today-nutrition-card.tsx` e `today-finance-card.tsx`, cada um em `features/<nome>/components/`).
  Cada feature fornece o próprio cartão; a junção fica na rota (camada app), porque uma feature não importa de
  outra. Módulo novo: crie o cartão `today-<nome>-card.tsx` na feature e acrescente na rota.
- **Barra lateral** (`components/layouts/app-layout.tsx`): logo, Início e um item por módulo (Tarefas, Academia,
  Alimentação, Finanças; lista `MODULES`), com o menu da conta (`UserMenu variant="sidebar"`) no pé. O tema fica na
  barra de cima, no canto direito. Fixa à esquerda a partir de 1024 px (`lg`); abaixo disso, a barra de cima ganha o ☰
  que abre a mesma navegação numa gaveta (`components/ui/sheet.tsx`), o logo e a engrenagem. Módulo novo: acrescente
  em `MODULES`.
  Um módulo com várias telas tem uma rota de layout com abas (ex.: `finance/route.tsx` com `FinanceLayout`)
  e as telas embaixo dela: `/finance` (painel), `/finance/transactions`, `/finance/recurrences`,
  `/finance/accounts` e `/finance/categories`. A academia: `/fitness` (fichas), `/fitness/exercises`,
  `/fitness/history`, `/fitness/progress` e o treino em `/fitness/workouts/$workoutId`. A alimentação: `/nutrition`
  (diário do dia, `?date=`), `/nutrition/history` (semana, `?week=` com a segunda-feira) e `/nutrition/foods`.

## Organização do backend (módulos)

```
apps/backend/src/
  core/                 Either, Entity, UniqueEntityID, erros base (usados por todos)
  infra/                compartilhado: config, Prisma, Redis, app/server, rate limit genérico,
                        container/ (registra o compartilhado e chama o register de cada módulo)
                        e http/routes/index.ts (junta as rotas dos módulos)
  modules/<nome>/
    index.ts            entrada pública: o que os outros podem importar (registerXModule, createXRoutes...)
    container.ts        registra os repositórios e serviços do módulo
    domain/             enterprise/entities e application/ (repositories, usecases, usecases/errors, utils)
    infra/              database/prisma (mappers, repositories) e http (controllers, presenters, routes.ts)
apps/backend/test/
  setup-e2e.ts          compartilhado
  <nome>/               factories, inMemory e fakes do módulo (importe com `@test/<nome>/...`)
```

- Módulos atuais: `identity` (usuários, login, sessões, senha, conta do usuário logado e autenticação),
  `finance`, `tasks`, `fitness` e `nutrition`.
- O que serve a vários módulos fica fora deles: `core/date/day.ts` (`today()` em UTC, `toDayString`, `parseDay`)
  e `infra/http/validation/common-schemas.ts` (`dateSchema`, `monthSchema`, `weekdaysSchema`, `idParamsSchema`,
  `validationError`).
- **Um módulo não importa de outro**, e `core`/`infra` importam de um módulo só pela entrada pública
  (`@/modules/<nome>`). O teste `src/modules/module-boundaries.spec.ts` acusa quando a regra é quebrada.
  Testes podem usar helpers de outro módulo (ex.: `@test/identity/factories/make-user` para ter um usuário logado).
- Rotas protegidas de um módulo recebem o middleware `auth` por parâmetro (`createXRoutes({ auth })`),
  montado em `infra/http/routes/index.ts` com `createAuthMiddleware()` do identity.
- Módulo novo: crie `src/modules/<nome>/` com `index.ts`, `container.ts` e `infra/http/routes.ts`,
  chame o register em `infra/container/index.ts` e as rotas em `infra/http/routes/index.ts`.
  O schema do Prisma continua um só (`prisma/schema.prisma`); separe os models do módulo com um comentário.

## Controle de gastos (finanças)

- Cada usuário vê e altera só os próprios dados: o dono vem sempre do token (`req.user.sub`), nunca do corpo.
  Registro de outro usuário responde 404, como se não existisse.
- Valores em **centavos** (inteiro) na API e no banco; o frontend converte (`features/finance/utils/money.ts`).
- Datas de lançamento são dias sem hora (`"2026-12-29"`), guardados como meia-noite UTC.
- Compra parcelada vira um lançamento por mês com o mesmo `installmentGroupId`; o resto da divisão
  fica na 1ª parcela. Editar muda só a parcela; apagar pode ser só ela ou todas (`?scope=all`).
- Categorias: cada usuário começa com as padrão (`default-categories.ts`), criadas no primeiro
  `GET /categories`. Categoria com lançamentos ou recorrências não pode ser apagada (409).
- Orçamento: categoria de despesa pode ter `monthlyBudget` (limite por mês, em centavos; null = sem limite).
  Receita com limite responde 400. No `PUT`, omitir o campo mantém o limite e `null` tira.
- Recorrências (`/recurrences`): lançamento mensal no dia da data de início (em mês mais curto, no último dia).
  Não há agendador: os lançamentos que chegaram são gerados ao ler `GET /transactions`, `/dashboard` e
  `/recurrences` (`GenerateDueRecurrencesUseCase`); o índice único (recorrência, data) evita duplicar.
  Editar muda só os próximos meses; parar mantém os lançamentos já gerados. "Hoje" é o dia em UTC.
- Limite de gastos do mês (`PUT /spending-limit`, `{ month?, amount }`): quanto o usuário quer gastar no máximo
  no mês, somando todas as despesas. Sem `month`, vale para todo mês (coluna em `users`); com `month`, só aquele
  mês (tabela `monthly_spending_limits`), no lugar do de todo mês. `amount: null` tira. O painel devolve os dois
  em `spendingLimit: { default, month }`.
- Contas (`/accounts`): todo lançamento e recorrência tem uma conta (`accountId`) do próprio usuário (de outro: 400).
  Tipos: corrente, poupança, dinheiro, cartão de crédito (fica negativo com os gastos) e investimento.
  Quem não tem conta ganha a "Principal" no primeiro `GET /accounts`. O saldo é o inicial + receitas − despesas
  ± transferências até hoje (lançamento futuro não conta). Conta com lançamentos, recorrências ou transferências não
  pode ser apagada (409).
- Transferências (`/transfers`): movem dinheiro entre duas contas (saque, pagar a fatura do cartão) e não contam
  como despesa nem receita. Não se editam: apaga e cria de novo.
- Painel (`/finance`): `GET /dashboard?month=` devolve os totais do mês, as despesas por categoria
  e o histórico de 6 meses; o frontend junta os nomes e cores das categorias.

## Tarefas (`/tasks`)

- Toda tarefa tem dia (`date`). Pode ter horário (`time`, "07:30"), ser importante e ter observações.
- Repetição por dias da semana (`weekdays`, 0 = domingo ... 6 = sábado; vazio = não repete). Na que repete,
  `date` é o primeiro dia em que aparece, e cada dia é marcado como feito à parte (`task_completions`,
  único por tarefa e dia); não há cópias da tarefa. Editar vale para todos os dias; apagar leva o histórico.
- `GET /tasks?date=` devolve `{ date, tasks, overdue }`: as do dia (importantes primeiro, depois por horário,
  sem horário no fim), com `done` daquele dia, e as atrasadas (não repetem, de antes do dia, não feitas).
  O frontend mostra as atrasadas só no dia de hoje e manda o dia local; sem `date`, vale hoje em UTC.
- `PATCH /tasks/:id/done` (`{ done, date? }`): a que não repete fica feita de vez (`completedAt`); a que repete
  exige `date`, que precisa ser um dia em que ela aparece (senão 400 com `errors.date`).

## Academia (`fitness`)

- **Lista de exercícios** (`/exercises`): cada usuário começa com o catálogo padrão (`default-exercises.ts`, ~90 em
  português por grupo muscular), copiado no primeiro `GET /exercises`; depois cria, edita e apaga os seus (nome único
  por usuário, 409). O grupo `CARDIO` define o tipo `CARDIO`, os outros `STRENGTH`; editar não troca o tipo (400).
  `videoUrl` opcional, só YouTube, guardado como `https://www.youtube.com/watch?v=ID` (`utils/youtube.ts`). O catálogo
  vem sem vídeos (não inventamos links): sem vídeo, o frontend oferece a busca no YouTube e um campo para colar o link.
  O player usa `youtube-nocookie.com` com `referrerPolicy="strict-origin-when-cross-origin"` (a página é `no-referrer`).
- **Fichas** (`/workout-plans`): Treino A, B... com nome único por usuário (409), dias da semana (`weekdays`, como nas
  tarefas; vazio = sem dia fixo) e exercícios em ordem. Exercício `STRENGTH` tem a lista de séries (`sets: [{ reps,
  weight }]`, 1 a 20, cada uma com as suas repetições e carga sugerida, para fazer pirâmide; tabela `plan_sets`) e o
  descanso; `CARDIO` tem tempo e distância (e `sets: []`). No `PUT` a lista vem inteira; exercício com `id` da ficha mantém o id.
  Cada exercício da ficha vem da lista (`exerciseId`, do próprio usuário e do mesmo tipo, senão 400 `errors.exercises`);
  renomear na lista renomeia nas fichas. Apagar da lista deixa `exerciseId` null e mantém o nome nas fichas e treinos.
- Unidades na API e no banco: carga em **gramas**, tempo em segundos, distância em metros (o frontend mostra kg,
  min e km: `features/fitness/utils/units.ts`).
- **Treino** (`/workouts`): `POST { planId, date? }` copia a ficha (nome e exercícios) e já cria as séries, com as
  repetições de cada série da ficha e a carga da mesma série (a 1ª da 1ª...) da última vez que o exercício (pelo
  `exerciseId`; sem ele, pelo nome sem diferenciar maiúsculas) foi feito; série não feita ou sem a última vez: a da ficha.
  Só um treino em andamento por vez: o segundo responde 409 com `workoutId` do que está aberto.
  Cada série é marcada à parte (`PATCH /workouts/:id/sets/:setId`, só os campos enviados) e gravada sozinha, para duas
  séries marcadas ao mesmo tempo não se desfazerem. Dá para acrescentar (copia a última) e tirar séries.
  `PATCH /workouts/:id/finish` termina (com `notes`); `GET /workouts/current` é o em andamento.
- Apagar a ficha mantém os treinos feitos com ela (`planId` vira null). Volume = repetições × carga das séries feitas.
- `GET /workouts?month=` ou `?date=` (histórico) e `GET /workout-progress` (a maior carga de cada exercício por dia
  de treino, para o gráfico de evolução). O cronômetro de descanso é só do frontend (`rest-timer.tsx`).

## Alimentação (`nutrition`)

- **Alimentos** (`/foods`): valores **por 100 g** (kcal e gramas de proteína, carboidrato e gordura, uma casa decimal;
  as três macros somam no máximo 100 g, senão 400) e uma porção opcional (`serving: { name, grams }`, ex.: "scoop" de
  30 g). Cada usuário começa com ~80 alimentos da **Tabela TACO** (NEPA/UNICAMP; `default-foods.ts`, com o número do
  item da TACO em comentário), copiados no primeiro `GET /foods`; depois cria, edita e apaga os seus (nome único, 409).
  Leite fluido não está na lista: a TACO não traz os valores dele. Não invente valores para a lista inicial.
- **Diário:** `GET /nutrition?date=` (sem data, hoje em UTC) devolve `{ date, entries, totals, water, goals }`.
  `POST /meal-entries { date, meal, foodId, grams }` (refeições `BREAKFAST`, `LUNCH`, `SNACK`, `DINNER`) copia o nome e
  os valores de 100 g do alimento, para editar ou apagar o alimento não mudar o histórico (apagado: `foodId` null).
  Alimento de outro usuário: 400 `errors.foodId`. `PATCH /meal-entries/:id` muda só `meal` e/ou `grams`.
  Os totais são somados sem arredondar e arredondados no fim (uma casa).
- **Metas** (`PUT /nutrition-goals`): calorias, proteína, carboidrato, gordura e água (ml), inteiros; ausente ou null =
  sem meta. Valem para todos os dias. No frontend, passar da meta de calorias é alerta (`kind="limit"`); as outras
  são alvo (chegar fica verde).
- **Água** (`/water-intakes`): cada "+250 ml" é um registro; "Desfazer" apaga o último.
- **Histórico:** `GET /nutrition/history?from=&to=` (até 31 dias, os dois inclusos; senão 400) devolve todos os dias do
  período, mesmo sem registro (`{ date, calories, protein, carbs, fat, entries, waterMl }`), e as metas. No frontend a
  semana vai de segunda a domingo (`startOfWeek` em `utils/day.ts`); as médias contam só os dias com registro.

## Permissões por perfil no frontend

- As permissões ficam em `apps/frontend/src/lib/authorization.ts` (permissão → perfis que a têm).
  Use `can(me.roles, 'permissao')` para mostrar ou esconder menus e no `beforeLoad` para barrar
  páginas; nunca compare `roles === 'ADMIN'` espalhado pelo código.
- O usuário logado vem do `beforeLoad` de `_authenticated.tsx` e está no contexto das rotas como `me`.
- "Mantenha-me conectado" no login: marcado, os tokens ficam no `localStorage`; desmarcado, no `sessionStorage`
  (some ao fechar o navegador). A renovação do token grava no mesmo lugar (`lib/auth-storage.ts`).
- Isso é só interface: a rota do backend também precisa recusar quem não tem acesso (403).

## Organização do frontend (padrão Bulletproof React)

```
apps/frontend/src/
  app/            aplicação: router.tsx, provider.tsx, index.tsx e routes/ (rotas do TanStack Router)
  components/     compartilhados: ui/ (shadcn, não editar), layouts/, page-status.tsx
  config/         env.ts (variáveis VITE_)
  features/<nome>/
    api/          uma chamada ao backend por arquivo (ex.: get-users.ts, delete-user.ts)
    components/   telas e partes da feature
    hooks/        hooks só da feature
  hooks/          hooks compartilhados
  lib/            api-client.ts (axios + refresh), auth.ts (signIn, signOut, getMe), auth-storage.ts, utils.ts (cn)
  types/          api.ts: schemas zod e tipos do backend usados em mais de uma feature (User, Role)
  utils/          funções puras compartilhadas (format.ts, safe-redirect.ts)
```

Regras (o `oxlint` acusa erro quando são quebradas):

- **Imports em uma direção só:** compartilhado (`components`, `config`, `hooks`, `lib`, `types`, `utils`)
  → `features` → `app`. O compartilhado não importa de `features` nem de `app`.
- **Uma feature não importa de outra.** O que duas features usam vai para a camada compartilhada.
  Ao criar uma feature nova, adicione um bloco para ela em `overrides` no `apps/frontend/.oxlintrc.json`
  (copie o de `src/features/users/**` trocando o nome), senão a regra não vale para ela.
- Features atuais: `auth` (login, cadastro e recuperação de senha), `account` (dados, senha e exclusão da própria
  conta), `users` (gerenciamento de usuários pelo ADMIN), `finance` (controle de gastos: lançamentos, categorias,
  recorrências e contas), `tasks` (tarefas do dia), `fitness` (academia: fichas, treino, histórico e evolução) e
  `nutrition` (alimentação: diário, alimentos, metas e água).
  Dias no formato "2026-12-29" no fuso local: `utils/day.ts`; meses ("2026-12"): `utils/month.ts`; dias da semana:
  `utils/weekdays.ts`. Seletores compartilhados: `components/weekday-picker.tsx`, `components/month-navigator.tsx` e
  `components/day-navigator.tsx` e `components/week-navigator.tsx`. Número de destaque: `components/stat-tile.tsx`. Busca sem acento: `utils/search.ts` (`searchKey`).
- **Sempre `@/`**, nunca `../`.
- **Rotas enxutas:** o arquivo da rota só tem a configuração (`validateSearch`, `beforeLoad`, `loader`,
  `pendingComponent`/`errorComponent`) e renderiza um componente da feature, passando dados e callbacks
  (por exemplo, para onde navegar depois de salvar). Componentes de feature não importam `Route`.

## Arquivos de requisição HTTP (obrigatório a cada rota nova)

Sempre que criar ou alterar uma rota HTTP, crie/atualize o arquivo `.http` correspondente
em `apps/backend/requests/`, para testar com a extensão **HTTP Client** do VS Code
(`mkloubert.vscode-http-client`, comando "Import HTTP File" no formulário da extensão).

Regras do formato (a extensão é bem restrita):

- **Uma requisição por arquivo.** Organize por recurso: `apps/backend/requests/<recurso>/<acao>.http`
  (ex.: `apps/backend/requests/users/create-user.http`).
- **Quebra de linha CRLF** (`\r\n`). Com LF a extensão não reconhece os cabeçalhos nem o corpo.
  O `.gitattributes` já força `eol=crlf` para `*.http`; ao gerar o arquivo, escreva com `\r\n`.
- **Somente ASCII** (a extensão lê o arquivo como ASCII): sem acentos no corpo.
- **Sem variáveis** (`@baseUrl`, `{{...}}`) e sem separador `###`: a extensão não suporta.
- Estrutura: linha `MÉTODO URL HTTP/1.1`, cabeçalhos, linha em branco, corpo (JSON).
- Use `http://localhost:3000` (porta padrão do `.env`).
- **Rotas protegidas** (que usam o middleware `EnsureAuthenticated`): inclua a linha
  `Authorization: Bearer COLE_AQUI_O_ACCESS_TOKEN` logo abaixo da linha da requisição.
  O token vem de `apps/backend/requests/sessions/authenticate.http` (campo `access_token`).
