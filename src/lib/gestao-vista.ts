// Gestão à vista por negócio (TV do time): compromisso do dia lançado x realizado de cada pessoa, o que o negócio produz no mês
// e os tops. Reúne as mesmas fontes dos painéis dos negócios (Sunne no Energy, leads no Finance, CRM e vendas no Match e na Acrópole).
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarCompromissosDosTimes } from "@/lib/compromisso-time";
import { buscarPainelEnergia } from "@/lib/energy-time";
import { buscarPaceNegocios, limitesDoMes } from "@/lib/pace-negocio";
import { buscarPainelFinance } from "@/lib/finance-time";
import { buscarPainelHead } from "@/lib/head-negocio";
import { buscarPainelNegocios, type LinhaPainelNegocio } from "@/lib/negocio-painel";
import { CRM_POR_NEGOCIO } from "@/lib/integracoes/config";
import type { PerdidosGravados } from "@/lib/perdidos";

export type UnidadeVista = "num" | "reais" | "kwh";

export type LinhaCompromissoVista = {
  id: string;
  nome: string;
  avatar: string | null;
  lancou: boolean;
  faltou: boolean;
  automatico: boolean;
  atingimento: number | null;
  kpis: { chave: string; label: string; meta: number; realizado: number }[];
};

export type TopVista = { titulo: string; unidade: UnidadeVista; itens: { nome: string; avatar: string | null; valor: number }[] };

export type QuadroVista = {
  slug: string;
  nome: string;
  /** Bandeira do time (arquivo em /public), usada no cabeçalho. */
  bandeira: string | null;
  compromisso: LinhaCompromissoVista[];
  /** Energy: contas subidas de cada pessoa, das quais válidas (não perdidas) e inválidas (perdidas). */
  contas: { id: string; nome: string; avatar: string | null; subidas: number; validas: number; invalidas: number }[] | null;
  /** Finance: o valor produzido no mês contra a meta. */
  producao: { rotulo: string; meta: number; realizado: number } | null;
  /** Match e Acrópole: recebido e MRR de cada pessoa contra a meta. */
  porCabeca: { id: string; nome: string; avatar: string | null; recebido: { meta: number; realizado: number }; mrr: { meta: number; realizado: number } }[] | null;
  tops: TopVista[];
};

/** Soma, por indicador, o compromisso de quem lançou (pura). */
export function somarKpis(linhas: Pick<LinhaCompromissoVista, "lancou" | "kpis">[]): LinhaCompromissoVista["kpis"] {
  const por = new Map<string, LinhaCompromissoVista["kpis"][number]>();
  for (const l of linhas) {
    if (!l.lancou) continue;
    for (const k of l.kpis) {
      const t = por.get(k.chave) ?? { chave: k.chave, label: k.label, meta: 0, realizado: 0 };
      t.meta += k.meta;
      t.realizado += k.realizado;
      por.set(k.chave, t);
    }
  }
  return Array.from(por.values());
}

/** Última tela: cada negócio contra a meta do mês, como o painel do Mural. */
export type ResumoVista = { mesLabel: string; ritmoPct: number | null; linhas: LinhaPainelNegocio[] };

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export async function buscarResumoVista(admin: SupabaseClient, ctx: { ano: number; mes: number; hoje: string }): Promise<ResumoVista> {
  const linhas = await buscarPainelNegocios(admin, ctx.ano, ctx.mes);
  // Ritmo: % do mês já transcorrido (a barra mostra onde deveria estar hoje).
  const ritmoPct = Math.round((Number(ctx.hoje.slice(8, 10)) / new Date(ctx.ano, ctx.mes, 0).getDate()) * 100);
  return { mesLabel: `${MESES[ctx.mes - 1]} de ${ctx.ano}`, ritmoPct, linhas };
}

/** Última tela: o compromisso do dia de cada negócio, somado (prometido x cumprido). */
export type ConsolidadoVista = {
  slug: string;
  nome: string;
  bandeira: string | null;
  kpis: { chave: string; label: string; meta: number; realizado: number }[];
  lancaram: number;
  esperados: number;
  /** Atingimento médio de quem lançou (0 a 1); null = ninguém lançou. */
  atingimento: number | null;
};

