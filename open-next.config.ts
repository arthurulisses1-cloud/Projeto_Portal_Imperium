// Configuração do OpenNext para a Cloudflare. Ver https://opennext.js.org/cloudflare/caching
//
// O portal usa unstable_cache para guardar leituras de APIs externas (Sunne, Api4com, Pipefácil) e
// revalidateTag/revalidatePath para invalidar depois de gravar. Num Worker, cada instância tem a sua
// memória, então o cache precisa ficar fora dela:
// - R2 guarda os dados em cache (incrementalCache);
// - D1 guarda quando cada tag/caminho foi invalidado (tagCache), para "Atualizar agora" valer em todas as instâncias;
// - a fila em memória revalida em segundo plano o que vencer pelo tempo (revalidate: N).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";
import d1NextTagCache from "@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  tagCache: d1NextTagCache,
  queue: memoryQueue,
});
