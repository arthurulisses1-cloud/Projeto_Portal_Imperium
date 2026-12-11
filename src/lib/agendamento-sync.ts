/**
 * Agendamento das sincronizações pelos Cron Triggers da Cloudflare. Os horários ficam em `wrangler.jsonc` (UTC);
 * aqui fica o que cada disparo chama.
 *
 * - "*\/15 11-23 * * *" (8h às 20h45 de Brasília, a cada 15 min): integrações (3C Plus + Pipefácil) e, em
 *   chamada própria, o Energy (Pipefácil da Sunne). Era o pg_cron da 0129 (desagendado na 0131).
 * - "*\/30 * * * *" (a cada 30 min, o dia todo): a planilha (/api/sync). Na Vercel quem fazia isso era um
 *   agendador externo, fora do repositório e de fora do Supabase/n8n/GitHub, que chamava o endereço da Vercel
 *   e parou com ela. Se ele for encontrado e religado, desligue-o: senão a planilha roda em dobro (ver 0112).
 *   Cobre também o cron diário das 6h UTC do vercel.json.
 */
export const CRON_INTEGRACOES = "*/15 11-23 * * *";
export const CRON_PLANILHA = "*/30 * * * *";

export const ROTA_PLANILHA = "/api/sync";
export const ROTA_INTEGRACOES = "/api/sync-integracoes";
export const ROTA_ENERGY = "/api/sync-integracoes?negocio=vorp-energy";

/** Rotas que um disparo do cron deve chamar. */
export function rotasDoDisparo(cron: string): string[] {
  if (cron === CRON_PLANILHA) return [ROTA_PLANILHA];
  if (cron === CRON_INTEGRACOES) return [ROTA_INTEGRACOES, ROTA_ENERGY];
  return [];
}