export async function buscarConsolidadoVista(admin: SupabaseClient, slugs: readonly string[], hoje: string): Promise<ConsolidadoVista[]> {
  const [times, { data: negocios }] = await Promise.all([
    buscarCompromissosDosTimes(admin, hoje),
    admin.from("negocios").select("slug, nome, equipe_nome, equipe_bandeira").in("slug", slugs as string[]),
  ]);
  const info = new Map((negocios ?? []).map((n) => [n.slug as string, n]));
  return slugs.flatMap((slug) => {
    const t = times.find((x) => x.slug === slug);
    const n = info.get(slug);
    if (!t || !n) return [];
    return [
      {
        slug,
        nome: ((n.equipe_nome as string | null) || (n.nome as string)) ?? slug,
        bandeira: (n.equipe_bandeira as string | null) ?? null,
        kpis: t.kpis.map((k) => ({ chave: k.chave, label: k.label, meta: k.meta, realizado: k.realizado })),
        lancaram: t.lancaram,
        esperados: t.esperados,
        atingimento: t.atingimento,
      },
    ];
  });
}

export const NEGOCIOS_DA_VISTA = ["vorp-energy", "vorp-finance", "matchsales", "vorp"] as const;

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

/**
 * Perfil do portal de um nome do CRM (ex.: "Fernando César F. Honorato"): nome igual ou, se não houver, o único perfil que
 * tem o primeiro e o último nome do CRM (pura). null = não achou ou ficou ambíguo.
 */
export function perfilDoNomeCrm(nomeCrm: string, perfis: { id: string; nome: string }[]): { id: string; nome: string } | null {
  const alvo = semAcento(nomeCrm);
  const igual = perfis.find((p) => semAcento(p.nome) === alvo);
  if (igual) return igual;
  const tokens = alvo.split(" ").filter(Boolean);
  const primeiro = tokens[0];
  const ultimo = tokens[tokens.length - 1];
  if (!primeiro) return null;
  const candidatos = perfis.filter((p) => {
    const t = semAcento(p.nome).split(" ").filter(Boolean);
    return t.includes(primeiro) && (tokens.length === 1 || t.includes(ultimo));
  });
  if (candidatos.length === 1) return candidatos[0];
  if (candidatos.length > 1) return null;
  // O nome do CRM pode ser mais completo que o do perfil ("Silvio de Azevedo Rocha Filho" x "Silvio de Azevedo").
  const contidos = perfis.filter((p) => {
    const t = semAcento(p.nome).split(" ").filter(Boolean);
    return t.length >= 2 && t.every((x) => tokens.includes(x));
  });
  return contidos.length === 1 ? contidos[0] : null;
}

/**
 * Contas inválidas do Energy: leads perdidos no mês por um dos motivos de conta inviável (consumo baixo, baixa renda, projeto
 * solar…), que o time manda direto para a perda em vez de subir a conta. Contadas por perfil do responsável (pura).
 */
export function invalidasPorPerfil(leads: { motivo: string | null; responsavel: string | null; perdidoEm: string }[], mes: string, motivos: readonly string[], perfis: { id: string; nome: string }[]): Map<string, number> {
  const inviaveis = new Set(motivos.map(semAcento));
  const out = new Map<string, number>();
  for (const l of leads) {
    if (!l.perdidoEm.startsWith(mes) || !l.motivo || !inviaveis.has(semAcento(l.motivo)) || !l.responsavel) continue;
    const p = perfilDoNomeCrm(l.responsavel, perfis);
    if (p) out.set(p.id, (out.get(p.id) ?? 0) + 1);
  }
  return out;
}

/** Maiores valores primeiro, sem zeros, limitado a `n` (pura). */
export function topN(itens: { nome: string; avatar: string | null; valor: number }[], n = 5): TopVista["itens"] {
  return itens
    .filter((i) => i.valor > 0)
    .sort((a, b) => b.valor - a.valor || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n);
}

