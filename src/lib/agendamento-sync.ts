/**
 * Agendamento das sincronizações pelos Cron Triggers da Cloudflare. Substitui exatamente o que rodava na Vercel:
 * os horários ficam em `wrangler.jsonc` (UTC); aqui fica o que cada disparo chama.
 *
 * - "*\/15 11-23 * * *" (8h às 20h45 de Brasília, a cada 15 min): integrações (3C Plus + Pipefácil) e, em
 *   chamada própria, o Energy (Pipefácil da Sunne). Era o pg_cron da 0129 (jobs sync-integracoes e
 *   sync-integracoes-energy).
 * - "0 6 * * *" (3h de Brasília): a planilha (/api/sync), como o cron diário do vercel.json.
 *
 * A planilha de 30 em 30 min NÃO entra aqui: ela tem um agendador próprio, fora deste repositório (por isso a
 * 0112 tirou o job sync-planilha do pg_cron, que a fazia rodar em dobro). Na troca, esse agendador precisa
 * passar a chamar o endereço novo.
 */
export const CRON_INTEGRACOES = "*/15 11-23 * * *";
export const CRON_PLANILHA_DIARIA = "0 6 * * *";

export const ROTA_PLANILHA = "/api/sync";
export const ROTA_INTEGRACOES = "/api/sync-integracoes";
export const ROTA_ENERGY = "/api/sync-integracoes?negocio=vorp-energy";

/** Rotas que um disparo do cron deve chamar. */
export function rotasDoDisparo(cron: string): string[] {
  if (cron === CRON_PLANILHA_DIARIA) return [ROTA_PLANILHA];
  if (cron === CRON_INTEGRACOES) return [ROTA_INTEGRACOES, ROTA_ENERGY];
  return [];
}
