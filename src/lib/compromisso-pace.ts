// Compromisso do dia calculado pelo pace (decisão do Diretor, 04/12/2026): a pessoa não lança mais nada. A meta de cada indicador
// é o quanto ela está devendo para estar no ritmo do mês (esperado até hoje, hoje incluído, menos o que já fez até ontem); quem
// está no ritmo ou à frente vê a meta mínima do dia (meta do mês ÷ dias úteis), sem enxergar o saldo positivo acumulado.
import { unstable_cache } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { calcularPace, buscarPaceNegocios } from "@/lib/pace-negocio";
import { buscarCompromissosDosTimes, CARGOS_COMPROMISSO, montarTime, realizadoAutomaticoHoje, type KpiPessoa, type TimeCompromisso } from "@/lib/compromisso-time";
import { buscarPainelCloser, CARGOS_CLOSER } from "@/lib/closer-negocio";
import { buscarEsforcoNegocio } from "@/lib/pace-esforco";
import { buscarPainelFinance } from "@/lib/finance-time";
import { metaKwhForecast } from "@/lib/forecast-negocios";
import { CARGOS_VENDEM_ENERGY, buscarCompromissoEnergia, funilEnergia, SLUG_ENERGY, ticketEConversaoEnergy } from "@/lib/energy-time";
import { contasPipefacilEmCache, contasPipefacilPorPessoa } from "@/lib/energy-pipefacil";
import { lerAssinaturasDosDiasCompartilhada, redeSunneEmCache, vendedoresSunne } from "@/lib/sunne";
import { diasUteisDoMes } from "@/lib/pace-esforco";
import { usuarioCrmDoPerfil } from "@/lib/sdr-negocio";

export type UnidadePace = "num" | "reais";
/** Um indicador de uma pessoa no mês: meta do mês, o que ela já tinha feito até ontem e o que fez hoje. */
export type IndicadorPace = { chave: string; label: string; unidade: UnidadePace; metaMes: number; ateOntem: number; hoje: number };
export type KpiPace = KpiPessoa & { unidade: UnidadePace; /** Quanto falta para estar no ritmo (0 = no ritmo ou à frente). */ atraso: number; /** Meta mínima do dia. */ minimo: number };


/**
 * Compromisso de hoje de um indicador (pura). meta = o maior entre a meta mínima do dia (meta do mês ÷ dias úteis) e o que falta
 * para estar no pace (esperado até hoje - feito até ontem). O saldo positivo de quem está à frente não aparece.
 */
export function compromissoDoDia(ind: Pick<IndicadorPace, "metaMes" | "ateOntem" | "hoje" | "unidade">, ctx: { ano: number; mes: number; hoje: string }): { meta: number; realizado: number; atraso: number; minimo: number } {
  const realizado = Math.max(0, ind.hoje);
  if (!(ind.metaMes > 0)) return { meta: 0, realizado, atraso: 0, minimo: 0 };
  const p = calcularPace({ meta: ind.metaMes, recebido: 0, ...ctx });
  const diaria = p.diasUteisTotal > 0 ? ind.metaMes / p.diasUteisTotal : ind.metaMes;
  const atrasoBruto = Math.max(0, diaria * p.diasUteisDecorridos - Math.max(0, ind.ateOntem));
  // Arredonda ao inteiro mais próximo: meta pequena (ex.: assinaturas, 0,1 por dia) não vira 1 por pessoa todo dia.
  const minimo = Math.round(diaria);
  const atraso = Math.round(atrasoBruto);
  return { meta: Math.max(minimo, atraso), realizado, atraso, minimo };
}

const LABEL: Record<string, string> = {
  reunioes_agendadas: "Reuniões agendadas",
  reunioes_realizadas: "Reuniões realizadas",
  recebido: "Recebido (R$)",
  mrr: "MRR (R$)",
  entrevistas: "Entrevistas",
  subidos: "Subidos",
  contas_subidas: "Contas subidas",
  assinaturas: "Assinaturas",
  kwh_gerado: "kWh gerado",
};
const ind = (chave: string, unidade: UnidadePace, metaMes: number, acumuladoComHoje: number, hoje: number): IndicadorPace => ({
  chave,
  label: LABEL[chave] ?? chave,
  unidade,
  metaMes,
  ateOntem: Math.max(0, acumuladoComHoje - hoje),
  hoje,
});

