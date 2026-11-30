// Visão do SDR (pré-vendas) num negócio com CRM: pace de reuniões agendadas e realizadas, no-show,
// RQA (Reunião Qualificada Agendada), vendas originadas e a tabela diária etapa por etapa (como o Pace
// da Matri). Pedido do Diretor, 17/11/2026, para o SDR da Acrópole (Vorp).
//
// De onde vem cada número:
//  - agendadas, realizadas e vendas da pessoa: o ranking de pré-vendas da sincronização (quem era o
//    responsável pelo lead no agendamento), com a meta do forecast dividida entre o time do canal
//    (TIMES_POR_CANAL, em pace-esforco.ts);
//  - no-show e RQA: a base da Auditoria comercial (mesmo "pré-vendas" do ranking). O RQA é o campo
//    "RQA validada" que o closer preenche no Pipefácil: "sim" = validada, "não" = recusada, vazio =
//    aguardando validação;
//  - vendas em MRR e recebido: tabela vendas, onde a pessoa é o SDR (indicador) ou quem fechou.
import { crmNaVorp, percentuais, VORP_TRAVA_ACIMA_DE } from "@/lib/comissao-negocio";
import { buscarValidacoes, mapaDeSaidas } from "@/lib/recorrencia-validacoes";
import { buscarDecisoesRecorrencia, type DecisaoRecorrencia } from "@/lib/auditoria-comissao";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CanalPortal } from "@/lib/integracoes/config";
import type { AuditoriaGravada, LeadAuditoria } from "@/lib/integracoes/auditoria";
import { buscarEsforcoNegocio, diasUteisDoMes, type EtapaEsforco, type PreVendasPace } from "@/lib/pace-esforco";
import { calcularPace, limitesDoMes } from "@/lib/pace-negocio";
import type { ItemComissao } from "@/lib/comissao-negocio";
import { hojeBR } from "@/lib/data-br";

/** Cargos de pré-vendas no negócio (quem agenda reunião). */
export const CARGOS_PRE_VENDAS = ["sdr", "bdr", "pre_vendas"];

/**
 * Valor de cada RQA validada, por canal do lead. Vorp: R$ 20 no outbound e R$ 10 no inbound (regra
 * anotada em comissao-negocio.ts; a validação fica para o fim do mês). Referido e Eventos pagam como inbound.
 */
export const RQA_VALOR: Record<string, Record<CanalPortal, number>> = {
  vorp: { outbound: 20, inbound: 10, indicacao: 10, eventos: 10 },
};

/**
 * SDRs que também ajudam na gestão dos outros SDRs (pedido do Diretor, 2026-11-24): além da visão de pré-vendas, veem o
 * Mural de gestão do time, o pace do time, o esforço do 3C Plus e a auditoria. Comissão e compromisso seguem os de SDR.
 * Jorge Abudi.
 */
export const GESTORES_DE_SDRS = ["b79e3182-a019-4f17-862a-14972718f604"];
export const ehGestorDeSdrs = (profileId: string | null | undefined) => !!profileId && GESTORES_DE_SDRS.includes(profileId);

/** Negócios com a visão do pré-vendas (Mural, Pace, Produção). Só a Acrópole paga RQA. */
export const SLUGS_PAINEL_SDR = ["vorp", "matchsales"];
export function temPainelSdr(slug: string): boolean {
  return SLUGS_PAINEL_SDR.includes(slug);
}
export function temRqa(slug: string): boolean {
  return !!RQA_VALOR[slug];
}

// ------------------------------------------------------------------ nomes (portal x Pipefácil)

function tokens(nome: string): string[] {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z ]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !["de", "da", "do", "das", "dos", "e"].includes(t));
}

/** Mesmo primeiro nome e mesmo último sobrenome (ex.: "Vinícius Ferreira" = "Vinícius Anastácio Ferreira"). */
export function mesmaPessoa(a: string, b: string): boolean {
  const ta = tokens(a);
  const tb = tokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  if (ta[0] !== tb[0]) return false;
  if (ta.length === 1 || tb.length === 1) return ta.length === tb.length;
  return ta[ta.length - 1] === tb[tb.length - 1];
}

/**
 * Usuário do Pipefácil de uma pessoa do portal. Primeiro pelo vínculo de e-mail gravado na sincronização
 * (`perfis`: usuário do Pipefácil → perfil do portal); sem ele, pelo nome.
 */
export function usuarioCrmDoPerfil(
  perfis: Record<string, string> | null,
  nomes: Record<string, string>,
  profileId: string,
  nomePerfil: string,
): string | null {
  for (const [usuario, perfil] of Object.entries(perfis ?? {})) if (perfil === profileId) return usuario;
  const achados = Object.entries(nomes).filter(([, nome]) => mesmaPessoa(nome, nomePerfil));
  return achados.length === 1 ? achados[0][0] : null;
}

// ------------------------------------------------------------------ reuniões, no-show e RQA

export type StatusRqa = "validada" | "aguardando" | "recusada";

export function statusRqa(valor: string | null): StatusRqa {
  if (!valor || !valor.trim()) return "aguardando";
  if (/^(sim|true|s|validad|aprovad|yes)/i.test(valor.trim())) return "validada";
  if (/^(n[aã]o|false|n|recusad|reprovad|no)\b/i.test(valor.trim())) return "recusada";
  return "aguardando";
}

export type ReuniaoSdr = {
  id: string;
  nome: string;
  empresa: string | null;
  canal: string;
  agendadaEm: string | null;
  realizadaEm: string | null;
  closer: string | null;
  rqa: StatusRqa;
  /** Valor da RQA pelo canal do lead (pago só se validada). */
  valorRqa: number;
};

