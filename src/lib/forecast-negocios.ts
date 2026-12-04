// Forecast por negócio: a meta de recebimento deixa de ser digitada à mão e passa
// a sair do funil + modelo de receita de cada negócio (artefato de forecast do
// Diretor, nov/2026). Tudo aqui é parâmetro: ajustar uma taxa é mudar um número.
//
// Premissas (documentadas para o Diretor conferir):
//  - mês 0 = novembro/2026; o volume do funil é multiplicado pelo ramp-up do mês;
//  - recorrência: a venda do mês j paga a mensalidade já no mês j e segue com
//    sobrevivência (1 - churn)^(meses desde a venda);
//  - indicações (referidos) = vendas diretas do mês × leads por venda × reunião
//    realizada × conversão em venda (sem efeito composto).

export type CanalFunil = { volume: number; taxas: number[] };

export type ParametrosForecast = {
  outbound?: CanalFunil;
  inbound?: CanalFunil;
  /** Indicações: leads gerados por venda direta e taxas [reunião realizada, venda]. */
  referidos?: { leadsPorVenda: number; taxas: [number, number]; /** Se o inbound converte diferente do outbound. */ taxasInbound?: [number, number] };
  churn: number;
};

const INICIO = { ano: 2026, mes: 11 };

/** Fator de produtividade por mês (ramp-up). Meses fora da tabela valem 1. */
export const RAMP_UP: Record<string, number> = { "2026-11": 0.5 };

export const PARAMETROS: Record<string, ParametrosForecast> = {
  vorp: {
    outbound: { volume: 3960, taxas: [0.15, 0.25, 0.65, 0.6, 0.2] },
    inbound: { volume: 220, taxas: [0.3, 0.8, 0.3, 0.7, 0.7, 0.3] },
    referidos: { leadsPorVenda: 2, taxas: [0.6, 0.2] },
    churn: 0.15,
  },
  "vorp-finance": {
    outbound: { volume: 3960, taxas: [0.15, 0.25, 0.7, 0.7, 0.2] },
    inbound: { volume: 220, taxas: [0.3, 0.8, 0.3, 0.7, 0.8, 0.3] },
    churn: 0,
  },
  matchsales: {
    outbound: { volume: 5280, taxas: [0.15, 0.25, 0.7, 0.7, 0.2] },
    inbound: { volume: 440, taxas: [0.3, 0.8, 0.3, 0.7, 0.8, 0.3] },
    referidos: { leadsPorVenda: 4, taxas: [0.7, 0.3] },
    churn: 0.1,
  },
  "vorp-energy": {
    outbound: { volume: 3960, taxas: [0.15, 0.25, 0.7, 0.7, 0.2] },
    inbound: { volume: 200, taxas: [0.3, 0.8, 0.3, 0.7, 0.8, 0.3] },
    referidos: { leadsPorVenda: 4, taxas: [0.6, 0.2], taxasInbound: [0.6, 0.3] },
    churn: 0.05,
  },
};

// Modelo de receita
const VORP_TICKET_MENSAL = 8000;
const FINANCE_TICKET = 8000;
const MATCH_TICKET_MENSAL = 600;
const MATCH_SETUP = 2500;
// Energy: Sunne (geração) e Folha
export const ENERGY_KWH_POR_VENDA = 10500;
const ENERGY_VALOR_KWH = 0.55;
const ENERGY_PRIMEIRA_CONTA = ENERGY_KWH_POR_VENDA * ENERGY_VALOR_KWH; // R$ 5.775
const ENERGY_LIMITE_KWH_MES = 80000; // até aqui paga 80% da 1ª conta; acima, 100%
const ENERGY_PCT_ATE_LIMITE = 0.8;
const ENERGY_RECORRENCIA_SUNNE = 0.045; // % da conta, a partir do 3º mês
const ENERGY_PCT_FOLHA = 0.3; // fatia das vendas que é Folha
const ENERGY_FOLHA_MENSAL = 50 * 6; // 50 colaboradores x R$ 6, a partir do 3º mês

