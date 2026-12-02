// Consolidado do compromisso do dia de cada time (Mural do Diretor): o que cada pessoa prometeu, quanto já fez e o geral do time.
// Lê compromisso_kpis (o compromisso dos negócios) e, no Match e no Energy, atualiza o realizado automático na hora
// (vendas de hoje no Match; Sunne no Energy), porque a linha gravada só muda quando a pessoa abre a própria tela.
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarCompromissoEnergia } from "@/lib/energy-time";
import type { AuditoriaGravada, LeadAuditoria } from "@/lib/integracoes/auditoria";
import { usuarioCrmDoPerfil } from "@/lib/sdr-negocio";
import { contarEsforcoFinance, type LeadFinance } from "@/lib/finance-time";

export type KpiPessoa = { chave: string; label: string; meta: number; realizado: number };
export type PessoaCompromisso = {
  id: string;
  nome: string;
  cargo: string;
  /** Compromisso automático (closer da Acrópole): nada para lançar, então não é cobrado nem aparece como "não lançou". */
  automatico?: boolean;
  /** Lançou o compromisso de hoje (algum indicador com meta). */
  lancou: boolean;
  faltou: boolean;
  kpis: KpiPessoa[];
  /** Atingimento médio dos indicadores com meta (0 a 1); null = não lançou. */
  atingimento: number | null;
};
export type KpiTime = { chave: string; label: string; meta: number; realizado: number; pct: number | null };
export type TimeCompromisso = {
  slug: string;
  nome: string;
  pessoas: PessoaCompromisso[];
  kpis: KpiTime[];
  lancaram: number;
  esperados: number;
  /** Atingimento médio de quem lançou (0 a 1); null = ninguém lançou. */
  atingimento: number | null;
};

/**
 * Closer da Acrópole: o compromisso dele é automático (reuniões realizadas ÷ previstas do dia, pelo CRM), sem meta
 * digitada, então não entra na cobrança de "não lançou" (pedido do Diretor, 2026-12-02).
 */
export const compromissoAutomatico = (slug: string, cargo: string) => slug === "vorp" && ["closer", "executivo"].includes(cargo);

/** Quem tem compromisso automático entre os perfis dados. */
export async function idsComCompromissoAutomatico(admin: SupabaseClient, ids: string[]): Promise<Set<string>> {
  const { data } = await admin
    .from("profile_negocios")
    .select("profile_id, cargo, negocios!inner(slug, status)")
    .in("cargo", ["closer", "executivo"])
    .eq("negocios.slug", "vorp")
    .eq("negocios.status", "ativo")
    .in("profile_id", ids);
  return new Set((data ?? []).map((l) => l.profile_id as string));
}

/**
 * Regrava o realizado dos últimos dias a partir do CRM e das vendas (Acrópole e Match): o valor gravado só mudava quando a
 * pessoa abria a própria tela. Roda ao fim da sincronização; só atualiza linhas que já existem e que mudaram (as metas
 * ficam como estão). Retorna quantas linhas mudaram.
 */