/** Reunião agendada que ainda não aconteceu (nem no-show, nem cancelada). */
export type ReuniaoFutura = {
  id: string;
  nome: string;
  empresa: string | null;
  canal: string;
  agendadaEm: string | null;
  /** Data e hora da reunião (campo "Reunião agendada" do Pipefácil), em ISO quando deu para ler. */
  quando: string | null;
  /** O valor do campo como veio, quando não deu para ler como data. */
  quandoTexto: string | null;
  /** Quem agendou (visão do closer). */
  sdr?: string | null;
  /** Com quem é a reunião (visão do SDR/BDR): o closer, ou a pessoa para quem o lead foi repassado. */
  com?: string | null;
  /** Reunião para reagendar: a data já passou e o lead segue em "Reunião Agendada", ou o lead está em No Show. */
  motivo?: "data_passada" | "no_show";
};

/**
 * Separa as reuniões em aberto em "a acontecer" (hoje em diante, ou sem data) e "para reagendar" (a data já passou e o lead
 * continua agendado, ou está em No Show) (pura). `mapa` monta cada item; as mais atrasadas vêm primeiro em reagendar.
 */
export function separarReunioes(leads: LeadAuditoria[], hoje: string, mapa: (l: LeadAuditoria, quando: string | null) => ReuniaoFutura): { aAcontecer: ReuniaoFutura[]; reagendar: ReuniaoFutura[] } {
  const aAcontecer: ReuniaoFutura[] = [];
  const reagendar: ReuniaoFutura[] = [];
  for (const l of leads) {
    if (l.situacao !== "a_acontecer" && l.situacao !== "no_show") continue;
    const quando = lerDataReuniao(l.reuniaoMarcada);
    const dia = quando ? dataBR(quando) : null;
    if (l.situacao === "no_show") reagendar.push({ ...mapa(l, quando), motivo: "no_show" });
    else if (dia && dia < hoje) reagendar.push({ ...mapa(l, quando), motivo: "data_passada" });
    else aAcontecer.push(mapa(l, quando));
  }
  const porData = (a: ReuniaoFutura, b: ReuniaoFutura) => (a.quando ?? "9999").localeCompare(b.quando ?? "9999");
  return { aAcontecer: aAcontecer.sort(porData), reagendar: reagendar.sort(porData) };
}

/**
 * Lê o campo de data da reunião: ISO, "dd/mm/aaaa" ou "dd/mm/aaaa hh:mm". Data e hora sem fuso (como o "Data da Reunião" do
 * Pipefácil, ex.: "2026-11-23T13:00") são horário de Brasília; o servidor roda em UTC e antes lia a hora como UTC (13h virava 10h).
 */
export function lerDataReuniao(v: string | null): string | null {
  if (!v) return null;
  const s = v.trim();
  const br = /^(\d{2})\/(\d{2})\/(\d{4})(?:[ T,]+(\d{1,2}):(\d{2}))?/.exec(s);
  if (br) {
    const [, d, m, a, h = "00", mi = "00"] = br;
    return new Date(`${a}-${m}-${d}T${h.padStart(2, "0")}:${mi}:00-03:00`).toISOString();
  }
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const semFuso = /^[0-9]{4}-[0-9]{2}-[0-9]{2}[T ][0-9]{2}:[0-9]{2}(?::[0-9]{2}(?:[.][0-9]+)?)?$/.test(s);
    const t = Date.parse(s.length === 10 ? `${s}T00:00:00-03:00` : semFuso ? `${s.replace(" ", "T")}-03:00` : s);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }
  return null;
}

export type ResumoReunioes = {
  /** Reuniões dele ainda por acontecer (de hoje em diante, ou sem data), da mais próxima para a mais distante. */
  aAcontecer: ReuniaoFutura[];
  /** Reuniões para reagendar: data passada sem desfecho no CRM, ou No Show. */
  reagendar: ReuniaoFutura[];
  /** Reuniões realizadas no mês (pela data em que foram realizadas), com o status da RQA. */
  realizadas: ReuniaoSdr[];
  noShow: { qtd: number; base: number; pct: number | null };
  rqa: { validadas: number; aguardando: number; recusadas: number; valorValidado: number; valorAguardando: number };
};

/** Lead que o pré-vendas/BDR repassou: o responsável de hoje, quando não é quem agendou (no Match o campo closer quase não é preenchido). */
function repassadoPara(l: Pick<LeadAuditoria, "responsavel" | "preVendas">): string | null {
  return l.responsavel && l.responsavel !== l.preVendas ? l.responsavel : null;
}

const noMes = (iso: string | null, inicio: string, fimExcl: string) => !!iso && iso.slice(0, 10) >= inicio && iso.slice(0, 10) < fimExcl;
/** Instantes da auditoria vêm em UTC; a data do Brasil é UTC-3. */
const dataBR = (iso: string | null) =>
  !iso ? null : iso.length <= 10 ? iso : new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

/**
 * Resumo das reuniões de um pré-vendas no mês (pura).
 * No-show: das reuniões que ele agendou no mês e que já tiveram desfecho (realizada ou no-show), quantas
 * foram no-show. RQA: as reuniões realizadas no mês, com o status preenchido pelo closer.
 */
