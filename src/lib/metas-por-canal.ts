// Meta e realizado de recebido e MRR (R$) por canal. A meta do canal é a meta do negócio no mês repartida pela
// fatia de vendas que o forecast espera de cada canal (o ticket é o mesmo em todos).
import { PARAMETROS, indiceMes, metaForecast, metaMrrForecast, vendasDoMes } from "@/lib/forecast-negocios";
import type { MixCanal } from "@/lib/dashboard-negocio";

export type LinhaCanal = {
  canal: MixCanal["canal"];
  vendas: number;
  /** null = o forecast não prevê o canal (Eventos, alternativos, sem canal). */
  metaVendas: number | null;
  recebido: number;
  metaRecebido: number | null;
  mrr: number;
  metaMrr: number | null;
};

const DO_FORECAST = ["outbound", "inbound", "indicacao"] as const;

/** Null para o Energy (a Sunne não informa o canal) e para meses sem forecast. */
export function metasPorCanal(slug: string, ano: number, mes: number, mix: MixCanal[]): { linhas: LinhaCanal[]; total: Omit<LinhaCanal, "canal">; temMrr: boolean } | null {
  const p = PARAMETROS[slug];
  const i = indiceMes(ano, mes);
  if (!p || i < 0 || slug === "vorp-energy") return null;
  const vm = vendasDoMes(p, i);
  const previstas = { outbound: vm.outbound, inbound: vm.inbound, indicacao: vm.referidos };
  const meta = metaForecast(slug, ano, mes);
  const metaMrr = metaMrrForecast(slug, ano, mes);
  const temMrr = metaMrr > 0;
  const realizado = (canal: MixCanal["canal"]) => mix.find((m) => m.canal === canal) ?? { qtd: 0, valor: 0, mrr: 0 };

  const linhas: LinhaCanal[] = DO_FORECAST.filter((c) => previstas[c] > 0).map((canal) => {
    const fatia = previstas[canal] / vm.total;
    const r = realizado(canal);
    return { canal, vendas: r.qtd, metaVendas: previstas[canal], recebido: r.valor, metaRecebido: meta * fatia, mrr: r.mrr, metaMrr: temMrr ? metaMrr * fatia : null };
  });
  const previstos = new Set<string>(linhas.map((l) => l.canal));
  for (const m of mix) {
    if (!previstos.has(m.canal)) linhas.push({ canal: m.canal, vendas: m.qtd, metaVendas: null, recebido: m.valor, metaRecebido: null, mrr: m.mrr, metaMrr: null });
  }

  const soma = (campo: "qtd" | "valor" | "mrr") => mix.reduce((s, m) => s + m[campo], 0);
  return { linhas, temMrr, total: { vendas: soma("qtd"), metaVendas: vm.total, recebido: soma("valor"), metaRecebido: meta, mrr: soma("mrr"), metaMrr: temMrr ? metaMrr : null } };
}