function produto(volume: number, taxas: number[]): number {
  return taxas.reduce((acc, t) => acc * t, volume);
}

/**
 * Meses que ficam com as mesmas metas de outro. Dezembro é um mês mais curto e repete as de novembro (decisão do
 * Diretor, 01/12/2026): recebimento, MRR, setup, kWh e funil. De janeiro em diante segue o forecast.
 */
export const METAS_REPETIDAS: Record<string, string> = { "2026-12": "2026-11" };

/** Posição no forecast do mês que dá as metas (nov/2026 = 0). Negativo = antes do forecast. */
export function indiceMes(ano: number, mes: number): number {
  const repetido = METAS_REPETIDAS[`${ano}-${String(mes).padStart(2, "0")}`];
  const [a, m] = repetido ? repetido.split("-").map(Number) : [ano, mes];
  return (a - INICIO.ano) * 12 + (m - INICIO.mes);
}

/** Ramp-up do mês na posição i do forecast. */
export const rampDoMes = (i: number) => RAMP_UP[chaveMes(i)] ?? 1;

function chaveMes(i: number): string {
  const total = INICIO.mes - 1 + i;
  const ano = INICIO.ano + Math.floor(total / 12);
  const mes = (total % 12) + 1;
  return `${ano}-${String(mes).padStart(2, "0")}`;
}

/** Vendas (fracionárias) previstas no mês i, já com ramp-up. */
export function vendasDoMes(
  p: ParametrosForecast,
  i: number,
): { outbound: number; inbound: number; referidos: number; referidosOutbound: number; referidosInbound: number; total: number } {
  const ramp = rampDoMes(i);
  const outbound = p.outbound ? produto(p.outbound.volume, p.outbound.taxas) * ramp : 0;
  const inbound = p.inbound ? produto(p.inbound.volume, p.inbound.taxas) * ramp : 0;
  const r = p.referidos;
  const taxaIn = r?.taxasInbound ?? r?.taxas;
  const referidosOutbound = r ? outbound * r.leadsPorVenda * r.taxas[0] * r.taxas[1] : 0;
  const referidosInbound = r && taxaIn ? inbound * r.leadsPorVenda * taxaIn[0] * taxaIn[1] : 0;
  const referidos = referidosOutbound + referidosInbound;
  return { outbound, inbound, referidos, referidosOutbound, referidosInbound, total: outbound + inbound + referidos };
}

/** Metas de recebimento definidas pelo Diretor, que valem no lugar do forecast (a meta de MRR segue o forecast). */
export const META_RECEBIDO_FIXA: Record<string, Record<string, number>> = { vorp: { "2026-11": 100000 } };

/** Metas de MRR definidas pelo Diretor (mês real, não o índice do forecast); a de recebimento do mês não muda e o setup é a diferença. */
export const META_MRR_FIXA: Record<string, Record<string, number>> = { matchsales: { "2026-12": 25000 } };
const mrrFixa = (slug: string, ano: number, mes: number): number | undefined => META_MRR_FIXA[slug]?.[`${ano}-${String(mes).padStart(2, "0")}`];