export function resumirReunioes(leads: LeadAuditoria[], nomeCrm: string, slug: string, ano: number, mes: number, hoje: string = hojeBR()): ResumoReunioes {
  const { inicio, fim } = limitesDoMes(ano, mes);
  const fimExcl = new Date(Date.parse(fim + "T00:00:00Z") + 86400_000).toISOString().slice(0, 10);
  const valores = RQA_VALOR[slug] ?? { outbound: 0, inbound: 0, indicacao: 0, eventos: 0 };
  const meus = leads.filter((l) => l.preVendas === nomeCrm);

  const agendadas = meus.filter((l) => noMes(dataBR(l.agendadaEm), inicio, fimExcl));
  const comDesfecho = agendadas.filter((l) => l.situacao === "realizada" || l.situacao === "no_show");
  const qtdNoShow = comDesfecho.filter((l) => l.situacao === "no_show").length;

  const realizadas: ReuniaoSdr[] = meus
    .filter((l) => noMes(dataBR(l.realizadaEm), inicio, fimExcl))
    .map((l) => ({
      id: l.id,
      nome: l.nome,
      empresa: l.empresa,
      canal: l.canal,
      agendadaEm: dataBR(l.agendadaEm),
      realizadaEm: dataBR(l.realizadaEm),
      closer: l.closer ?? l.vendedor ?? repassadoPara(l),
      rqa: statusRqa(l.rqa),
      valorRqa: valores[l.canal as CanalPortal] ?? 0,
    }))
    .sort((a, b) => (b.realizadaEm ?? "").localeCompare(a.realizadaEm ?? ""));

  const { aAcontecer, reagendar } = separarReunioes(meus, hoje, (l, quando) => ({
    id: l.id,
    nome: l.nome,
    empresa: l.empresa,
    canal: l.canal,
    agendadaEm: dataBR(l.agendadaEm),
    quando,
    quandoTexto: quando ? null : l.reuniaoMarcada,
    com: l.closer ?? repassadoPara(l),
  }));

  const de = (s: StatusRqa) => realizadas.filter((r) => r.rqa === s);
  return {
    aAcontecer,
    reagendar,
    realizadas,
    noShow: { qtd: qtdNoShow, base: comDesfecho.length, pct: comDesfecho.length > 0 ? qtdNoShow / comDesfecho.length : null },
    rqa: {
      validadas: de("validada").length,
      aguardando: de("aguardando").length,
      recusadas: de("recusada").length,
      valorValidado: de("validada").reduce((s, r) => s + r.valorRqa, 0),
      valorAguardando: de("aguardando").reduce((s, r) => s + r.valorRqa, 0),
    },
  };
}

/**
 * Soma dos pré-vendas (SDRs) do negócio como se fossem uma pessoa só: a meta é a soma das metas individuais e o
 * realizado, a união dos leads de cada um. Usada na visão do closer (pura).
 */
export function somarPreVendas(lista: PreVendasPace[], ctx: { ano: number; mes: number; hoje: string }): PreVendasPace {
  const indicadores = {} as PreVendasPace["indicadores"];
  for (const e of ["reunioes_agendadas", "reunioes_realizadas", "vendas"] as EtapaEsforco[]) {
    const leads = lista.flatMap((p) => p.indicadores[e].leads ?? []).sort((a, b) => a.data.localeCompare(b.data));
    const meta = lista.reduce((s, p) => s + p.indicadores[e].pace.meta, 0);
    indicadores[e] = { pace: calcularPace({ meta, recebido: leads.length, ...ctx }), canais: [], leads };
  }
  return { id: "todos", nome: "Todos os SDRs", indicadores, ideal: { realizadas: null, vendas: null } };
}

// ------------------------------------------------------------------ tabela diária (Pace da Matri)

export type EtapaDiaria = { chave: string; label: string; meta: number; datas: string[] };
export type CelulaDia = { real: number; meta: number; acum: number | null };
export type LinhaDiaria = { data: string; diaSemana: string; util: boolean; futuro: boolean; celulas: CelulaDia[] };

const DIAS_SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/**
 * Uma linha por dia do mês e, por etapa: realizado do dia, meta do dia (meta do mês ÷ dias úteis, só em
 * dia útil), e acumulado = soma corrida de (realizado − meta), a mesma conta do Pace da Matri. Dias que
 * ainda não chegaram ficam sem acumulado. O total traz o mês: realizado, meta e o acumulado até hoje (pura).
 */
export function tabelaDiaria(etapas: EtapaDiaria[], ano: number, mes: number, hoje: string): { linhas: LinhaDiaria[]; total: CelulaDia[] } {
  const { inicio, fim } = limitesDoMes(ano, mes);
  const uteis = new Set(diasUteisDoMes(ano, mes));
  const porDia = etapas.map((e) => {
    const m = new Map<string, number>();
    for (const d of e.datas) m.set(d.slice(0, 10), (m.get(d.slice(0, 10)) ?? 0) + 1);
    return m;
  });
  const acum = etapas.map(() => 0);
  const total: CelulaDia[] = etapas.map(() => ({ real: 0, meta: 0, acum: 0 }));
  const linhas: LinhaDiaria[] = [];
  for (let t = Date.parse(inicio + "T00:00:00Z"); t <= Date.parse(fim + "T00:00:00Z"); t += 86400_000) {
    const data = new Date(t).toISOString().slice(0, 10);
    const util = uteis.has(data);
    const futuro = data > hoje;
    const celulas = etapas.map((e, i) => {
      const real = porDia[i].get(data) ?? 0;
      const meta = util && uteis.size > 0 ? e.meta / uteis.size : 0;
      total[i].real += real;
      total[i].meta += meta;
      if (futuro) return { real, meta, acum: null };
      acum[i] += real - meta;
      total[i].acum = acum[i];
      return { real, meta, acum: acum[i] };
    });
    linhas.push({ data, diaSemana: DIAS_SEMANA[new Date(t).getUTCDay()], util, futuro, celulas });
  }
  return { linhas, total };
}

// ------------------------------------------------------------------ busca

export const ROTULO_ETAPA: Record<EtapaEsforco, string> = {
  reunioes_agendadas: "Reuniões agendadas",
  reunioes_realizadas: "Reuniões realizadas",
  vendas: "Vendas originadas",
};

export type VendaSdr = { id: string; data: string; cliente: string | null; valor: number; mrr: number | null; canal: string | null };

export type PainelSdr = {
  slug: string;
  usuarioCrm: string | null;
  nomeCrm: string | null;
  /** Pace da pessoa (agendadas, realizadas e vendas, com a meta do canal dividida pelo time). null = fora dos times. */
  pv: PreVendasPace | null;
  reunioes: ResumoReunioes | null;
  /** Auditoria gravada (data da última sincronização). */
  atualizadoEm: string | null;
  vendas: { lista: VendaSdr[]; recebido: number; mrr: number };
};

