// Recorrências de um mês: quais contratos têm recorrência prevista e quanto cada pessoa recebe. O Diretor valida um a um
// no fechamento; só o confirmado entra na comissão. Acrópole e Galácticos.
import type { SupabaseClient } from "@supabase/supabase-js";
import { canalComissaoMatch, comissaoDaVenda, crmNaVorp, FINANCE_LIDERES_OUTRA_BU, indicadorDaVenda, MATCH_COMISSAO_10_SEMPRE, type Canal, type ContextoNegocio, type PapelComissao } from "@/lib/comissao-negocio";
import { ehSinalDePlano, mesesPagosDaVenda, planoVorp, somaMesesData } from "@/lib/sdr-negocio";
import { buscarDecisoesRecorrencia, type DecisaoRecorrencia } from "@/lib/auditoria-comissao";
import { buscarValidacoes, mapaDeSaidas, type StatusRecorrencia, type ValidacaoRecorrencia } from "@/lib/recorrencia-validacoes";

export const NEGOCIOS_COM_RECORRENCIA = ["vorp", "matchsales"];

export type VendaRecorrente = {
  id: string;
  data: string;
  cliente: string | null;
  crm_deal_id: string | null;
  valor: number;
  mrr: number | null;
  canal: string | null;
  profile_id: string | null;
  co_closer_id?: string | null;
  indicador_id: string | null;
  primeiro_contrato: boolean | null;
  valor_antecipado?: number | null;
  valor_total_contrato?: number | null;
  valor_implantacao?: number | null;
  produto?: string | null;
  tipo_contrato?: string | null;
};

export type ContratoDoMes = {
  chave: string;
  cliente: string;
  /** Venda que define o contrato (quem vendeu, canal etc.). */
  venda: VendaRecorrente;
  /** Valor sobre o qual a recorrência é calculada. */
  base: number;
  rotulo: string;
  /** Acrópole: mensalidade de CRM, dividida pelo plano dos Galácticos. */
  crm?: boolean;
};

/** Mesma chave da carteira. */
export const chaveContrato = (v: Pick<VendaRecorrente, "cliente" | "crm_deal_id" | "data">) => (v.cliente ?? "").trim().toLowerCase() || v.crm_deal_id || v.data;

const diferencaEmMeses = (de: string, ate: string) => (Number(ate.slice(0, 4)) - Number(de.slice(0, 4))) * 12 + Number(ate.slice(5, 7)) - Number(de.slice(5, 7));

/**
 * Contratos com recorrência prevista no mês AAAA-MM (pura). Regras:
 * - o mês de uma venda lançada do cliente não gera recorrência (a venda já paga a comissão dela);
 * - plano pago de uma vez só volta com uma renovação (venda nova depois do período pago);
 * - Match: pagamento parcial não gera até a auditoria decidir; a decisão da auditoria vale mais que a regra;
 * - Acrópole acima de R$ 50 mil: parcelas do restante do 4º mês ao fim do contrato;
 * - quem saiu da base não volta nos meses seguintes, a menos que tenha venda nova depois da saída.
 */
