# Guia de estilo

Identidade visual do frontend. Os componentes são os do shadcn; o que muda a cara do sistema
são os tokens do tema em `src/index.css` e as regras abaixo.

## Marca

| Item     | Valor                              | Onde mudar                    |
| -------- | ---------------------------------- | ----------------------------- |
| Nome     | **Nexo** (provisório)              | `src/config/brand.ts`         |
| Frase    | Tudo da sua operação em um só lugar (provisória) | `src/config/brand.ts`         |
| Símbolo  | Camadas empilhadas num quadrado índigo | `src/components/brand/logo.tsx` e `public/favicon.svg` |

- O nome sai de `brand.ts` para o menu, as telas de acesso e o título da aba (o `vite.config.ts`
  troca `%APP_NAME%` no `index.html`). Trocar o nome é mudar uma linha.
- O símbolo não usa letra, para continuar valendo quando o nome definitivo chegar.
- Use `<Logo />` (símbolo + nome) no menu e nas telas de acesso, e `<LogoMark />` (só o símbolo)
  em espaços pequenos. O símbolo usa as cores do tema, então acompanha o modo escuro.
- O `favicon.svg` tem a cor fixa (`#4F46E5`): se a cor principal mudar, mude lá também.

## Cores

O app abre no **tema escuro** (padrão, inspirado na referência de design: fundo quase preto, cartões um
tom acima e cantos bem redondos). O seletor Escuro/Claro (`ThemeToggle`) fica no canto superior direito: na barra de cima das telas logadas e no canto das telas de acesso;
a escolha fica guardada no navegador (`next-themes`, chave em `src/lib/theme.ts`).

Cor principal **índigo**. Neutros: no claro, **cinza-azulado** (slate); no escuro, **quase preto neutro** (zinc).
O índigo é a escala clássica do Tailwind (indigo-600 = `#4F46E5`) convertida para oklch, dentro do sRGB
para sair igual em qualquer tela. Os neutros são a escala `slate` do Tailwind. Não use as classes
`indigo-*` do Tailwind v4: elas são mais saturadas e saem violeta.

| Token                | Claro                 | Escuro                | Uso                                         |
| -------------------- | --------------------- | --------------------- | ------------------------------------------- |
| `primary`            | indigo-600 `#4F46E5`, texto branco | indigo-400, texto escuro | Ação principal, links, item ativo do menu, foco |
| `accent`             | indigo-50             | indigo-950            | Fundo de hover em menus e listas            |
| `brand`              | indigo-700, texto branco | indigo-950, texto indigo-50 | Fundo de marca das telas de acesso (com `brand-foreground` por cima) |
| `background`         | branco                | zinc-950              | Fundo da barra lateral e da barra de cima; no escuro, também o das páginas |
| `card`               | branco                | zinc-900              | Cartões (no escuro, um tom acima do fundo)  |
| `secondary` / `muted`| slate-100             | zinc-800              | Fundos discretos, botões secundários; no claro, fundo das páginas |
| `muted-foreground`   | slate-500             | zinc-400              | Textos de apoio, descrições, legendas       |
| `border` / `input`   | slate-200             | branco 10–15%         | Bordas e campos                             |
| `destructive`        | vermelho              | vermelho claro        | Só ações irreversíveis e erros              |
| `positive`           | emerald-600, texto branco | emerald-400, texto zinc-950 | Dinheiro entrando, saldo positivo; o que está feito (séries, tarefas). Texto por cima: `positive-foreground` |
| `warning`            | amber-500             | amber-400             | Alerta (orçamento perto do limite). Só em ícones e barras, nunca em texto |
| `chart-income` / `chart-expense` | emerald-600 / indigo-600 | emerald-500 / indigo-500 | Colunas de receitas e despesas nos gráficos (par validado para daltonismo) |

Regras:

- **Sempre os tokens** (`bg-primary`, `text-muted-foreground`...), nunca cores fixas como
  `bg-indigo-600` ou `#4F46E5` no código. Assim o modo escuro e uma troca de cor funcionam sozinhos.
- **Um botão principal por área.** Os outros botões ficam `outline` ou `ghost`.
- **Vermelho é para perigo.** Botão `destructive` só para excluir ou desfazer algo sem volta,
  sempre com diálogo de confirmação. Etiqueta vermelha só para estados ruins (ex.: Inativo).