/** Lê tudo o que a visão do SDR precisa. `admin`: só depois de conferir que a pessoa vista é do negócio. */
export async function buscarPainelSdr(
  admin: SupabaseClient,
  negocio: { id: string; slug: string },
  pessoa: { id: string; nome: string },
  ctx: { ano: number; mes: number; hoje: string },
): Promise<PainelSdr> {
  const { inicio, fim } = limitesDoMes(ctx.ano, ctx.mes);
  const fimExcl = new Date(Date.parse(fim + "T00:00:00Z") + 86400_000).toISOString().slice(0, 10);
  const [esforco, { data: mb }, { data: pf }, { data: au }, { data: vendas }] = await Promise.all([
    buscarEsforcoNegocio(admin, negocio.slug, negocio.id, ctx),
    admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${negocio.slug}:membros`).maybeSingle(),
    admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${negocio.slug}:perfis`).maybeSingle(),
    admin.from("integracao_estado").select("valor").eq("chave", `auditoria:${negocio.slug}`).maybeSingle(),
    admin
      .from("vendas")
      .select("id, data, cliente, valor, mrr, canal")
      .eq("negocio_id", negocio.id)
      .or(`indicador_id.eq.${pessoa.id},profile_id.eq.${pessoa.id}`)
      .gte("data", inicio)
      .lt("data", fimExcl)
      .order("data", { ascending: false }),
  ]);
  const nomes = (mb?.valor as Record<string, string> | null) ?? {};
  const usuarioCrm = usuarioCrmDoPerfil((pf?.valor as Record<string, string> | null) ?? null, nomes, pessoa.id, pessoa.nome);
  const nomeCrm = usuarioCrm ? nomes[usuarioCrm] ?? null : null;
  const auditoria = (au?.valor as AuditoriaGravada | null) ?? null;
  const lista: VendaSdr[] = (vendas ?? []).map((v) => ({
    id: v.id as string,
    data: v.data as string,
    cliente: (v.cliente as string | null) ?? null,
    valor: Number(v.valor ?? 0),
    mrr: v.mrr == null ? null : Number(v.mrr),
    canal: (v.canal as string | null) ?? null,
  }));
  return {
    slug: negocio.slug,
    usuarioCrm,
    nomeCrm,
    pv: (usuarioCrm && esforco?.preVendas.find((p) => p.id === usuarioCrm)) || null,
    reunioes: nomeCrm && auditoria ? resumirReunioes(auditoria.leads ?? [], nomeCrm, negocio.slug, ctx.ano, ctx.mes, ctx.hoje) : null,
    atualizadoEm: auditoria?.atualizado_em ?? null,
    vendas: { lista, recebido: lista.reduce((s, v) => s + v.valor, 0), mrr: lista.reduce((s, v) => s + (v.mrr ?? 0), 0) },
  };
}

/** Vínculo de pré-vendas da pessoa num negócio com painel de SDR (o principal primeiro). null = não tem. */
export async function vinculoPreVendas(
  supabase: SupabaseClient,
  profileId: string,
): Promise<{ id: string; slug: string; nome: string; equipe_nome: string | null } | null> {
  const { data } = await supabase
    .from("profile_negocios")
    .select("cargo, principal, negocios(id, slug, nome, equipe_nome, status)")
    .eq("profile_id", profileId);
  type N = { id: string; slug: string; nome: string; equipe_nome: string | null; status: string };
  type L = { cargo: string; principal: boolean; negocios: N | N[] | null };
  const achado = ((data ?? []) as unknown as L[])
    .map((l) => ({ ...l, n: Array.isArray(l.negocios) ? l.negocios[0] : l.negocios }))
    .filter((l) => l.n && l.n.status === "ativo" && CARGOS_PRE_VENDAS.includes(l.cargo) && temPainelSdr(l.n.slug))
    .sort((a, b) => Number(b.principal) - Number(a.principal))[0];
  return achado?.n ? { id: achado.n.id, slug: achado.n.slug, nome: achado.n.nome, equipe_nome: achado.n.equipe_nome } : null;
}

/**
 * Acrópole: o que o pagamento adiantado já cobre (pura). Até R$ 50 mil a comissão sai toda no adiantamento e a
 * recorrência só existe se o cliente renovar depois dos meses pagos. Acima disso a venda paga até 3 mensalidades e o
 * restante do contrato é dividido pelos meses que faltam, entrando na carteira mês a mês a partir do 4º.
 */
export function planoVorp(v: { valor: number; mrr: number | null; valor_antecipado?: number | null; valor_total_contrato?: number | null; tipo_contrato?: string | null }): {
  /** Meses cobertos desde a venda (1 = mensal). */
  meses: number;
  /** Só acima de R$ 50 mil: parcela do restante e quantas são. */
  parcela: { valor: number; quantidade: number } | null;
} {
  const mrr = Number(v.mrr ?? 0);
  if (!(mrr > 0)) return { meses: 1, parcela: null };
  const adiantado = Number(v.valor_antecipado ?? v.valor);
  const tamanho = Math.max(Number(v.valor_total_contrato ?? 0), adiantado, Number(v.valor));
  if (tamanho > VORP_TRAVA_ACIMA_DE && adiantado > 3 * mrr) {
    const doTipo = DICA_PLANO.find(([re]) => re.test(v.tipo_contrato ?? ""))?.[1] ?? 1;
    // Sem tipo de contrato no CRM, o prazo é o total dividido pela mensalidade.
    const meses = doTipo > 1 ? doTipo : Math.round(tamanho / mrr);
    if (meses > 3) return { meses, parcela: { valor: (tamanho - 3 * mrr) / (meses - 3), quantidade: meses - 3 } };
  }
  return { meses: Math.max(1, Math.round(adiantado / mrr)), parcela: null };
}