type Ctx = { ano: number; mes: number; hoje: string };
type Membro = { id: string; nome: string; cargo: string };
type Negocio = { id: string; slug: string; nome: string };

/** Indicadores de cada pessoa de um negócio, com a meta do mês e o realizado (mês e hoje) de cada um. */
async function indicadoresDoNegocio(admin: SupabaseClient, n: Negocio, membros: Membro[], ctx: Ctx): Promise<Map<string, IndicadorPace[]>> {
  const out = new Map<string, IndicadorPace[]>();

  if (n.slug === "vorp" || n.slug === "matchsales") {
    const [esforco, { data: mb }, { data: pf }] = await Promise.all([
      buscarEsforcoNegocio(admin, n.slug, n.id, ctx),
      admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${n.slug}:membros`).maybeSingle(),
      admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${n.slug}:perfis`).maybeSingle(),
    ]);
    const nomes = (mb?.valor as Record<string, string> | null) ?? {};
    const perfis = (pf?.valor as Record<string, string> | null) ?? null;
    await Promise.all(
      membros.map(async (m) => {
        const lista: IndicadorPace[] = [];
        const usuario = usuarioCrmDoPerfil(perfis, nomes, m.id, m.nome);
        const doEsforco = usuario ? esforco?.preVendas.find((p) => p.id === usuario) : undefined;
        const auto = await realizadoAutomaticoHoje(admin, { id: n.id, slug: n.slug }, { id: m.id, nome: m.nome }, ctx.hoje);
        if (doEsforco) {
          const ag = doEsforco.indicadores.reunioes_agendadas.pace;
          const re = doEsforco.indicadores.reunioes_realizadas.pace;
          lista.push(ind("reunioes_agendadas", "num", ag.meta, ag.recebido, auto.reunioes_agendadas ?? 0));
          lista.push(ind("reunioes_realizadas", "num", re.meta, re.recebido, auto.reunioes_realizadas ?? 0));
        }
        // Quem fecha (closer da Acrópole, executivos do Match) tem o painel próprio: reuniões que realiza e, no Match, recebido e MRR.
        if (CARGOS_CLOSER.includes(m.cargo)) {
          const p = await buscarPainelCloser(admin, { id: n.id, slug: n.slug }, { id: m.id, nome: m.nome }, ctx);
          if (!doEsforco) lista.push(ind("reunioes_realizadas", "num", p.realizadas.meta, p.realizadas.recebido, p.reunioes?.realizadasHoje ?? 0));
          if (n.slug === "matchsales") {
            lista.push(ind("recebido", "reais", p.recebido.meta, p.recebido.recebido, p.hoje.recebido));
            lista.push(ind("mrr", "reais", p.mrr.meta, p.mrr.recebido, p.hoje.mrr));
          }
        }
        if (lista.length > 0) out.set(m.id, lista);
      }),
    );
    return out;
  }

  if (n.slug === "vorp-finance") {
    const [pace] = await buscarPaceNegocios(admin, ctx.ano, ctx.mes, ctx.hoje, [n.slug]);
    if (!pace) return out;
    const painel = await buscarPainelFinance(admin, pace, ctx);
    for (const p of painel.pessoas) {
      const dia = painel.diaria[p.id]?.find((d) => d.data === ctx.hoje);
      out.set(p.id, [
        ind("entrevistas", "num", p.paceEntrevistas?.meta ?? 0, p.entrevistas, dia?.entrevistas ?? 0),
        ind("subidos", "num", p.paceSubidos?.meta ?? 0, p.subidos, dia?.subidos ?? 0),
      ]);
    }
    return out;
  }

  if (n.slug === SLUG_ENERGY) {
    const [rede, pipefacil, { data: perfis }] = await Promise.all([
      redeSunneEmCache(),
      contasPipefacilEmCache().catch(() => []),
      admin.from("profiles").select("id, full_name, nomes_planilha").eq("ativo", true),
    ]);
    const vendem = membros.filter((m) => CARGOS_VENDEM_ENERGY.includes(m.cargo));
    const nVend = Math.max(1, vendem.length);
    // O kWh do mês vem do forecast; as assinaturas e as contas subidas necessárias saem do ticket médio de kWh e da conversão REAIS
    // (todas as vendas já feitas na Sunne), para a meta de cada um fechar com o kWh.
    const metaKwh = metaKwhForecast(n.slug, ctx.ano, ctx.mes) / nVend;
    const ticket = ticketEConversaoEnergy(rede.deals, ctx.hoje);
    const metaAssin = metaKwh / ticket.kwhPorAssinatura;
    const metaContas = metaAssin / ticket.conversao;
    const mesChave = ctx.hoje.slice(0, 7);
    const doPipefacil = contasPipefacilPorPessoa(pipefacil, rede.deals, mesChave);
    const orgsDe = new Map<string, Set<string>>();
    for (const [orgId, v] of Array.from(vendedoresSunne(rede.organizacoes, perfis ?? []))) if (v.profileId) orgsDe.set(v.profileId, (orgsDe.get(v.profileId) ?? new Set<string>()).add(orgId));
    // Assinaturas e kWh do mês (Sunne): lê os contratos dos dias do mês; sem a leitura, só vale o de hoje.
    let doMes: Map<string, Map<string, { qtd: number; kwh: number }>> | null = null;
    try {
      const dias = diasUteisDoMes(ctx.ano, ctx.mes).filter((d) => d <= ctx.hoje);
      doMes = dias.length > 0 ? await assinaturasDoMesEmCache(dias) : null;
    } catch (e) {
      console.error("compromisso por pace: assinaturas do mês indisponíveis:", e);
    }
    await Promise.all(
      vendem.map(async (m) => {
        const real = await buscarCompromissoEnergia(admin, m.id, ctx.hoje);
        const orgs = orgsDe.get(m.id) ?? new Set<string>();
        const contasMes = funilEnergia(rede.deals, ctx.ano, ctx.mes, orgs).subidas + (doPipefacil.get(m.id)?.total ?? 0);
        const somaMes = (campo: "qtd" | "kwh") => (doMes ? Array.from(doMes.values()).reduce((s, porOrg) => s + Array.from(orgs).reduce((t, o) => t + (porOrg.get(o)?.[campo] ?? 0), 0), 0) : 0);
        out.set(m.id, [
          ind("contas_subidas", "num", metaContas, Math.max(contasMes, real.contasSubidas), real.contasSubidas),
          ind("assinaturas", "num", metaAssin, Math.max(somaMes("qtd"), real.assinaturas ?? 0), real.assinaturas ?? 0),
          ind("kwh_gerado", "num", metaKwh, Math.max(somaMes("kwh"), real.kwh ?? 0), real.kwh ?? 0),
        ]);
      }),
    );
    return out;
  }
  return out;
}

