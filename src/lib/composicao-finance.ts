// Vorp Finance: o texto que mostra de onde vem cada valor da comissão numa venda.
import { FINANCE, type ItemComissao } from "@/lib/comissao-negocio";

type Moeda = (v: number) => string;

const pctBR = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

const FUNCAO: Record<string, string> = { closer: "fechamento", sdr: "SDR", head: "liderança", diretor: "gestão", bdr: "BDR" };

/** Os números da venda: recebido, pago ao cliente, margem e o que passou dela (pura). */
export function origemFinance(i: Pick<ItemComissao, "recebido" | "valorCliente">, moeda: Moeda): string {
  const cliente = i.valorCliente ?? 0;
  if (!(cliente > 0)) return `Recebido ${moeda(i.recebido)} · sem o valor pago ao cliente: a margem é o próprio recebido, sem deságio`;
  const margem = (cliente * FINANCE.margemBase) / 100;
  const desagio = Math.max(0, i.recebido - margem);
  return `Recebido ${moeda(i.recebido)} · pago ao cliente ${moeda(cliente)} · margem de ${FINANCE.margemBase}% = ${moeda(margem)} · ${desagio > 0 ? `deságio ${moeda(desagio)}` : "sem deságio"}`;
}

/** Cada conta da coluna: "10% de R$ 6.000,00 (fechamento)" (pura). */
export function contasFinance(itens: Pick<ItemComissao, "tipo" | "pct" | "base" | "papel" | "ajustado">[], coluna: "base" | "desagio", moeda: Moeda): string[] {
  return itens
    .filter((i) => (coluna === "desagio" ? i.tipo === "desagio" : i.tipo !== "desagio"))
    .map((i) => (i.ajustado ? "valor definido" : `${pctBR(i.pct)}% de ${moeda(i.base)} (${FUNCAO[i.papel] ?? i.papel})`));
}