const mesAno = (iso: string) => iso.slice(5, 7) + "/" + iso.slice(0, 4);

/** A venda gera recorrência? Match Sales: plano pago de uma vez só gera depois do período pago; sinal aguarda o restante (pura). */
export function recorrenciaDaVenda(i: Pick<ItemComissao, "recebido" | "mrr" | "tipoContrato" | "implantacao" | "primeiroContrato" | "data" | "decisaoRecorrencia" | "valorAntecipado" | "valorTotalContrato" | "crmNaVorp">, hoje: string, detectarPrepago: RegraPrepago): { gera: boolean; texto: string } {
  // A decisão do Diretor na auditoria vale mais que a regra.
  const d = i.decisaoRecorrencia;
  if (d?.recorrencia === "nao_gera") return { gera: false, texto: "Não · definido na auditoria" };
  if (d?.recorrencia === "gera") {
    const futuro = !!d.inicio && hoje.slice(0, 7) < d.inicio.slice(0, 7);
    return { gera: true, texto: "Sim · " + (futuro ? "a partir de " + d.inicio!.slice(5, 7) + "/" + d.inicio!.slice(0, 4) : "mensal") + " (auditoria)" };
  }
  const crm = i.crmNaVorp;
  if (crm?.parcelas) return { gera: true, texto: "Sim · CRM: " + crm.parcelas.quantidade + " mensalidades na carteira, a partir de " + mesAno(somaMesesData(i.data, 1)) };
  if (crm) return { gera: false, texto: "Não · CRM pago " + crm.meses + " meses, só se renovar a partir de " + mesAno(somaMesesData(i.data, crm.meses)) };
  if (!(Number(i.mrr) > 0) || !i.primeiroContrato) return { gera: false, texto: "Não · sem mensalidade" };
  if (detectarPrepago === "vorp") {
    const plano = planoVorp({ valor: i.recebido, mrr: i.mrr, valor_antecipado: i.valorAntecipado, valor_total_contrato: i.valorTotalContrato, tipo_contrato: i.tipoContrato });
    if (plano.parcela) return { gera: true, texto: "Sim · " + plano.parcela.quantidade + " parcelas na carteira, a partir de " + mesAno(somaMesesData(i.data, 3)) };
    if (plano.meses > 1) return { gera: false, texto: "Não · pago " + plano.meses + " meses, só se renovar a partir de " + mesAno(somaMesesData(i.data, plano.meses)) };
    return { gera: true, texto: "Sim · mensal" };
  }
  if (!detectarPrepago) return { gera: true, texto: "Sim · mensal" };
  const dados = { valor: i.recebido, mrr: i.mrr, valor_implantacao: i.implantacao, tipo_contrato: i.tipoContrato };
  const meses = mesesPagosDaVenda(dados);
  if (meses > 1) {
    const ate = somaMesesData(i.data, meses);
    if (hoje < ate) return { gera: false, texto: "Não · pago " + meses + " meses, recorrência a partir de " + ate.slice(5, 7) + "/" + ate.slice(0, 4) };
  }
  if (ehSinalDePlano(dados)) return { gera: false, texto: "Não por enquanto · pagamento parcial do plano, aguarda o restante" };
  return { gera: true, texto: "Sim · mensal" };
}

// ------------------------------------------------------------------ carteira de recorrência

/** Como tratar pagamento adiantado: true = Match Sales; "vorp" = Acrópole; false = não trata. */
export type RegraPrepago = boolean | "vorp";

export type ContratoCarteira = {
  chave: string;
  cliente: string;
  canal: string | null;
  papel: "sdr" | "closer" | "head";
  /** Gestão: quem fechou o contrato (nome). */
  dono?: string | null;
  /** A pessoa vendeu e também leva gestão: soma a gestão ao % da venda (Head em dupla: metade). */
  somaGestao?: boolean;
  /** Diretor presente na venda: a gestão somada é inteira. */
  gestaoCheia?: boolean;
  desde: string;
  ultimo: string;
  mrr: number;
  /** % da pessoa sobre cada MRR recebido (regra do negócio para o papel e o canal). */
  pct: number;
  porMes: number;
  recebidoNoMes: number;
  ativo: boolean;
  /** A venda teve pré-vendas (muda o % do executivo no Match Sales). */
  comIndicador: boolean;
  /** Meses de contrato já pagos de uma vez (plano semestral/anual pago à vista); 1 = mensal. */
  mesesPagos: number;
  /** Até quando o contrato está pago (AAAA-MM-DD) e se ainda vale hoje: a recorrência só começa depois, se houver renovação. */
  pagoAte: string | null;
  antecipado: boolean;
  /** Plano semestral/anual com só um sinal pago: o restante entra quando for pago (a venda é atualizada) e aí vira pago antecipado. */
  sinal: boolean;
  /** Venda em dupla (Match Sales): o % da pessoa é a metade da taxa dela. */
  dupla?: boolean;
  /** Decisão do Diretor na auditoria sobre a recorrência deste contrato. */
  decisao?: DecisaoRecorrencia | null;
  /** AAAA-MM em que o Diretor marcou que o cliente saiu da base. */
  saiu?: string | null;
  /** Período pago já terminou e não houve venda nova. */
  aguardaRenovacao?: boolean;
  /** Acrópole: contrato de CRM, com o % do plano dos Galácticos. */
  crm?: boolean;
  /** Acrópole acima de R$ 50 mil: o restante do contrato pago em parcelas na carteira (`atual` = 0 antes de começar). */
  parcela?: { valor: number; quantidade: number; inicio: string; atual: number } | null;
};

/**
 * Plano de vários meses (Tipo de Contrato) em que o recebido não é o contrato inteiro nem a entrada: pagamento
 * parcial, restante a vir (pura). Entrada = implantação + 1ª mensalidade (ou só a implantação): as demais
 * mensalidades são cobradas mês a mês e geram recorrência. Qualquer outro valor abaixo do contrato inteiro (ex.:
 * metade do contrato agora e metade no mês seguinte) não gera recorrência.
 */
