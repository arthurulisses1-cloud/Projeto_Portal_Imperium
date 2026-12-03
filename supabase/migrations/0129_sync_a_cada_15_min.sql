-- ============================================================
-- Sincronização de todas as integrações a cada 15 min (2026-12-03).
--
-- Antes: /api/sync-integracoes a cada 30 min (0111), sem o Energy (que tem
-- sincronização separada e só rodava pelo botão "Atualizar agora" / manual).
-- Agora, das 8h às 20h45 de Brasília (11h-23h45 UTC), a cada 15 min:
--   1) todos os negócios de sincronização normal (3C Plus + Pipefácil);
--   2) o Energy (Pipefácil da Sunne), em chamada própria, porque a conta é
--      grande e precisa do tempo da função só para ela.
-- Usa a função public.disparar_sync da 0111 (CRON_SECRET no Vault). Rodar de
-- novo é seguro: cron.schedule com o mesmo nome substitui o agendamento.
-- ============================================================
select cron.schedule('sync-integracoes', '*/15 11-23 * * *', $$select public.disparar_sync('/api/sync-integracoes')$$);
select cron.schedule('sync-integracoes-energy', '*/15 11-23 * * *', $$select public.disparar_sync('/api/sync-integracoes?negocio=vorp-energy')$$);

insert into schema_migrations (filename) values ('0129_sync_a_cada_15_min.sql') on conflict (filename) do nothing;
