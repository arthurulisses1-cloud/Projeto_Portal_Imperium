/**
 * Agendamento das sincronizações pelos Cron Triggers da Cloudflare (substitui o pg_cron da 0111/0129
 * e o cron diário da Vercel). Os horários ficam em `wrangler.jsonc` (UTC); aqui fica o que cada disparo chama.
 *
 * - "*\/15 11-23 * * *" (8h às 20h45 de Brasília, a cada 15 min): integrações (3C Plus + Pipefácil) e,
 *   em chamada própria, o Energy (Pipefácil da Sunne). A planilha roda só nos minutos 0 e 30, como antes.
 * - "0 6 * * *" (3h de Brasília): a planilha, como o cron diário que existia na Vercel.
 */
export const CRON_INTEGRACOES = "*/15 11-23 * * *";
export const CRON_PLANILHA_DIARIA = "0 6 * * *";

export const ROTA_PLANILHA = "/api/sync";
export const ROTA_INTEGRACOES = "/api/sync-integracoes";
export const ROTA_ENERGY = "/api/sync-integracoes?negocio=vorp-energy";

/** Rotas que um disparo do cron deve chamar. `horario` é o horário agendado do disparo (scheduledTime). */
export function rotasDoDisparo(cron: string, horario: Date): string[] {
  if (cron === CRON_PLANILHA_DIARIA) return [ROTA_PLANILHA];
  if (cron === CRON_INTEGRACOES) {
    const rotas = [ROTA_INTEGRACOES, ROTA_ENERGY];
    const minuto = horario.getUTCMinutes();
    if (minuto === 0 || minuto === 30) rotas.unshift(ROTA_PLANILHA);
    return rotas;
  }
  return [];
}