export function ehSinalDePlano(v: { valor: number; mrr: number | null; valor_implantacao?: number | null; tipo_contrato?: string | null }): boolean {
  const meses = DICA_PLANO.find(([re]) => re.test(v.tipo_contrato ?? ""))?.[1] ?? 1;
  const mrr = Number(v.mrr ?? 0);
  if (meses <= 1 || !(mrr > 0)) return false;
  const valor = Number(v.valor);
  const implantacao = Number(v.valor_implantacao ?? 0);
  if (Math.max(0, valor - implantacao) / mrr >= meses * 0.9) return false; // contrato inteiro
  const folga = Math.max(1, mrr * 0.02); // o CRM arredonda centavos
  const ehEntrada = Math.abs(valor - implantacao - mrr) <= folga;
  const soImplantacao = implantacao > 0 && Math.abs(valor - implantacao) <= folga;
  return !ehEntrada && !soImplantacao;
}

/** Planos cobrados de uma vez e a quantidade de meses que cobrem. */
const PLANOS_MESES = [12, 6, 3];
const DICA_PLANO: [RegExp, number][] = [[/anual/i, 12], [/semestral/i, 6], [/trimestral/i, 3], [/mensal/i, 1]];

/**
 * Quantos meses de contrato o recebimento da venda já cobre (pura). Cruza o valor recebido de uma vez (sem o
 * setup) com o MRR: 6 x MRR = semestral, 12 x MRR = anual. O nome do produto ("semestral", "anual") ajuda quando
 * o valor não fecha exato. 1 = mensal (ou não dá para saber).
 */
export function mesesPagosDaVenda(v: { valor: number; mrr: number | null; valor_implantacao?: number | null; produto?: string | null; tipo_contrato?: string | null }): number {
  const mrr = Number(v.mrr ?? 0);
  if (!(mrr > 0)) return 1;
  const base = Math.max(0, Number(v.valor) - Number(v.valor_implantacao ?? 0));
  const razao = base / mrr;
  // Tipo de Contrato do CRM manda: Mensal = 1; Semestral/Anual só contam como pagos se o recebido cobre o período.
  const tipo = DICA_PLANO.find(([re]) => re.test(v.tipo_contrato ?? ""))?.[1];
  if (tipo !== undefined) return tipo > 1 && razao >= tipo * 0.9 ? tipo : 1;
  const dica = DICA_PLANO.find(([re]) => re.test(v.produto ?? ""))?.[1];
  if (dica && dica > 1 && razao >= dica * 0.9) return dica;
  return PLANOS_MESES.find((c) => Math.abs(razao - c) <= c * 0.08) ?? 1;
}

/** Soma meses a uma data AAAA-MM-DD (mesmo dia do mês; o fim do mês curto fica no último dia). */
export function somaMesesData(data: string, meses: number): string {
  const [a, m, d] = data.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}

type LinhaVendaCarteira = {
  data: string;
  cliente: string | null;
  crm_deal_id: string | null;
  mrr: number | null;
  valor: number;
  canal: string | null;
  profile_id: string | null;
  indicador_id: string | null;
  primeiro_contrato: boolean | null;
  valor_implantacao?: number | null;
  produto?: string | null;
  tipo_contrato?: string | null;
  /** Match Sales: segundo vendedor da dupla (co-responsável do lead). */
  co_closer_id?: string | null;
  id?: string;
  valor_antecipado?: number | null;
  valor_total_contrato?: number | null;
  /** Decisão da auditoria sobre a recorrência (preenchida por quem lê as vendas). */
  decisao?: DecisaoRecorrencia | null;
};

/**
 * Carteira de recorrência (pura): os contratos com MRR em que a pessoa foi o SDR ou fechou, agrupados
 * por cliente. Ativo = teve lançamento no mês corrente ou no anterior (o contrato que deixa de ser
 * lançado sai da recorrência). `pctDe` dá o % da pessoa por papel e canal.
 */