export async function regravarRealizadoKpis(admin: SupabaseClient, negocio: { id: string; slug: string }, desde: string, ate: string): Promise<number> {
  if (negocio.slug !== "vorp" && negocio.slug !== "matchsales") return 0;
  const { data: rows } = await admin
    .from("compromisso_kpis")
    .select("profile_id, data, chave, realizado")
    .eq("negocio_id", negocio.id)
    .gte("data", desde)
    .lte("data", ate)
    .in("chave", ["reunioes_agendadas", "reunioes_realizadas", "recebido", "mrr"])
    .limit(5000);
  if (!rows || rows.length === 0) return 0;
  const [{ data: mb }, { data: pf }, { data: au }, { data: perfis }, { data: vendas }] = await Promise.all([
    admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${negocio.slug}:membros`).maybeSingle(),
    admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${negocio.slug}:perfis`).maybeSingle(),
    admin.from("integracao_estado").select("valor").eq("chave", `auditoria:${negocio.slug}`).maybeSingle(),
    admin.from("profiles").select("id, full_name").in("id", Array.from(new Set(rows.map((r) => r.profile_id as string)))),
    negocio.slug === "matchsales"
      ? admin.from("vendas").select("profile_id, data, valor, mrr").eq("negocio_id", negocio.id).gte("data", desde).lte("data", ate).limit(20000)
      : Promise.resolve({ data: [] as { profile_id: string; data: string; valor: number; mrr: number | null }[] }),
  ]);
  const nomesCrm = (mb?.valor as Record<string, string> | null) ?? {};
  const mapaPerfis = (pf?.valor as Record<string, string> | null) ?? null;
  const leads = ((au?.valor as AuditoriaGravada | null)?.leads ?? []) as LeadAuditoria[];
  const nomeDoPerfil = new Map((perfis ?? []).map((p) => [p.id as string, p.full_name as string]));
  let mudou = 0;
  for (const r of rows) {
    let novo: number | null = null;
    if (r.chave === "reunioes_agendadas" || r.chave === "reunioes_realizadas") {
      const usuario = usuarioCrmDoPerfil(mapaPerfis, nomesCrm, r.profile_id as string, nomeDoPerfil.get(r.profile_id as string) ?? "");
      const nomeCrm = usuario ? nomesCrm[usuario] ?? null : null;
      if (!nomeCrm || leads.length === 0) continue;
      const x = reunioesDeHoje(leads, nomeCrm, r.data as string);
      novo = r.chave === "reunioes_agendadas" ? x.agendadas : x.realizadas;
    } else {
      const minhas = (vendas ?? []).filter((v) => v.profile_id === r.profile_id && v.data === r.data);
      novo = minhas.reduce((s, v) => s + Number((r.chave === "recebido" ? v.valor : v.mrr) ?? 0), 0);
    }
    if (novo === null || Math.abs(novo - Number(r.realizado)) < 1e-9) continue;
    const { error } = await admin.from("compromisso_kpis").update({ realizado: novo, updated_at: new Date().toISOString() }).eq("profile_id", r.profile_id).eq("negocio_id", negocio.id).eq("data", r.data).eq("chave", r.chave);
    if (!error) mudou += 1;
  }
  return mudou;
}

/** Cargos que fazem compromisso diário (o Head e os demais não entram na conta). */
export const CARGOS_COMPROMISSO = ["executivo", "closer", "sdr", "bdr", "pre_vendas"];

/** Atingimento médio dos indicadores com meta, cada um limitado a 100% (pura). null = nenhuma meta. */
export function atingimentoDaPessoa(kpis: Pick<KpiPessoa, "meta" | "realizado">[]): number | null {
  const comMeta = kpis.filter((k) => k.meta > 0);
  if (comMeta.length === 0) return null;
  return comMeta.reduce((s, k) => s + Math.min(1, k.realizado / k.meta), 0) / comMeta.length;
}

const diaBR = (iso: string | null) => (!iso ? null : iso.length <= 10 ? iso : new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }));

/** Reuniões que a pessoa agendou e realizou hoje, pela auditoria do CRM: quem agendou (pré-vendas) ou fechou (closer) (pura). */
export function reunioesDeHoje(leads: Pick<LeadAuditoria, "preVendas" | "closer" | "agendadaEm" | "realizadaEm">[], nomeCrm: string, hoje: string): { agendadas: number; realizadas: number } {
  const meus = leads.filter((l) => l.preVendas === nomeCrm || l.closer === nomeCrm);
  return {
    agendadas: meus.filter((l) => l.preVendas === nomeCrm && diaBR(l.agendadaEm) === hoje).length,
    realizadas: meus.filter((l) => diaBR(l.realizadaEm) === hoje).length,
  };
}

/**
 * Realizado de hoje que o sistema calcula sozinho para uma pessoa, por indicador (chave). O que não está aqui é digitado.
 * Acrópole e Match: reuniões agendadas e realizadas (CRM); Match: recebido e MRR (vendas de hoje); Finance: entrevistas e subidos
 * (leads do dia); Energy: contas subidas, assinaturas e kWh (Sunne).
 */
