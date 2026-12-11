# Deploy na Cloudflare

O portal roda num Worker da Cloudflare pelo [OpenNext](https://opennext.js.org/cloudflare) (`@opennextjs/cloudflare`).
Arquivos envolvidos:

- `wrangler.jsonc`: Worker, bindings (R2, D1, autorreferência), variáveis, Cron Triggers e limite de CPU.
- `open-next.config.ts`: cache do `unstable_cache` no R2 e invalidação (`revalidateTag`/`revalidatePath`) no D1.
- `worker.ts`: entrada do Worker; repassa as requisições ao app e trata os Cron Triggers.
- `src/lib/agendamento-sync.ts`: o que cada horário do cron sincroniza.

## Agendamentos: antes e depois

| O quê | Antes (Vercel) | Depois (Cloudflare) |
|---|---|---|
| Integrações (3C Plus + Pipefácil), a cada 15 min, 11h-23h45 UTC | pg_cron `sync-integracoes` (0129) | Cron Trigger do Worker |
| Energy, a cada 15 min, 11h-23h45 UTC | pg_cron `sync-integracoes-energy` (0129) | Cron Trigger do Worker |
| Planilha, a cada 30 min, o dia todo (inclui o das 6h UTC do `vercel.json`) | agendador externo, fora do repositório, que parou com a Vercel (ver 0112) | Cron Trigger do Worker |

O agendador externo da planilha não está no Supabase (pg_cron), no n8n nem no GitHub (verificado em 2026-12-11);
provavelmente um cron-job.org ou um Apps Script da própria planilha. Ele chamava o endereço da Vercel e parou junto.
Se for encontrado, **desligue-o** em vez de trocar o endereço: o Worker já faz esse papel e os dois juntos rodam a planilha em dobro.

## Diferenças de ambiente a acompanhar na validação

- **Memória**: um Worker tem 128 MB; a função da Vercel tinha de 1 a 2 GB. As cargas grandes (Energy, histórico
  completo do CRM) e uploads perto de 50 MB são os pontos a observar nos logs do Worker (Observability).
- **Localização**: `placement: smart` faz o Worker rodar perto do Supabase. Nas primeiras horas ele ainda está
  aprendendo e as telas podem ficar mais lentas.
- **Chamadas por requisição**: limitadas a 50 mil (`limits.subrequests`).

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
3. Recursos dos bindings, já criados na conta da Vorp em 2026-12-11: bucket R2 `portal-imperium-opennext-cache`
   e banco D1 `portal-imperium-tag-cache` (região enam; id em `wrangler.jsonc`). A tabela do D1 é criada pelo próprio deploy.
4. Secrets do Worker (Settings > Variables and Secrets, ou `npx wrangler secret put NOME`):
   `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `ANTHROPIC_API_KEY`, `PII_PEPPER`, `SUNNE_SYS_API_TOKEN`,
   `TCP_API_TOKEN`, `PIPEFACIL_API_TOKEN`,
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
6. Se o agendador externo da planilha aparecer, desligá-lo (tabela acima).
7. GitHub: variável do repositório `PORTAL_URL` com o novo endereço (usada pelo workflow manual de sincronização).
8. Desligar o projeto na Vercel e apagar `vercel.json`.