export function montarCarteira(
  vendas: LinhaVendaCarteira[],
  profileId: string,
  hoje: string,
  pctDe: (papel: "sdr" | "closer", canal: string | null, comIndicador?: boolean) => number,
  detectarPrepago: RegraPrepago = false,
  /** Match Sales: a pessoa recebe 10% no fechamento em qualquer canal (sem BDR). */
  dezSempre = false,
  /** Head (Match Sales): inclui os contratos do time com o % de gestão; no contrato em que é co-responsável soma a gestão ao fechamento. */
  gestao?: {
    pct: number;
    nomes?: ReadonlyMap<string, string>;
    /** Visão do Diretor: os contratos em que este Head participou (sozinho: gestão inteira; dupla: metade) e aqueles em que o Diretor está. */
    diretorDe?: string;
    /** Contrato com o Diretor presente (responsável, co-responsável ou BDR): a gestão é toda dele, não do Head. */
    diretorId?: string | null;
  },
): ContratoCarteira[] {
  const mesAtual = hoje.slice(0, 7);
  const [a, m] = mesAtual.split("-").map(Number);
  const porChave = new Map<string, ContratoCarteira>();
  for (const v of [...vendas].sort((x, y) => x.data.localeCompare(y.data))) {
    if (!(Number(v.mrr) > 0)) continue;
    // Acrópole: o lançamento seguinte de um cliente da carteira (renovação) conta, mesmo não sendo o 1º contrato.
    const jaNaCarteira = porChave.has((v.cliente ?? "").trim().toLowerCase() || v.crm_deal_id || v.data);
    if (v.primeiro_contrato === false && !(detectarPrepago === "vorp" && jaNaCarteira)) continue;
    const souCloser = v.profile_id === profileId || v.co_closer_id === profileId;
    const headNela = !!gestao?.diretorDe && (v.profile_id === gestao.diretorDe || v.co_closer_id === gestao.diretorDe);
    const dir = gestao?.diretorId;
    const comDiretor = !!dir && [v.profile_id, v.co_closer_id, v.indicador_id].includes(dir);
    const papel = gestao?.diretorDe
      ? comDiretor ? (v.indicador_id === dir ? "sdr" : "closer") : headNela ? "head" : null
      : v.indicador_id === profileId ? "sdr" : souCloser ? "closer" : gestao && !comDiretor ? "head" : null;
    if (!papel) continue;
    const chave = (v.cliente ?? "").trim().toLowerCase() || v.crm_deal_id || v.data;
    const c = porChave.get(chave) ?? {
      chave,
      cliente: v.cliente ?? "—",
      canal: v.canal,
      papel,
      desde: v.data,
      ultimo: v.data,
      mrr: 0,
      pct: 0,
      porMes: 0,
      recebidoNoMes: 0,
      ativo: false,
      comIndicador: !!v.indicador_id,
      mesesPagos: 1,
      pagoAte: null,
      antecipado: false,
      sinal: false,
      dupla: false,
      dono: v.profile_id ? gestao?.nomes?.get(v.profile_id) ?? null : null,
      somaGestao: gestao?.diretorDe ? comDiretor : !!gestao && !comDiretor && souCloser && !!v.co_closer_id && v.co_closer_id !== v.profile_id,
      gestaoCheia: !!gestao?.diretorDe && comDiretor,
    };
    // Match Sales: plano semestral/anual pago de uma vez cobre o contrato todo; conta pela 1ª venda do cliente.
    if (detectarPrepago === "vorp" && (!porChave.has(chave) || (!!c.pagoAte && v.data >= c.pagoAte))) {
      // 1º contrato, ou renovação depois do período pago: vale o plano deste lançamento.
      const plano = planoVorp({ valor: Number(v.valor), mrr: Number(v.mrr), valor_antecipado: v.valor_antecipado, valor_total_contrato: v.valor_total_contrato, tipo_contrato: v.tipo_contrato });
      const crm = crmNaVorp("vorp", v.crm_deal_id);
      const meses = crm?.meses ?? plano.meses;
      const parcela = crm ? crm.parcelas : plano.parcela;
      c.crm = !!crm;
      c.mesesPagos = meses;
      c.pagoAte = meses > 1 ? somaMesesData(v.data, meses) : null;
      c.parcela = parcela ? { ...parcela, inicio: somaMesesData(v.data, crm ? 1 : 3), atual: 0 } : null;
    }
    if (detectarPrepago === true && !porChave.has(chave)) {
      c.mesesPagos = mesesPagosDaVenda({ valor: Number(v.valor), mrr: Number(v.mrr), valor_implantacao: v.valor_implantacao, produto: v.produto, tipo_contrato: v.tipo_contrato });
      if (c.mesesPagos > 1) c.pagoAte = somaMesesData(v.data, c.mesesPagos);
      c.sinal = c.mesesPagos === 1 && ehSinalDePlano({ valor: Number(v.valor), mrr: Number(v.mrr), valor_implantacao: v.valor_implantacao, tipo_contrato: v.tipo_contrato });
    }
    c.dupla = !c.crm && !!v.co_closer_id && v.co_closer_id !== v.profile_id;
    if (v.decisao) c.decisao = v.decisao;
    c.ultimo = v.data;
    c.mrr = Number(v.mrr);
    c.canal = v.canal ?? c.canal;
    if (v.data.startsWith(mesAtual)) c.recebidoNoMes += Number(v.valor);
    porChave.set(chave, c);
  }
  return Array.from(porChave.values())
    .map((c) => {
      // Fechamento: quem recebe 10% sempre (sem BDR) usa 10; em dupla, metade da taxa de cada um.
      const doCrm = c.crm ? percentuais("matchsales", { id: "", valor: 0, canal: null, closerId: "x", closerCargo: null, indicadorId: c.comIndicador ? "y" : null }) : null;
      const taxa = doCrm ? (c.papel === "sdr" ? doCrm.bdr : c.papel === "head" ? 0 : doCrm.closer) : c.papel === "closer" && dezSempre && !c.comIndicador ? 10 : c.papel === "head" ? 0 : pctDe(c.papel, c.canal, c.comIndicador);
      const pct = c.papel === "head" && gestao ? (gestao.diretorDe && c.dupla ? gestao.pct / 2 : gestao.pct) : (c.papel === "closer" && c.dupla ? taxa / 2 : taxa) + (c.somaGestao && gestao ? (c.gestaoCheia ? gestao.pct : gestao.pct / 2) : 0);
      // Contrato pago de uma vez: não gera recorrência até o fim do período pago (só vigora se houver renovação).
      const d = c.decisao;
      if (d) {
        // Decisão da auditoria: vale no lugar do "pago antecipado" e do "pagamento parcial".
        const inicio = d.inicio?.slice(0, 7) ?? null;
        const ativo = d.recorrencia === "gera" && !(inicio && mesAtual < inicio);
        return { ...c, pct, porMes: (c.mrr * pct) / 100, ativo, antecipado: false, sinal: false };
      }
      if (c.parcela && c.pagoAte) {
        // Parcelas por mês-calendário: do 4º mês até o fim do contrato, sem depender de novo lançamento.
        const [ai, mi] = c.parcela.inicio.split("-").map(Number);
        const n = (a - ai) * 12 + (m - mi) + 1;
        if (n <= c.parcela.quantidade) {
          const comecou = n >= 1;
          return { ...c, pct, porMes: (c.parcela.valor * pct) / 100, ativo: comecou, antecipado: !comecou, parcela: { ...c.parcela, atual: comecou ? n : 0 } };
        }
        // Terminadas as parcelas, segue como contrato comum: só com renovação.
        return { ...c, pct, porMes: (c.mrr * pct) / 100, ativo: false, antecipado: false, parcela: null, aguardaRenovacao: true };
      }
      const antecipado = !!c.pagoAte && hoje < c.pagoAte;
      // Contrato mensal segue na carteira sem precisar de venda nova: quem confirma se continua é o Diretor, todo mês.
      const aguardaRenovacao = !!c.pagoAte && hoje >= c.pagoAte && c.ultimo < c.pagoAte;
      const ativo = !antecipado && !c.sinal && !aguardaRenovacao;
      return { ...c, pct, porMes: (c.mrr * pct) / 100, ativo, antecipado, aguardaRenovacao };
    })
    .sort((x, y) => Number(y.ativo) - Number(x.ativo) || Number(y.antecipado) - Number(x.antecipado) || y.mrr - x.mrr);
}