- **Links de texto** usam `font-medium text-primary underline-offset-4 hover:underline`.
- **Dinheiro:** valores com `formatMoney` (R$ 1.234,56) e `tabular-nums`. Receita em `text-positive`
  com "+", despesa na cor normal com "−", saldo negativo em `text-destructive`.
- **Cores de categoria e de conta** são a única exceção às cores fixas: são dados do usuário (ele escolhe), e
  ficam todas em `features/finance/utils/category-colors.ts`. Categoria tem bolinha redonda; conta, quadradinha.
- **Cartão de saldo** (`BalanceCard`): o saldo em destaque num degradê claro, com texto quase preto (igual nos
  dois temas). No painel, o degradê "aurora" (todas as contas); na página Contas, o da cor de cada conta.
  Os degradês ficam em `category-colors.ts`. Use só para saldo: o resto da tela fica nos tons neutros.
- **Cartão de crédito:** o saldo negativo é a fatura e aparece como "Fatura em aberto R$ X", sem sinal e sem
  vermelho (dever no cartão é normal); nas outras contas, saldo negativo fica em `text-destructive`.
- **Status** (orçamento): `positive` dentro do limite, `warning` a partir de 80%, `destructive` acima.
  Sempre com ícone e texto ("Restam R$ X", "Passou R$ X do limite"), nunca só a cor.
- **Gráficos:** feitos com HTML e Tailwind, sem biblioteca. Barras finas (até 24px) com a ponta
  arredondada (4px), linhas de grade de 1px em `border`, legenda acima, valores no tooltip e uma
  tabela `sr-only` com os mesmos números. Texto nunca usa a cor da série.
  Linha (evolução da carga): uma série em `primary`, 2px, área embaixo em `primary/10`, pontos de 10px com anel
  na cor do cartão, o valor só no último ponto e eixo com topo, meio e base redondos (`progress-chart.tsx`).
- **Números de destaque** (tempo, séries, volume): `StatTile` da academia, em grade de 3 colunas.
- **Barra fixa embaixo** (cronômetro de descanso): `bg-popover`, cantos `rounded-2xl`, centralizada até `max-w-xl`;
  a tela embaixo dela ganha `pb-24` para o fim não ficar escondido.

## Tipografia

- Fonte: **Inter** (variável), de `@fontsource-variable/inter`. Neutra e minimalista, feita para
  telas; lê bem em tabelas e formulários.
- Tamanhos enxutos:
  - Título de página: `text-xl font-semibold`.
  - Título de card: o `CardTitle` padrão (`text-base font-medium`); `text-lg` nas telas de acesso
    e no nome da página de detalhes.
  - Texto comum: `text-sm` (14px). Textos de apoio: `text-sm text-muted-foreground`.
  - Dados técnicos (IDs): `font-mono text-xs`.
- Pesos: `font-medium` e `font-semibold` bastam; evite `font-bold`.
- Nome no logo: `text-base font-semibold` no menu e `text-xl` nas telas de acesso.

## Formas e espaçamento

- Cantos **redondos**, como a referência de design: `--radius: 0.75rem` (12px); o cartão de saldo usa `rounded-2xl`. Os componentes calculam os outros raios a
  partir dele (`rounded-md`, `rounded-lg`...); não use valores fixos como `rounded-[12px]`.
- Espaços: `gap-3` entre controles da mesma linha (filtros, botões), `gap-4` entre blocos de um
  card, `gap-6` entre cards ou seções.
- Larguras: telas de acesso `max-w-sm`; formulários `max-w-md`; detalhes `max-w-2xl`;
  conteúdo geral até `max-w-5xl` (o `AppLayout` já limita).

## Padrões de tela