const assinaturasDoMesEmCache = unstable_cache(lerAssinaturasDosDiasCompartilhada, ["sunne-assinaturas-mes-v1"], { revalidate: 600, tags: ["sunne"] });

export type CompromissoPessoaPace = { negocioId: string; slug: string; cargo: string; kpis: KpiPace[] };

type LinhaFoto = { profile_id: string; negocio_id: string; data: string; chave: string; label: string; meta: number; realizado: number; updated_at: string };

/** Calcula o compromisso do dia de todo mundo que tem compromisso (todos os negócios). Só lê; a gravação fica em `compromissosPaceEmCache`. */
export async function calcularCompromissosPace(hoje: string): Promise<Record<string, CompromissoPessoaPace>> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const admin = createAdminClient();
  const ctx: Ctx = { ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)), hoje };
  const { data: negocios } = await admin.from("negocios").select("id, slug, nome").eq("status", "ativo").order("ordem");
  const ids = (negocios ?? []).map((n) => n.id as string);
  if (ids.length === 0) return {};
  const { data: vinculos } = await admin.from("profile_negocios").select("negocio_id, cargo, profiles!inner(id, full_name, ativo)").in("negocio_id", ids).in("cargo", CARGOS_COMPROMISSO);
  type V = { negocio_id: string; cargo: string; profiles: { id: string; full_name: string; ativo: boolean } | { id: string; full_name: string; ativo: boolean }[] };
  const resultado: Record<string, CompromissoPessoaPace> = {};
  await Promise.all(
    (negocios ?? []).map(async (n) => {
      const membros: Membro[] = ((vinculos ?? []) as unknown as V[])
        .filter((v) => v.negocio_id === n.id)
        .map((v) => ({ cargo: v.cargo, p: Array.isArray(v.profiles) ? v.profiles[0] : v.profiles }))
        .filter((v) => v.p?.ativo)
        .map((v) => ({ id: v.p.id, nome: v.p.full_name, cargo: v.cargo }));
      let porPessoa: Map<string, IndicadorPace[]>;
      try {
        porPessoa = await indicadoresDoNegocio(admin, { id: n.id as string, slug: n.slug as string, nome: n.nome as string }, membros, ctx);
      } catch (e) {
        console.error(`compromisso por pace (${n.slug}) falhou:`, e);
        return;
      }
      for (const m of membros) {
        const inds = porPessoa.get(m.id);
        if (!inds) continue;
        const kpis: KpiPace[] = inds.map((i) => {
          const r = compromissoDoDia(i, ctx);
          return { chave: i.chave, label: i.label, unidade: i.unidade, meta: r.meta, realizado: r.realizado, atraso: r.atraso, minimo: r.minimo };
        });
        resultado[m.id] = { negocioId: n.id as string, slug: n.slug as string, cargo: m.cargo, kpis };
      }
    }),
  );
  return resultado;
}

