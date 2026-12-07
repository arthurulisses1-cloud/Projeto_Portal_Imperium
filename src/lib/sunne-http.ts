// A Sunne aceita 120 requisições por minuto por chave e responde 429 acima disso. Em 07/12/2026 a gestão à vista
// disparava a mesma varredura uma vez por vendedor, estourava o limite e os números do Energy sumiam.

const ESPERAS_MS = [2000, 5000, 10000];
const ESPERA_MAXIMA_MS = 15000;

const dormir = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** GET na Sunne que espera e tenta de novo quando ela responde 429 (limite de requisições). */
export async function pedirSunne(url: URL, token: string, esperar: (ms: number) => Promise<void> = dormir): Promise<Response> {
  for (let tentativa = 0; ; tentativa++) {
    const resposta = await fetch(url, { headers: { "s-api-key": token }, cache: "no-store", signal: AbortSignal.timeout(15000) });
    if (resposta.status !== 429 || tentativa >= ESPERAS_MS.length) return resposta;
    const pedido = Number(resposta.headers.get("retry-after")) * 1000;
    await esperar(pedido > 0 ? Math.min(pedido, ESPERA_MAXIMA_MS) : ESPERAS_MS[tentativa]);
  }
}

/**
 * Uma leitura só para quem pede a mesma coisa: os pedidos simultâneos esperam a mesma resposta, que vale por
 * `validadeMs`. Falha também é guardada, por menos tempo, para não insistir enquanto a Sunne está recusando.
 */
export function compartilhado<A extends unknown[], R>(fn: (...args: A) => Promise<R>, validadeMs = 60_000, pausaAposFalhaMs = 30_000): (...args: A) => Promise<R> {
  const guardadas = new Map<string, { promessa: Promise<R>; ate: number }>();
  return (...args: A) => {
    const chave = JSON.stringify(args);
    const atual = guardadas.get(chave);
    if (atual && Date.now() < atual.ate) return atual.promessa;
    // Enquanto a leitura está em andamento, todos esperam por ela.
    const entrada = { promessa: fn(...args), ate: Number.POSITIVE_INFINITY };
    entrada.promessa.then(
      () => (entrada.ate = Date.now() + validadeMs),
      () => (entrada.ate = Date.now() + pausaAposFalhaMs),
    );
    guardadas.set(chave, entrada);
    return entrada.promessa;
  };
}
