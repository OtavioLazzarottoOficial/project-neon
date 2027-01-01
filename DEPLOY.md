# Publicação do Nexo

| Parte | Onde | Configuração versionada |
| --- | --- | --- |
| Frontend (`apps/frontend`) | **Vercel** | `apps/frontend/vercel.json` |
| API (`apps/backend`) | **Render** (web service, plano grátis) | `render.yaml` (Blueprint) |
| PostgreSQL | **Neon** (grátis) | — |
| Redis (limite de tentativas) | **Upstash** (grátis) | — |
| E-mail (recuperação de senha) | **Resend** (SMTP) | — |

O frontend chama a API direto pela URL em `VITE_API_URL`; a API só aceita chamadas do navegador vindas
das origens em `CORS_ORIGIN`. Tudo fica na região **us-east-1 / Virginia**, para a API ficar perto do banco e do Redis.

Você faz todos os passos abaixo (contas, chaves e senhas não passam pelo Claude). Nunca cole chaves no
repositório: elas vão só nos painéis dos serviços.

> Plano grátis do Render: a API dorme após ~15 min sem uso, e a primeira requisição depois disso leva
> perto de 1 minuto. O Neon grátis também suspende o banco quando parado (acorda em segundos).

---

## 1. GitHub

1. Crie um repositório **privado e vazio** no GitHub (sem README nem .gitignore), ex.: `nexo`.
2. No terminal, na raiz do projeto (o repositório local e o 1º commit já existem):

```bash
git remote add origin git@github.com:SEU_USUARIO/nexo.git
```

```bash
git push -u origin main
```

## 2. Chaves JWT de produção

Gere chaves **novas** (não reaproveite as do `.env` de desenvolvimento), numa pasta fora do projeto:

```bash
mkdir -p ~/nexo-chaves && cd ~/nexo-chaves && openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out private.pem && openssl rsa -in private.pem -pubout -out public.pem
```

```bash
base64 -w0 ~/nexo-chaves/private.pem > ~/nexo-chaves/JWT_PRIVATE_KEY.txt && base64 -w0 ~/nexo-chaves/public.pem > ~/nexo-chaves/JWT_PUBLIC_KEY.txt
```

O conteúdo dos dois `.txt` vai para `JWT_PRIVATE_KEY` e `JWT_PUBLIC_KEY` no Render (passo 6).
Guarde a pasta num lugar seguro: trocar as chaves desconecta todo mundo.

## 3. Banco: Neon

1. Crie a conta em https://neon.com e um projeto com **Postgres 17** na região **AWS US East 1 (N. Virginia)**.
2. Em **Connect**, desligue **Connection pooling** e copie a string de conexão direta
   (`postgresql://...neon.tech/neondb?sslmode=require`). Ela é o `DATABASE_URL`.
   As migrações (`prisma migrate deploy`) rodam sozinhas a cada deploy da API.

## 4. Redis: Upstash

1. Crie a conta em https://upstash.com e um banco **Redis** na região **N. Virginia (us-east-1)**, plano Free.
2. Copie a URL que começa com `rediss://` (com dois "s": conexão TLS). Ela é o `REDIS_URL`.

## 5. E-mail: Resend

1. Crie a conta em https://resend.com.
2. Em **Domains**, adicione um domínio seu e crie no DNS dele os registros que o Resend mostrar.
   Sem domínio verificado, o Resend só entrega e-mails para o endereço da própria conta (serve para testar).
3. Em **API Keys**, crie uma chave com permissão **Sending access**. Ela é o `SMTP_PASS`.
4. `MAIL_FROM` fica assim: `Nexo <no-reply@seu-dominio.com.br>` (sem domínio: `Nexo <onboarding@resend.dev>`).

## 6. API: Render

1. Crie a conta em https://render.com entrando com o GitHub e dê acesso ao repositório.
2. **New > Blueprint**, escolha o repositório. O Render lê o `render.yaml` e cria o serviço `nexo-api`.
3. Preencha as variáveis pedidas:

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | a string do Neon (passo 3) |
| `REDIS_URL` | a URL `rediss://` do Upstash (passo 4) |
| `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` | os `.txt` do passo 2 |
| `SMTP_PASS` | a chave do Resend (passo 5) |
| `MAIL_FROM` | o remetente do passo 5 |
| `CORS_ORIGIN` | deixe vazio por enquanto (passo 8) |
| `PASSWORD_RESET_URL` | deixe vazio por enquanto (passo 8) |

   As outras (`NODE_ENV=production`, `TRUST_PROXY=1`, SMTP do Resend) já vêm do `render.yaml`.
4. Espere o deploy terminar e abra a URL do serviço (ex.: `https://nexo-api.onrender.com`):
   deve aparecer `{"message":"API funcionando!",...}`. Anote essa URL.

## 7. Frontend: Vercel

1. Crie a conta em https://vercel.com entrando com o GitHub.
2. **Add New > Project**, importe o repositório.
3. Em **Root Directory**, escolha `apps/frontend`. O framework (Vite), a instalação, o build e a saída (`dist`)
   vêm do `apps/frontend/vercel.json`; não mude os campos de build. Deixe ligada a opção
   "Include files outside the root directory" (o `package-lock.json` fica na raiz).
4. Em **Environment Variables**, crie `VITE_API_URL` com a URL do Render (sem barra no fim), para Production e Preview.
5. **Deploy**. Anote a URL do site (ex.: `https://nexo.vercel.app`).

O `VITE_API_URL` entra no código na hora do build: se mudar a URL da API, faça **Redeploy** na Vercel.

## 8. Ligar um no outro

No Render, em **nexo-api > Environment**:

- `CORS_ORIGIN` = a URL da Vercel, sem barra no fim (ex.: `https://nexo.vercel.app`). Para mais de um
  endereço (domínio próprio), separe por vírgula.
- `PASSWORD_RESET_URL` = a URL da Vercel + `/reset-password`.

Salve com **Save, rebuild, and deploy**.

Os deploys de preview da Vercel têm outra URL a cada commit e não estão no `CORS_ORIGIN`: abrem, mas não
falam com a API. Se quiser usar um, acrescente a URL dele no `CORS_ORIGIN`.

## 9. Conferir

1. Abra o site, crie uma conta e entre.
2. Vá para `/finance`, `/tasks` e `/fitness` e **recarregue a página** (F5): tem que abrir a tela, não um 404
   (é o rewrite do `vercel.json`).
3. Teste "Esqueci a senha" com o seu e-mail.
4. Se aparecer "Não foi possível falar com o servidor": veja no console do navegador se é CORS
   (confira o `CORS_ORIGIN`) ou se a API estava dormindo (espere ~1 min e tente de novo).

## Depois

- **Publicar mudanças:** `git push` na `main`. A Vercel refaz o site a cada push (o build leva ~30 s; sem
  `ignoreCommand`, porque ele também cancelava o Redeploy feito só para aplicar uma variável nova); o Render refaz
  a API quando `apps/backend` ou as dependências mudam (`buildFilter`).
- **Migração nova:** crie com `npm run db:migrate -w backend` em desenvolvimento e faça o commit da pasta
  `prisma/migrations`; o deploy do Render aplica com `prisma migrate deploy`.