/** Grava a foto do dia (meta e realizado de cada indicador) para o histórico e a sequência de dias cumpridos. */
async function gravarFotoDoDia(hoje: string, r: Record<string, CompromissoPessoaPace>): Promise<void> {
  const { createAdminClient } = await import("@/lib/supabase/admin");
  const agora = new Date().toISOString();
  const linhas: LinhaFoto[] = Object.entries(r).flatMap(([id, v]) => v.kpis.map((k) => ({ profile_id: id, negocio_id: v.negocioId, data: hoje, chave: k.chave, label: k.label, meta: k.meta, realizado: k.realizado, updated_at: agora })));
  if (linhas.length === 0) return;
  const { error } = await createAdminClient().from("compromisso_kpis").upsert(linhas, { onConflict: "profile_id,negocio_id,data,chave" });
  if (error) console.error("compromisso por pace: gravar a foto do dia falhou:", error.message);
}

async function calcularEGravar(hoje: string): Promise<Record<string, CompromissoPessoaPace>> {
  const r = await calcularCompromissosPace(hoje);
  await gravarFotoDoDia(hoje, r);
  return r;
}

/** Compromisso do dia de todos, com cache curto (várias telas pedem na mesma hora). */
export const compromissosPaceEmCache = unstable_cache(calcularEGravar, ["compromisso-pace-v1"], { revalidate: 60, tags: ["compromisso"] });

/** Consolidado dos times (Mural e Gestão à vista) com o compromisso de cada pessoa calculado pelo pace. */
export async function buscarCompromissosDosTimesPace(admin: SupabaseClient, hoje: string): Promise<TimeCompromisso[]> {
  const base = await buscarCompromissosDosTimes(admin, hoje);
  let pace: Record<string, CompromissoPessoaPace> = {};
  try {
    pace = await compromissosPaceEmCache(hoje);
  } catch (e) {
    console.error("compromisso por pace indisponível, valem os lançados:", e);
    return base;
  }
  const { data: faltas } = await admin.from("compromissos").select("profile_id").eq("data", hoje).eq("falta", true);
  const faltaram = new Set((faltas ?? []).map((f) => f.profile_id as string));
  return base.map((t) => {
    const membros = t.pessoas.map((p) => ({ id: p.id, nome: p.nome, cargo: p.cargo }));
    const kpisPor = new Map<string, KpiPessoa[]>();
    for (const p of t.pessoas) {
      const dele = pace[p.id];
      kpisPor.set(p.id, dele && dele.slug === t.slug ? dele.kpis.map((k) => ({ chave: k.chave, label: k.label, meta: k.meta, realizado: k.realizado })) : p.kpis);
    }
    return montarTime(t.slug, t.nome, membros, kpisPor, faltaram);
  });
}