- **Telas de acesso** (`AuthLayout`, login, cadastro e recuperação de senha): fundo `bg-brand` com as camadas do
  símbolo grandes e apagadas (numa camada com `overflow-clip`, para a página não rolar para os lados), e um cartão
  de vidro dividido: à esquerda o símbolo invertido (`LogoMark inverted`), o nome grande e a frase; à direita o
  formulário num painel `bg-card`, com o símbolo, o título ("Bem-vindo!") e a descrição centralizados.
  No celular, só o painel do formulário, com o nome embaixo do símbolo. O seletor de tema fica no canto.
  Campos com ícone à esquerda (`InputWithIcon`) e senha com o olho para mostrar (`PasswordInput`), ambos em
  `components/input-with-icon.tsx`. O botão principal do login é arredondado (`rounded-full`) com degradê de
  `primary` para `brand`.
- **Telas logadas** (`AppLayout`): barra lateral fixa à esquerda (`w-52`, 208 px, fundo `background`, borda à direita) a partir
  de 1024 px (`lg`): logo no alto, "Início", o título "Módulos" e um item por módulo (ícone `size-4` + nome; item
  ativo com fundo `bg-primary/10` e texto `text-primary`) e, no pé, o menu da conta (nome e engrenagem,
  abrindo para cima). Em cima do conteúdo, uma barra de `h-14` (alinhada com a linha do logo) com o tema no canto
  direito. Abaixo de 1024 px, essa barra ganha à esquerda o botão ☰ (abre a mesma navegação numa gaveta à esquerda,
  `Sheet`, que fecha ao escolher uma tela) e o logo, e à direita a engrenagem ao lado do tema. O conteúdo vai sobre
  o fundo `muted`.
- **Menu da engrenagem** (`UserMenu`): tudo da conta do usuário (Meus dados, Alterar senha, Sair)
  e, em grupos com título, as áreas que dependem de permissão (ex.: "Administração › Gerenciar
  usuários"), mostradas com `can()` de `lib/authorization.ts`.
  "Meus dados" e "Alterar senha" abrem em modal sobre a página atual, pelo `?account=profile` ou
  `?account=password` na URL (para abrir de outro lugar, use um `Link` com esse search).
- **Formulários:** um campo embaixo do outro; erro embaixo do campo; erro geral num `Alert` no
  topo; o botão troca o texto enquanto envia ("Salvando...").
- **Resultado de ações:** toast (`toast.success` / `toast.error`).
- **Listas:** filtros acima da tabela, menu "⋯" por linha, paginação embaixo, estado na URL.
- **Escolher de uma lista longa** (ex.: exercícios): botão com o item escolhido e `ChevronsUpDown` que abre um modal
  com busca (sem acento), filtros em pílulas (`aria-pressed`, a ativa em `bg-primary`) que quebram linha, e a lista
  agrupada com títulos pequenos em maiúsculas. Se não achar, "Criar “texto buscado”" no fim abre o formulário já
  preenchido; enquanto ele está aberto, o seletor sai da frente (um modal por vez). Modal aberto de dentro de um
  formulário para o envio com `event.stopPropagation()` (o portal do React leva o submit ao formulário de fora).
- **Vídeo** (`ExerciseVideo`): `aspect-video rounded-xl`; sem vídeo, o mesmo espaço tracejado com um atalho de busca.
- **Meta do dia** (`GoalBar` na alimentação): barra como a do orçamento, `bg-primary` até a meta; num alvo
  (proteína, água) fica `bg-positive` ao chegar, num limite (calorias) fica `bg-warning` ao passar, com o texto
  "Passou X da meta" e ícone. Valor grande em `text-2xl font-semibold` e "de X" em `text-muted-foreground`.
- **Gráfico de barras por dia** (`WeekCaloriesChart`): uma barra `bg-primary` por dia, `rounded-t-[4px]` e no máximo
  2,5rem de largura, presa na base; meta como linha tracejada (`border-dashed border-foreground/50`) com o rótulo
  "Meta X" à direita; barra acima da meta em `bg-warning`, e a dica e a lista dizem "acima da meta" (com ícone).
  Eixo com 0, meio e topo redondos; dica ao passar o mouse ou focar a coluna. A lista "Dia a dia" embaixo faz o papel
  de tabela com os mesmos números.
- **Botões na barra de um cartão no celular:** o secundário mostra só o ícone (`sr-only sm:not-sr-only` no texto).
- **Etiquetas:** perfil ADMIN `default` (índigo), funcionário `secondary`; status ativo `outline`,
  inativo `destructive`.