export function contratosDoMes(
  slug: string,
  vendas: readonly VendaRecorrente[],
  mes: string,
  decisoes: ReadonlyMap<string, DecisaoRecorrencia> = new Map(),
  saidas: ReadonlyMap<string, string> = new Map(),
): ContratoDoMes[] {
  const grupos = new Map<string, VendaRecorrente[]>();
  for (const v of [...vendas].sort((a, b) => a.data.localeCompare(b.data))) {
    if (v.data.slice(0, 7) > mes) continue;
    const chave = chaveContrato(v);
    grupos.set(chave, [...(grupos.get(chave) ?? []), v]);
  }
  const saida: ContratoDoMes[] = [];
  for (const [chave, lista] of Array.from(grupos)) {
    let contrato: VendaRecorrente | null = null;
    let plano: VendaRecorrente | null = null;
    let pagoAte: string | null = null;
    let decisao: DecisaoRecorrencia | null = null;
    for (const v of lista) {
      if (!(Number(v.mrr) > 0)) continue;
      if (!contrato && v.primeiro_contrato === false) continue;
      const renovacao: boolean = !!pagoAte && v.data >= pagoAte;
      if (!plano || renovacao) {
        plano = v;
        const meses =
          crmNaVorp(slug, v.crm_deal_id)?.meses ??
          (slug === "vorp"
            ? planoVorp({ ...v, valor: Number(v.valor) }).meses
            : mesesPagosDaVenda({ ...v, valor: Number(v.valor), mrr: Number(v.mrr) }));
        pagoAte = meses > 1 ? somaMesesData(v.data, meses) : null;
        if (renovacao) decisao = null;
      }
      if (v.primeiro_contrato !== false || renovacao) contrato = v;
      decisao = decisoes.get(v.id) ?? decisao;
    }
    if (!contrato || !plano) continue;
    if (lista.some((v) => v.data.slice(0, 7) === mes)) continue;
    const saiuEm = saidas.get(chave);
    if (saiuEm && saiuEm < mes && lista[lista.length - 1].data.slice(0, 7) <= saiuEm) continue;
    if (plano.data.slice(0, 7) >= mes) continue;

    const mrr = Number(contrato.mrr);
    const add = (base: number, rotulo: string) => saida.push({ chave, cliente: contrato!.cliente ?? "—", venda: contrato!, base, rotulo });
    if (decisao) {
      if (decisao.recorrencia === "gera" && !(decisao.inicio && mes < decisao.inicio.slice(0, 7))) add(mrr, "Mensalidade (definida na auditoria)");
      continue;
    }
    const crm = crmNaVorp(slug, plano.crm_deal_id);
    if (crm) {
      const n = diferencaEmMeses(somaMesesData(plano.data, 1), mes) + 1;
      if (crm.parcelas && n >= 1 && n <= crm.parcelas.quantidade) {
        saida.push({ chave, cliente: contrato.cliente ?? "—", venda: plano, base: crm.parcelas.valor, rotulo: `CRM · mensalidade ${n} de ${crm.parcelas.quantidade}`, crm: true });
      }
      continue;
    }
    if (slug === "vorp") {
      const p = planoVorp({ ...plano, valor: Number(plano.valor) });
      if (p.parcela) {
        const n = diferencaEmMeses(somaMesesData(plano.data, 3), mes) + 1;
        if (n >= 1 && n <= p.parcela.quantidade) add(p.parcela.valor, `Parcela ${n} de ${p.parcela.quantidade}`);
        continue;
      }
      if (p.meses === 1) add(mrr, "Mensalidade");
      continue;
    }
    if (pagoAte) continue; // pago de uma vez: só com renovação
    if (ehSinalDePlano({ ...plano, valor: Number(plano.valor), mrr: Number(plano.mrr) })) continue;
    add(mrr, "Mensalidade");
  }
  return saida.sort((a, b) => a.cliente.localeCompare(b.cliente, "pt-BR"));
}

export type ParteRecorrencia = { profileId: string; papel: PapelComissao; pct: number; valor: number };

/** Quanto cada pessoa recebe numa recorrência: a mesma regra de uma venda, sobre o valor da recorrência (pura). */
export function partesDaRecorrencia(slug: string, contrato: ContratoDoMes, ctx: ContextoNegocio, closerCargo: string | null, canal: Canal | null): ParteRecorrencia[] {
  const v = contrato.venda;
  const linhas = comissaoDaVenda(
    slug,
    {
      id: v.id,
      valor: contrato.base,
      canal,
      closerId: v.profile_id as string,
      closerCargo,
      indicadorId: indicadorDaVenda(slug, v),
      coCloserId: v.co_closer_id ?? null,
      mrr: Number(v.mrr),
      primeiroContrato: true,
      crm: contrato.crm ? { recebido: null, implantacao: 0, meses: 1, parcelas: null } : null,
    },
    ctx,
  );
  const porPessoa = new Map<string, ParteRecorrencia>();
  for (const l of linhas) {
    if (!l.beneficiarioId) continue;
    const p = porPessoa.get(l.beneficiarioId) ?? { profileId: l.beneficiarioId, papel: l.papel, pct: 0, valor: 0 };
    p.pct += l.pct;
    p.valor += l.valor;
    porPessoa.set(l.beneficiarioId, p);
  }
  return Array.from(porPessoa.values())
    .map((p) => ({ ...p, valor: Math.round(p.valor * 100) / 100 }))
    .sort((a, b) => b.valor - a.valor);
}

export type ItemRecorrencia = {
  negocioId: string;
  slug: string;
  negocioNome: string;
  chave: string;
  cliente: string;
  rotulo: string;
  base: number;
  status: StatusRecorrencia;
  partes: (ParteRecorrencia & { nome: string })[];
};