export async function buscarCarteira(
  admin: SupabaseClient,
  negocioId: string,
  profileId: string,
  hoje: string,
  pctDe: (papel: "sdr" | "closer", canal: string | null, comIndicador?: boolean) => number,
  detectarPrepago: RegraPrepago = false,
  dezSempre = false,
): Promise<ContratoCarteira[]> {
  const consulta = (colunas: string, comDupla = false) =>
    admin
      .from("vendas")
      .select(colunas)
      .eq("negocio_id", negocioId)
      .or(comDupla ? `indicador_id.eq.${profileId},profile_id.eq.${profileId},co_closer_id.eq.${profileId}` : `indicador_id.eq.${profileId},profile_id.eq.${profileId}`)
      .gt("mrr", 0)
      .order("data")
      .range(0, 4999);
  // tipo_contrato é da migration 0117: sem ela, lê sem a coluna e o plano sai só pelo valor.
  // co_closer_id (dupla) é da migration 0121.
  let { data, error } = await consulta("id, data, cliente, crm_deal_id, mrr, valor, canal, profile_id, indicador_id, primeiro_contrato, valor_antecipado, valor_total_contrato, valor_implantacao, produto, tipo_contrato, co_closer_id", true);
  if (error) ({ data, error } = await consulta("id, data, cliente, crm_deal_id, mrr, valor, canal, profile_id, indicador_id, primeiro_contrato, valor_antecipado, valor_total_contrato, valor_implantacao, produto, tipo_contrato"));
  if (error) ({ data, error } = await consulta("id, data, cliente, crm_deal_id, mrr, valor, canal, profile_id, indicador_id, primeiro_contrato, valor_antecipado, valor_total_contrato, valor_implantacao, produto"));
  return comSaidas(admin, negocioId, montarCarteira(await comDecisoes(admin, (data ?? []) as unknown as LinhaVendaCarteira[], detectarPrepago === true), profileId, hoje, pctDe, detectarPrepago, dezSempre));
}

/** Cliente marcado pelo Diretor como fora da base (sem venda nova depois) sai da recorrência. */
async function comSaidas(admin: SupabaseClient, negocioId: string, carteira: ContratoCarteira[]): Promise<ContratoCarteira[]> {
  if (carteira.length === 0) return carteira;
  const saidas = mapaDeSaidas((await buscarValidacoes(admin, [negocioId])).validacoes, negocioId);
  return carteira.map((c) => {
    const saiu = saidas.get(c.chave);
    return saiu && c.ultimo.slice(0, 7) <= saiu ? { ...c, ativo: false, antecipado: false, sinal: false, parcela: null, saiu } : c;
  });
}

/** Junta a cada venda a decisão da auditoria sobre a recorrência (só no Match Sales). */
async function comDecisoes(admin: SupabaseClient, vendas: LinhaVendaCarteira[], ehMatch: boolean): Promise<LinhaVendaCarteira[]> {
  if (!ehMatch || vendas.length === 0) return vendas;
  const decisoes = await buscarDecisoesRecorrencia(admin);
  return vendas.map((v) => ({ ...v, decisao: (v.id ? decisoes.get(v.id) : null) ?? null }));
}

/** Carteira de recorrência do Head do Match Sales: contratos do time com 2% de gestão; onde ele é da dupla, o fechamento + 1% de gestão; sozinho, só o fechamento. */
export async function buscarCarteiraGestao(
  admin: SupabaseClient,
  negocioId: string,
  headId: string,
  hoje: string,
  pctDe: (papel: "sdr" | "closer", canal: string | null, comIndicador?: boolean) => number,
  pctGestao: number,
  detectarPrepago = false,
  /** Visão do Diretor: `headId` é o Head do negócio e a carteira traz só os contratos em que ele participou. */
  comoDiretor = false,
): Promise<ContratoCarteira[]> {
  const consulta = (colunas: string) => admin.from("vendas").select(colunas).eq("negocio_id", negocioId).gt("mrr", 0).order("data").range(0, 4999);
  const base = "id, data, cliente, crm_deal_id, mrr, valor, canal, profile_id, indicador_id, primeiro_contrato, valor_antecipado, valor_total_contrato, valor_implantacao, produto";
  let { data, error } = await consulta(base + ", tipo_contrato, co_closer_id");
  if (error) ({ data, error } = await consulta(base + ", tipo_contrato"));
  if (error) ({ data, error } = await consulta(base));
  const { data: perfis } = await admin.from("profiles").select("id, full_name, role, ativo");
  const nomes = new Map((perfis ?? []).map((p) => [p.id as string, (p.full_name as string).split(" ")[0]] as const));
  const diretorId = ((perfis ?? []).find((p) => p.role === "diretor" && p.ativo)?.id as string | undefined) ?? null;
  return comSaidas(admin, negocioId, montarCarteira(await comDecisoes(admin, (data ?? []) as unknown as LinhaVendaCarteira[], detectarPrepago), headId, hoje, pctDe, detectarPrepago, false, { pct: pctGestao, nomes, diretorId, ...(comoDiretor ? { diretorDe: headId } : {}) }));
}
