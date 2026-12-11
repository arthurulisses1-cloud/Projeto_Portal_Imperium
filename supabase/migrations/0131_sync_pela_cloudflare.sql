-- ============================================================
-- Sincronizações agendadas passam para os Cron Triggers da Cloudflare (2026-12-11).
--
-- O portal saiu da Vercel para um Worker da Cloudflare. O agendamento agora
-- fica no próprio Worker (wrangler.jsonc + src/lib/agendamento-sync.ts), que
-- chama /api/sync-integracoes e o Energy nos mesmos horários da 0129 (e a
-- planilha às 6h UTC, como o vercel.json), sem o limite de 60 s do pg_net.
--
-- APLICAR SÓ NA TROCA: logo depois de ligar SYNC_AGENDADO=1 no Worker. Antes
-- disso o pg_cron ainda é quem sincroniza (apontando para a Vercel).
--
-- A planilha (/api/sync) de 30 em 30 min não é deste agendamento: ela tem um
-- agendador próprio, fora do repositório (ver 0112), que precisa passar a
-- chamar o endereço novo. 'sync-planilha' entra na lista só por garantia.
-- A função public.disparar_sync (0111) fica, sem agendamento, como reserva.
-- Rodar de novo é seguro: só desagenda o que ainda existir.
-- ============================================================
select cron.unschedule(jobname)
from cron.job
where jobname in ('sync-planilha', 'sync-integracoes', 'sync-integracoes-energy');

insert into schema_migrations (filename) values ('0131_sync_pela_cloudflare.sql')
on conflict (filename) do nothing;