/** Lista do mês com a situação de cada uma. Confirmada mostra os valores gravados na confirmação. Cliente de serviço. */
export async function buscarRecorrenciasDoMes(admin: SupabaseClient, ano: number, mes: number): Promise<{ itens: ItemRecorrencia[]; semTabela: boolean }> {
  const mesTexto = `${ano}-${String(mes).padStart(2, "0")}`;
  const fimExcl = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
  const { data: negocios, error: erroNegocios } = await admin.from("negocios").select("id, slug, nome, equipe_nome").eq("status", "ativo").in("slug", NEGOCIOS_COM_RECORRENCIA).order("ordem");
  if (erroNegocios) throw new Error("Erro lendo os negócios: " + erroNegocios.message);
  const ids = (negocios ?? []).map((n) => n.id as string);
  const colunas = "id, negocio_id, data, cliente, crm_deal_id, valor, mrr, canal, profile_id, indicador_id, primeiro_contrato, valor_antecipado, valor_total_contrato, valor_implantacao, produto, tipo_contrato, co_closer_id";
  const [vendas, { data: membros }, { data: perfis }, decisoes, { validacoes, semTabela }] = await Promise.all([
    admin.from("vendas").select(colunas).in("negocio_id", ids).lt("data", fimExcl).order("data").range(0, 19999),
    admin.from("profile_negocios").select("negocio_id, profile_id, cargo").in("negocio_id", ids),
    admin.from("profiles").select("id, full_name, role, ativo"),
    buscarDecisoesRecorrencia(admin),
    buscarValidacoes(admin, ids),
  ]);
  if (vendas.error) throw new Error("Erro lendo as vendas para a recorrência: " + vendas.error.message);
  const todas = (vendas.data ?? []) as unknown as (VendaRecorrente & { negocio_id: string })[];

  const nomePor = new Map((perfis ?? []).map((p) => [p.id as string, p.full_name as string]));
  const diretorId = ((perfis ?? []).find((p) => p.role === "diretor" && p.ativo)?.id as string | undefined) ?? null;
  const comissao10 = new Set((perfis ?? []).filter((p) => MATCH_COMISSAO_10_SEMPRE.includes(p.full_name as string)).map((p) => p.id as string));
  const lideresOutraBu = new Set((perfis ?? []).filter((p) => FINANCE_LIDERES_OUTRA_BU.includes(p.full_name as string)).map((p) => p.id as string));
  const comNome = (partes: ParteRecorrencia[]) => partes.map((p) => ({ ...p, nome: nomePor.get(p.profileId) ?? "—" }));

  const itens: ItemRecorrencia[] = [];
  for (const n of negocios ?? []) {
    const slug = n.slug as string;
    const negocioNome = (n.equipe_nome as string | null) || (n.nome as string);
    const doNegocio = todas.filter((v) => v.negocio_id === n.id);
    const membrosN = (membros ?? []).filter((m) => m.negocio_id === n.id);
    const head = membrosN.find((m) => m.cargo === "head");
    const ctx: ContextoNegocio = {
      headId: head && head.profile_id !== diretorId ? (head.profile_id as string) : null,
      diretorId,
      membrosIds: new Set(membrosN.map((m) => m.profile_id as string)),
      comissao10Sempre: comissao10,
      lideresOutraBu,
    };
    const contratos = contratosDoMes(slug, doNegocio, mesTexto, slug === "matchsales" ? decisoes : new Map(), mapaDeSaidas(validacoes, n.id as string));

    // Match: o canal da comissão segue o funil do Ganho, como na venda.
    const etapaPorDeal = new Map<string, string>();
    const deals = contratos.map((c) => c.venda.crm_deal_id).filter((d): d is string => !!d);
    if (slug === "matchsales" && deals.length > 0) {
      const { data } = await admin.from("crm_deals").select("deal_id, stage_id").in("deal_id", deals);
      for (const d of data ?? []) etapaPorDeal.set(d.deal_id as string, d.stage_id as string);
    }

    const doMes = new Map(validacoes.filter((v) => v.negocio_id === n.id && v.mes.slice(0, 7) === mesTexto).map((v) => [v.chave, v] as const));
    const daValidacao = (v: ValidacaoRecorrencia) =>
      comNome(v.valores.map((x) => ({ profileId: x.profile_id, papel: x.papel as PapelComissao, pct: Number(x.pct), valor: Number(x.valor) })));
    for (const c of contratos) {
      const validacao = doMes.get(c.chave);
      doMes.delete(c.chave);
      const canalVenda = (c.venda.canal as Canal | null) ?? null;
      const canal = slug === "matchsales" ? canalComissaoMatch(canalVenda, c.venda.crm_deal_id ? etapaPorDeal.get(c.venda.crm_deal_id) : undefined) : canalVenda;
      const cargo = (membrosN.find((m) => m.profile_id === c.venda.profile_id)?.cargo as string | undefined) ?? null;
      const confirmada = validacao?.status === "confirmada";
      itens.push({
        negocioId: n.id as string,
        slug,
        negocioNome,
        chave: c.chave,
        cliente: c.cliente,
        rotulo: c.rotulo,
        base: confirmada ? validacao!.base : c.base,
        status: validacao?.status ?? "pendente",
        partes: confirmada ? daValidacao(validacao!) : comNome(partesDaRecorrencia(slug, c, ctx, cargo, canal)),
      });
    }
    // Validada e depois fora da regra (venda alterada ou apagada no CRM): continua na lista, para conferir ou desfazer.
    for (const v of Array.from(doMes.values())) {
      itens.push({ negocioId: n.id as string, slug, negocioNome, chave: v.chave, cliente: v.cliente ?? v.chave, rotulo: "Fora da regra atual · confira", base: v.base, status: v.status, partes: daValidacao(v) });
    }
  }
  return { itens, semTabela };
}
