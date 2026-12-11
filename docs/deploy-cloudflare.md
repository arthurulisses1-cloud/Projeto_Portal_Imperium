# Deploy na Cloudflare

O portal roda num Worker da Cloudflare pelo [OpenNext](https://opennext.js.org/cloudflare) (`@opennextjs/cloudflare`).
Arquivos envolvidos:

- `wrangler.jsonc`: Worker, bindings (R2, D1, autorreferência), variáveis, Cron Triggers e limite de CPU.
- `open-next.config.ts`: cache do `unstable_cache` no R2 e invalidação (`revalidateTag`/`revalidatePath`) no D1.
- `worker.ts`: entrada do Worker; repassa as requisições ao app e trata os Cron Triggers.
- `src/lib/agendamento-sync.ts`: o que cada horário do cron sincroniza.

## Comandos

- `npm run dev`: desenvolvimento normal (`next dev`).
- `npm run preview`: build do OpenNext e o Worker rodando localmente (Wrangler, porta 8787).
- `npm run deploy`: build e deploy. **Não rode no seu computador**: o OpenNext embute no Worker o que estiver
  no `.env.local` (inclusive a chave de serviço e, se ele apontar para o banco local, o endereço errado).
  O deploy de produção sai do Workers Builds (abaixo).

Para testar o cron localmente: `npx wrangler dev --test-scheduled` e abrir
`http://localhost:8787/__scheduled?cron=*/15+11-23+*+*+*`.

## Configuração única

1. Conta Cloudflare no plano **Workers Paid** (o limite de CPU de 5 min em `wrangler.jsonc` exige).
2. **Workers Builds** (Workers & Pages > Create > Import a repository): conectar este repositório, branch `master`.
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
   - Variáveis do build: `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (entram no código do navegador).
3. Recursos usados pelos bindings (o deploy cria os que faltarem; se não criar):
   `npx wrangler r2 bucket create portal-imperium-opennext-cache` e
   `npx wrangler d1 create portal-imperium-tag-cache` (colocar o `database_id` em `wrangler.jsonc`).
   A tabela do D1 é criada pelo próprio deploy.
4. Secrets do Worker (Settings > Variables and Secrets, ou `npx wrangler secret put NOME`):
   `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `ANTHROPIC_API_KEY`, `SUNNE_SYS_API_TOKEN`,
   `TCP_API_TOKEN_MATCH`, `PIPEFACIL_API_TOKEN_MATCH`, `API4COM_API_TOKEN_SUNNE`, `PIPEFACIL_API_TOKEN_SUNNE`.

## Troca da Vercel (uma vez)

Enquanto a Vercel estiver no ar, o pg_cron do Supabase continua sincronizando por ela e o cron do Worker
fica desligado (`SYNC_AGENDADO=0`), para não sincronizar em dobro.

1. Deploy na Cloudflare e validação no endereço `*.workers.dev` (login, Dashboard do Negócio, "Atualizar agora").
2. Domínio: apontar o domínio definitivo para o Worker (Settings > Domains & Routes), se houver.
3. Supabase Auth (Authentication > URL Configuration): trocar o Site URL e incluir o novo endereço nas
   Redirect URLs. Sem isso, o link de "esqueci minha senha" volta para a Vercel.
4. Ligar o cron: `SYNC_AGENDADO` = `1` em `wrangler.jsonc` (deploy) ou nas variáveis do Worker.
5. Logo em seguida, aplicar a migration `0131_sync_pela_cloudflare.sql`, que desagenda o pg_cron.
6. GitHub: variável do repositório `PORTAL_URL` com o novo endereço (usada pelo workflow manual de sincronização).
7. Desligar o projeto na Vercel e apagar `vercel.json`.
