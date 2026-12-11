// Ponto de entrada do Worker na Cloudflare: o app Next.js (gerado pelo OpenNext em .open-next/worker.js)
// mais o handler `scheduled` dos Cron Triggers, que substituem o pg_cron e o cron da Vercel.
//
// Cada sincronização é chamada como uma requisição própria ao próprio Worker (WORKER_SELF_REFERENCE):
// assim cada uma tem o seu limite de CPU e não é cancelada no meio, como acontecia quando o pg_net
// desistia em 60 s. O disparo só roda com SYNC_AGENDADO=1, para não duplicar o pg_cron enquanto a
// Vercel ainda estiver no ar.

// @ts-ignore `.open-next/worker.js` é gerado no build (opennextjs-cloudflare build)
import { default as handler } from "./.open-next/worker.js";
import { rotasDoDisparo } from "./src/lib/agendamento-sync";

type Env = {
  CRON_SECRET?: string;
  SYNC_AGENDADO?: string;
  WORKER_SELF_REFERENCE: { fetch(input: Request): Promise<Response> };
};
type ScheduledController = { cron: string; scheduledTime: number };
type ExecutionContext = { waitUntil(promise: Promise<unknown>): void };

async function chamar(env: Env, rota: string, segredo: string) {
  const inicio = Date.now();
  try {
    const resposta = await env.WORKER_SELF_REFERENCE.fetch(
      new Request(`https://portal-imperium.interno${rota}`, { headers: { "x-sync-secret": segredo } }),
    );
    // Lê o corpo até o fim: a sincronização só termina quando a resposta termina.
    await resposta.arrayBuffer();
    console.log(`[cron] ${rota} -> ${resposta.status} em ${Math.round((Date.now() - inicio) / 1000)}s`);
  } catch (e) {
    console.error(`[cron] ${rota} falhou:`, e instanceof Error ? e.message : e);
  }
}

export default {
  fetch: handler.fetch,

  async scheduled(controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    if (env.SYNC_AGENDADO !== "1") {
      console.log(`[cron] ${controller.cron}: SYNC_AGENDADO desligado, nada a fazer`);
      return;
    }
    if (!env.CRON_SECRET) {
      console.warn(`[cron] ${controller.cron}: CRON_SECRET ausente, nada a fazer`);
      return;
    }
    const rotas = rotasDoDisparo(controller.cron, new Date(controller.scheduledTime));
    ctx.waitUntil(Promise.allSettled(rotas.map((rota) => chamar(env, rota, env.CRON_SECRET!))));
  },
};
