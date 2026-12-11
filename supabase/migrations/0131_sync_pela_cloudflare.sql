-- ============================================================
-- Sincronizações agendadas passam para os Cron Triggers da Cloudflare (2026-12-11).
--
-- O portal saiu da Vercel para um Worker da Cloudflare. O agendamento agora
-- fica no próprio Worker (wrangler.jsonc + src/lib/agendamento-sync.ts), que
-- chama /api/sync, /api/sync-integracoes e o Energy nos mesmos horários da
-- 0111/0129, sem o limite de 60 s do pg_net.
--
-- APLICAR SÓ NA TROCA: logo depois de ligar SYNC_AGENDADO=1 no Worker. Antes
-- disso o pg_cron ainda é quem sincroniza (apontando para a Vercel).
--
-- A função public.disparar_sync (0111) fica, sem agendamento, como reserva.
-- Rodar de novo é seguro: só desagenda o que ainda existir.
-- ============================================================
select cron.unschedule(jobname)
from cron.job
where jobname in ('sync-planilha', 'sync-integracoes', 'sync-integracoes-energy');

insert into schema_migrations (filename) values ('0131_sync_pela_cloudflare.sql')
on conflict (filename) do nothing;