export async function realizadoAutomaticoHoje(admin: SupabaseClient, negocio: { id: string; slug: string }, pessoa: { id: string; nome: string }, hoje: string): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  try {
    if (negocio.slug === "vorp" || negocio.slug === "matchsales") {
      const [{ data: mb }, { data: pf }, { data: au }] = await Promise.all([
        admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${negocio.slug}:membros`).maybeSingle(),
        admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${negocio.slug}:perfis`).maybeSingle(),
        admin.from("integracao_estado").select("valor").eq("chave", `auditoria:${negocio.slug}`).maybeSingle(),
      ]);
      const nomesCrm = (mb?.valor as Record<string, string> | null) ?? {};
      const usuario = usuarioCrmDoPerfil((pf?.valor as Record<string, string> | null) ?? null, nomesCrm, pessoa.id, pessoa.nome);
      const nomeCrm = usuario ? nomesCrm[usuario] ?? null : null;
      if (nomeCrm) {
        const r = reunioesDeHoje(((au?.valor as AuditoriaGravada | null)?.leads ?? []) as LeadAuditoria[], nomeCrm, hoje);
        out.reunioes_agendadas = r.agendadas;
        out.reunioes_realizadas = r.realizadas;
      }
    }
    if (negocio.slug === "matchsales") {
      const { data: vendas } = await admin.from("vendas").select("valor, mrr").eq("negocio_id", negocio.id).eq("profile_id", pessoa.id).eq("data", hoje);
      out.recebido = (vendas ?? []).reduce((s, v) => s + Number(v.valor ?? 0), 0);
      out.mrr = (vendas ?? []).reduce((s, v) => s + Number(v.mrr ?? 0), 0);
    }
    if (negocio.slug === "vorp-finance") {
      const colunas = "id, lead_nome, data, status_followup, sdr_profile_id, closer_profile_id, subido_em, subido_por, sub_comissao_prevista, venda_valor_recebido, recusada_em, ultimo_movimento_em";
      const [{ data: leads }, { data: membros }] = await Promise.all([
        admin.from("entrevistas_leads").select(colunas).eq("negocio_id", negocio.id).or(`data.eq.${hoje},subido_em.eq.${hoje}`).limit(2000),
        admin.from("profile_negocios").select("profile_id").eq("negocio_id", negocio.id),
      ]);
      const c = contarEsforcoFinance((leads ?? []) as unknown as LeadFinance[], new Set((membros ?? []).map((m) => m.profile_id as string)), hoje, hoje + "~");
      out.entrevistas = c.entrevistas.get(pessoa.id) ?? 0;
      out.subidos = c.subidos.get(pessoa.id) ?? 0;
    }
    if (negocio.slug === "vorp-energy") {
      const real = await buscarCompromissoEnergia(admin, pessoa.id, hoje);
      out.contas_subidas = real.contasSubidas;
      if (real.assinaturas !== null) out.assinaturas = real.assinaturas;
      if (real.kwh !== null) out.kwh_gerado = real.kwh;
    }
  } catch (e) {
    console.error("realizadoAutomaticoHoje falhou:", e);
  }
  return out;
}