/** Meta de recebimento (R$) do negócio no mês, ou 0 se não houver forecast. */
export function metaForecast(slug: string, ano: number, mes: number): number {
  const p = PARAMETROS[slug];
  const i = indiceMes(ano, mes);
  if (!p || i < 0) return 0;
  const fixa = META_RECEBIDO_FIXA[slug]?.[chaveMes(i)];
  if (fixa) return fixa;
  const vendas = Array.from({ length: i + 1 }, (_, j) => vendasDoMes(p, j).total);
  const sobrevive = (desde: number) => Math.pow(1 - p.churn, desde);

  if (slug === "vorp") {
    return vendas.reduce((s, v, j) => s + v * VORP_TICKET_MENSAL * sobrevive(i - j), 0);
  }
  if (slug === "matchsales") {
    return vendas.reduce((s, v, j) => s + (j === i ? v * MATCH_SETUP : 0) + v * MATCH_TICKET_MENSAL * sobrevive(i - j), 0);
  }
  if (slug === "vorp-finance") {
    return vendas[i] * FINANCE_TICKET;
  }
  if (slug === "vorp-energy") {
    // Sunne em 100% das vendas; Folha em 30% delas. A 1ª conta do Sunne cai no mês da venda
    // (outbound) ou no mês seguinte (inbound); a recorrência de ambos começa no 3º mês.
    const det = Array.from({ length: i + 1 }, (_, j) => vendasDoMes(p, j));
    let total = 0;
    const primeiraConta = (j: number, parte: number) => {
      const pct = det[j].total * ENERGY_KWH_POR_VENDA <= ENERGY_LIMITE_KWH_MES ? ENERGY_PCT_ATE_LIMITE : 1;
      return parte * ENERGY_PRIMEIRA_CONTA * pct;
    };
    total += primeiraConta(i, det[i].outbound + det[i].referidosOutbound);
    if (i >= 1) total += primeiraConta(i - 1, det[i - 1].inbound + det[i - 1].referidosInbound);
    for (let j = 0; j <= i; j++) {
      const idade = i - j;
      if (idade < 2) continue;
      total += det[j].total * ENERGY_PRIMEIRA_CONTA * ENERGY_RECORRENCIA_SUNNE * sobrevive(idade);
      total += det[j].total * ENERGY_PCT_FOLHA * ENERGY_FOLHA_MENSAL * sobrevive(idade);
    }
    return total;
  }
  return 0;
}

/** Metas de kWh/mês do Energy definidas pelo Diretor; fora delas vale o forecast (vendas do mês x kWh por venda). */
export const META_KWH_FIXA: Record<string, Record<string, number>> = { "vorp-energy": { "2026-11": 120000 } };

/** Meta de kWh vendidos no mês (só Energy), ou 0. */
export function metaKwhForecast(slug: string, ano: number, mes: number): number {
  if (slug !== "vorp-energy") return 0;
  const i = indiceMes(ano, mes);
  const p = PARAMETROS[slug];
  if (!p || i < 0) return 0;
  return META_KWH_FIXA[slug]?.[chaveMes(i)] ?? vendasDoMes(p, i).total * ENERGY_KWH_POR_VENDA;
}

/** Parte da meta de recebimento que é setup/implantação (só Match Sales): vendas do mês x R$ 2.500. */
export function metaSetupForecast(slug: string, ano: number, mes: number): number {
  if (slug !== "matchsales") return 0;
  const p = PARAMETROS[slug];
  const i = indiceMes(ano, mes);
  if (!p || i < 0) return 0;
  const fixa = mrrFixa(slug, ano, mes);
  if (fixa !== undefined) return Math.max(0, metaForecast(slug, ano, mes) - fixa);
  return vendasDoMes(p, i).total * MATCH_SETUP;
}

/** Meta de MRR (R$) do mês — só Vorp e MatchSales têm contrato recorrente. É a parte recorrente da meta de recebimento (sem o setup). */
export function metaMrrForecast(slug: string, ano: number, mes: number): number {
  if (slug !== "vorp" && slug !== "matchsales") return 0;
  const p = PARAMETROS[slug];
  const i = indiceMes(ano, mes);
  if (!p || i < 0) return 0;
  const fixa = mrrFixa(slug, ano, mes);
  if (fixa !== undefined) return fixa;
  const vendas = Array.from({ length: i + 1 }, (_, j) => vendasDoMes(p, j).total);
  const ticket = slug === "vorp" ? VORP_TICKET_MENSAL : MATCH_TICKET_MENSAL;
  return vendas.reduce((acc, v, j) => acc + v * ticket * Math.pow(1 - p.churn, i - j), 0);
}