export async function buscarQuadroVista(admin: SupabaseClient, slug: string, ctx: { ano: number; mes: number; hoje: string }): Promise<QuadroVista | null> {
  const { data: negocio } = await admin.from("negocios").select("id, slug, nome, equipe_nome, equipe_bandeira").eq("slug", slug).maybeSingle();
  if (!negocio) return null;
  const [times, { data: perfis }] = await Promise.all([buscarCompromissosDosTimes(admin, ctx.hoje), admin.from("profiles").select("id, full_name, avatar_url, role, ativo")]);
  const avatarPorId = new Map((perfis ?? []).map((p) => [p.id as string, (p.avatar_url as string | null) ?? null]));
  const todosPerfis = (perfis ?? []).map((p) => ({ id: p.id as string, nome: p.full_name as string }));
  const avatar = (id: string) => avatarPorId.get(id) ?? null;

  const time = times.find((t) => t.slug === slug);
  const compromisso: LinhaCompromissoVista[] = (time?.pessoas ?? []).map((p) => ({
    id: p.id,
    nome: p.nome,
    avatar: avatar(p.id),
    lancou: p.lancou,
    faltou: p.faltou,
    automatico: !!p.automatico,
    atingimento: p.atingimento,
    kpis: p.kpis,
  }));
  // Acrópole: o closer (Bruno) vende quase tudo e o compromisso dele é a soma do que o time se comprometeu a fazer.
  if (slug === "vorp") {
    const doTimeSdr = compromisso.filter((c) => !c.automatico);
    for (const c of compromisso) {
      if (!c.automatico) continue;
      c.kpis = somarKpis(doTimeSdr);
      c.lancou = doTimeSdr.some((x) => x.lancou) && c.kpis.some((k) => k.meta > 0);
      c.automatico = false;
    }
  }
  const quadro: QuadroVista = { slug, nome: (negocio.equipe_nome as string | null) || (negocio.nome as string), bandeira: (negocio.equipe_bandeira as string | null) ?? null, compromisso, contas: null, producao: null, porCabeca: null, tops: [] };

  if (slug === "vorp-energy") {
    const painel = await buscarPainelEnergia(admin, ctx, { incluirHead: true });
    // Válidas = contas que subiram na Sunne. Inválidas = as que o time viu que não serviam e mandou direto para a perda no
    // Pipefácil (motivos de conta inviável); somadas, são as contas subidas.
    const { data: perdidos } = await admin.from("integracao_estado").select("valor").eq("chave", "perdidos:vorp-energy").maybeSingle();
    const mesChave = `${ctx.ano}-${String(ctx.mes).padStart(2, "0")}`;
    const motivos = CRM_POR_NEGOCIO["vorp-energy"]?.funilUnico?.contaPorPerda?.motivos ?? [];
    const invalidas = invalidasPorPerfil(((perdidos?.valor as PerdidosGravados | null)?.leads ?? []), mesChave, motivos, todosPerfis);
    quadro.contas = painel.pessoas
      .map((p) => {
        const validas = p.funil.subidas;
        const inval = invalidas.get(p.id) ?? 0;
        return { id: p.id, nome: p.nome, avatar: avatar(p.id), subidas: validas + inval, validas, invalidas: inval };
      })
      .sort((a, b) => b.subidas - a.subidas || a.nome.localeCompare(b.nome, "pt-BR"));
    quadro.tops = [
      { titulo: "Top kWh assinados no mês", unidade: "kwh", itens: topN(painel.pessoas.map((p) => ({ nome: p.nome, avatar: avatar(p.id), valor: p.kwhAssinados }))) },
      { titulo: "Top kWh fechados no mês", unidade: "kwh", itens: topN(painel.pessoas.map((p) => ({ nome: p.nome, avatar: avatar(p.id), valor: p.producao.kwh }))) },
    ];
  } else if (slug === "vorp-finance") {
    const [pace] = await buscarPaceNegocios(admin, ctx.ano, ctx.mes, ctx.hoje, [slug]);
    if (pace) {
      const painel = await buscarPainelFinance(admin, pace, ctx);
      quadro.producao = { rotulo: "Valor produzido no mês", meta: painel.equipe.reais.meta, realizado: painel.equipe.reais.recebido };
      quadro.tops = [
        { titulo: "Top entrevistas do mês", unidade: "num", itens: topN(painel.pessoas.map((p) => ({ nome: p.nome, avatar: avatar(p.id), valor: p.entrevistas }))) },
        { titulo: "Top subidos do mês", unidade: "num", itens: topN(painel.pessoas.map((p) => ({ nome: p.nome, avatar: avatar(p.id), valor: p.subidos }))) },
        { titulo: "Top vendas do mês (R$)", unidade: "reais", itens: topN(painel.pessoas.map((p) => ({ nome: p.nome, avatar: avatar(p.id), valor: p.recebido }))) },
      ];
    }
  } else if (slug === "matchsales" || slug === "vorp") {
    const painel = await buscarPainelHead(admin, { id: negocio.id as string, slug }, ctx);
    const { inicio, fim } = limitesDoMes(ctx.ano, ctx.mes);
    const fimExcl = new Date(Date.parse(fim + "T00:00:00Z") + 86400_000).toISOString().slice(0, 10);
    const { data: vendasMes } = await admin.from("vendas").select("profile_id, indicador_id, valor, mrr").eq("negocio_id", negocio.id).gte("data", inicio).lt("data", fimExcl).range(0, 19999);
    let vendem: { id: string; nome: string; recebido: { meta: number; realizado: number }; mrr: { meta: number; realizado: number } }[];
    if (slug === "vorp") {
      // Acrópole: quem fecha é o closer, então o recebido e o MRR por cabeça são do pré-vendas (SDR/BDR) que originou a venda
      // (ou que vendeu sozinho); a meta do negócio se divide em partes iguais entre eles.
      const { data: pre } = await admin.from("profile_negocios").select("profile_id, profiles!inner(id, full_name, ativo)").eq("negocio_id", negocio.id).in("cargo", ["sdr", "bdr", "pre_vendas"]);
      type P = { profile_id: string; profiles: { id: string; full_name: string; ativo: boolean } | { id: string; full_name: string; ativo: boolean }[] };
      const sdrs = ((pre ?? []) as unknown as P[]).map((l) => (Array.isArray(l.profiles) ? l.profiles[0] : l.profiles)).filter((p) => p?.ativo);
      vendem = sdrs.map((p) => {
        const minhas = (vendasMes ?? []).filter((v) => v.indicador_id === p.id || v.profile_id === p.id);
        return {
          id: p.id,
          nome: p.full_name,
          recebido: { meta: painel.recebido.meta / Math.max(1, sdrs.length), realizado: minhas.reduce((s, v) => s + Number(v.valor ?? 0), 0) },
          mrr: { meta: painel.mrr.meta / Math.max(1, sdrs.length), realizado: minhas.reduce((s, v) => s + Number(v.mrr ?? 0), 0) },
        };
      });
    } else {
      const executivos = painel.time.filter((l) => l.recebido !== null);
      vendem = executivos.map((l) => ({ id: l.id, nome: l.nome, recebido: { meta: l.recebido?.meta ?? 0, realizado: l.recebido?.recebido ?? 0 }, mrr: { meta: painel.mrr.meta / executivos.length, realizado: l.mrr } }));
    }
    quadro.porCabeca = vendem
      .map((l) => ({ ...l, avatar: avatar(l.id) }))
      .sort((a, b) => b.recebido.realizado - a.recebido.realizado || a.nome.localeCompare(b.nome, "pt-BR"));
    // O Diretor também vende (Galácticos e Acrópole) e entra no ranking de recebido; ele é extra, fora das metas.
    const ranqueados = vendem.map((l) => ({ nome: l.nome, avatar: avatar(l.id), valor: l.recebido.realizado }));
    {
      const diretor = (perfis ?? []).find((p) => p.role === "diretor" && p.ativo !== false);
      if (diretor && !vendem.some((l) => l.id === diretor.id)) {
        const meu = (vendasMes ?? []).filter((v) => v.profile_id === diretor.id).reduce((s, v) => s + Number(v.valor ?? 0), 0);
        ranqueados.push({ nome: diretor.full_name as string, avatar: avatar(diretor.id as string), valor: meu });
      }
    }
    const mesChave = `${ctx.ano}-${String(ctx.mes).padStart(2, "0")}`;
    const { data: ranking } = await admin.from("integracao_estado").select("valor").eq("chave", `ranking:${slug}:${mesChave}`).maybeSingle();
    const r = (ranking?.valor ?? {}) as Record<string, { nome: string; total: number }[]>;
    // Só quem é do time do negócio entra nos tops (o ranking do CRM traz também o Diretor e quem não tem perfil).
    const doTime = new Set(compromisso.map((c) => c.id));
    const doRanking = (etapa: string) =>
      (r[etapa] ?? []).flatMap((p) => {
        const perfil = p.nome === "Sem responsável" ? null : perfilDoNomeCrm(p.nome, todosPerfis);
        return perfil && doTime.has(perfil.id) ? [{ nome: perfil.nome, avatar: avatar(perfil.id), valor: p.total }] : [];
      });
    quadro.tops = [
      { titulo: "Top agendamentos do mês", unidade: "num", itens: topN(doRanking("reunioes_agendadas")) },
      { titulo: "Top reuniões realizadas do mês", unidade: "num", itens: topN(doRanking("reunioes_realizadas")) },
      { titulo: "Top recebido por cabeça no mês", unidade: "reais", itens: topN(ranqueados) },
    ];
  }
  return quadro;
}