/** Monta o consolidado de um time (pura). `kpisPorPessoa`: indicadores gravados hoje; `faltaram`: quem foi marcado como ausente. */
export function montarTime(
  slug: string,
  nome: string,
  membros: { id: string; nome: string; cargo: string }[],
  kpisPorPessoa: Map<string, KpiPessoa[]>,
  faltaram: ReadonlySet<string>,
  automaticos: ReadonlySet<string> = new Set(),
): TimeCompromisso {
  const pessoas: PessoaCompromisso[] = membros
    .map((m) => {
      const kpis = (kpisPorPessoa.get(m.id) ?? []).slice().sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
      const lancou = kpis.some((k) => k.meta > 0);
      return { id: m.id, nome: m.nome, cargo: m.cargo, automatico: automaticos.has(m.id) || undefined, lancou, faltou: faltaram.has(m.id) && !lancou, kpis, atingimento: lancou ? atingimentoDaPessoa(kpis) : null };
    })
    .sort((a, b) => Number(b.lancou) - Number(a.lancou) || (a.atingimento ?? 2) - (b.atingimento ?? 2) || a.nome.localeCompare(b.nome, "pt-BR"));

  const porChave = new Map<string, KpiTime>();
  for (const p of pessoas) {
    if (!p.lancou) continue;
    for (const k of p.kpis) {
      const t = porChave.get(k.chave) ?? { chave: k.chave, label: k.label, meta: 0, realizado: 0, pct: null };
      t.meta += k.meta;
      t.realizado += k.realizado;
      porChave.set(k.chave, t);
    }
  }
  const kpis = Array.from(porChave.values())
    .map((k) => ({ ...k, pct: k.meta > 0 ? k.realizado / k.meta : null }))
    .filter((k) => k.meta > 0)
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));

  const quemLancou = pessoas.filter((p) => p.lancou && p.atingimento !== null);
  const esperados = pessoas.filter((p) => !p.faltou && !p.automatico).length;
  return {
    slug,
    nome,
    pessoas,
    kpis,
    lancaram: pessoas.filter((p) => p.lancou).length,
    esperados,
    atingimento: quemLancou.length > 0 ? quemLancou.reduce((s, p) => s + (p.atingimento ?? 0), 0) / quemLancou.length : null,
  };
}

export async function buscarCompromissosDosTimes(admin: SupabaseClient, hoje: string): Promise<TimeCompromisso[]> {
  const { data: negocios } = await admin.from("negocios").select("id, slug, nome, equipe_nome").eq("status", "ativo").order("ordem");
  const lista = negocios ?? [];
  if (lista.length === 0) return [];
  const ids = lista.map((n) => n.id as string);

  const [{ data: vinculos }, { data: kpis }, { data: faltas }, { data: vendasHoje }] = await Promise.all([
    admin.from("profile_negocios").select("negocio_id, cargo, profiles!inner(id, full_name, ativo)").in("negocio_id", ids).in("cargo", CARGOS_COMPROMISSO),
    admin.from("compromisso_kpis").select("profile_id, negocio_id, chave, label, meta, realizado").eq("data", hoje).in("negocio_id", ids),
    admin.from("compromissos").select("profile_id").eq("data", hoje).eq("falta", true),
    admin.from("vendas").select("negocio_id, profile_id, valor, mrr").eq("data", hoje).in("negocio_id", ids),
  ]);
  const faltaram = new Set((faltas ?? []).map((f) => f.profile_id as string));

  type V = { negocio_id: string; cargo: string; profiles: { id: string; full_name: string; ativo: boolean } | { id: string; full_name: string; ativo: boolean }[] };
  const resultado: TimeCompromisso[] = [];
  for (const n of lista) {
    const membros = ((vinculos ?? []) as unknown as V[])
      .filter((v) => v.negocio_id === n.id)
      .map((v) => ({ cargo: v.cargo, p: Array.isArray(v.profiles) ? v.profiles[0] : v.profiles }))
      .filter((v) => v.p?.ativo)
      .map((v) => ({ id: v.p.id, nome: v.p.full_name, cargo: v.cargo }));
    const kpisPor = new Map<string, KpiPessoa[]>();
    for (const k of (kpis ?? []).filter((x) => x.negocio_id === n.id)) {
      kpisPor.set(k.profile_id as string, [...(kpisPor.get(k.profile_id as string) ?? []), { chave: k.chave as string, label: k.label as string, meta: Number(k.meta), realizado: Number(k.realizado) }]);
    }

    // Realizado automático ao vivo: Match (recebido e MRR das vendas de hoje) e Energy (Sunne).
    if (n.slug === "matchsales") {
      for (const m of membros) {
        const minhas = (vendasHoje ?? []).filter((v) => v.negocio_id === n.id && v.profile_id === m.id);
        for (const k of kpisPor.get(m.id) ?? []) {
          if (k.chave === "recebido") k.realizado = minhas.reduce((s, v) => s + Number(v.valor ?? 0), 0);
          if (k.chave === "mrr") k.realizado = minhas.reduce((s, v) => s + Number(v.mrr ?? 0), 0);
        }
      }
    }
    // Finance: entrevistas e subidos de hoje vêm dos leads (antes valia só o que a pessoa digitava).
    if (n.slug === "vorp-finance") {
      const colunas = "id, lead_nome, data, status_followup, sdr_profile_id, closer_profile_id, subido_em, subido_por, sub_comissao_prevista, venda_valor_recebido, recusada_em, ultimo_movimento_em";
      const { data: leadsHoje } = await admin.from("entrevistas_leads").select(colunas).eq("negocio_id", n.id).or(`data.eq.${hoje},subido_em.eq.${hoje}`).limit(2000);
      const c = contarEsforcoFinance((leadsHoje ?? []) as unknown as LeadFinance[], new Set(membros.map((m) => m.id)), hoje, hoje + "~");
      for (const m of membros) {
        for (const k of kpisPor.get(m.id) ?? []) {
          if (k.chave === "entrevistas") k.realizado = c.entrevistas.get(m.id) ?? 0;
          if (k.chave === "subidos") k.realizado = c.subidos.get(m.id) ?? 0;
        }
      }
    }
    // Acrópole e Match: as reuniões agendadas e realizadas de hoje vêm do CRM (antes valia só o que a pessoa digitava).
    if (n.slug === "vorp" || n.slug === "matchsales") {
      const [{ data: mb }, { data: pf }, { data: au }] = await Promise.all([
        admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${n.slug}:membros`).maybeSingle(),
        admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${n.slug}:perfis`).maybeSingle(),
        admin.from("integracao_estado").select("valor").eq("chave", `auditoria:${n.slug}`).maybeSingle(),
      ]);
      const nomesCrm = (mb?.valor as Record<string, string> | null) ?? {};
      const leads = ((au?.valor as AuditoriaGravada | null)?.leads ?? []) as LeadAuditoria[];
      for (const m of membros) {
        const usuario = usuarioCrmDoPerfil((pf?.valor as Record<string, string> | null) ?? null, nomesCrm, m.id, m.nome);
        const nomeCrm = usuario ? nomesCrm[usuario] ?? null : null;
        if (!nomeCrm) continue;
        const r = reunioesDeHoje(leads, nomeCrm, hoje);
        for (const k of kpisPor.get(m.id) ?? []) {
          if (k.chave === "reunioes_agendadas") k.realizado = r.agendadas;
          if (k.chave === "reunioes_realizadas") k.realizado = r.realizadas;
        }
      }
    }
    if (n.slug === "vorp-energy") {
      await Promise.all(
        membros
          .filter((m) => (kpisPor.get(m.id) ?? []).some((k) => ["contas_subidas", "assinaturas", "kwh_gerado"].includes(k.chave)))
          .map(async (m) => {
            try {
              const real = await buscarCompromissoEnergia(admin, m.id, hoje);
              for (const k of kpisPor.get(m.id) ?? []) {
                if (k.chave === "contas_subidas") k.realizado = real.contasSubidas;
                if (k.chave === "assinaturas" && real.assinaturas !== null) k.realizado = real.assinaturas;
                if (k.chave === "kwh_gerado" && real.kwh !== null) k.realizado = real.kwh;
              }
            } catch (e) {
              console.error("compromisso do Energy ao vivo falhou:", e);
            }
          }),
      );
    }

    const automaticos = new Set(membros.filter((m) => compromissoAutomatico(n.slug as string, m.cargo)).map((m) => m.id));
    resultado.push(montarTime(n.slug, n.equipe_nome || n.nome, membros, kpisPor, faltaram, automaticos));
  }
  return resultado;
}
