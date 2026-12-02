// Gestão à vista por negócio (TV do time): compromisso do dia lançado x realizado de cada pessoa, o que o negócio produz no mês
// e os tops. Reúne as mesmas fontes dos painéis dos negócios (Sunne no Energy, leads no Finance, CRM e vendas no Match e na Acrópole).
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarCompromissosDosTimes } from "@/lib/compromisso-time";
import { buscarPainelEnergia } from "@/lib/energy-time";
import { buscarPaceNegocios } from "@/lib/pace-negocio";
import { buscarPainelFinance } from "@/lib/finance-time";
import { buscarPainelHead } from "@/lib/head-negocio";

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
  return candidatos.length === 1 ? candidatos[0] : null;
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
  const [times, { data: perfis }] = await Promise.all([buscarCompromissosDosTimes(admin, ctx.hoje), admin.from("profiles").select("id, full_name, avatar_url")]);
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
  const quadro: QuadroVista = { slug, nome: (negocio.equipe_nome as string | null) || (negocio.nome as string), bandeira: (negocio.equipe_bandeira as string | null) ?? null, compromisso, contas: null, producao: null, porCabeca: null, tops: [] };

  if (slug === "vorp-energy") {
    const painel = await buscarPainelEnergia(admin, ctx);
    quadro.contas = painel.pessoas
      .map((p) => ({ id: p.id, nome: p.nome, avatar: avatar(p.id), subidas: p.funil.subidas, validas: p.funil.subidas - p.funil.perdidas, invalidas: p.funil.perdidas }))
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
    const vendem = painel.time.filter((l) => l.recebido !== null);
    const metaMrrPessoa = vendem.length > 0 ? painel.mrr.meta / vendem.length : 0;
    quadro.porCabeca = vendem
      .map((l) => ({ id: l.id, nome: l.nome, avatar: avatar(l.id), recebido: { meta: l.recebido?.meta ?? 0, realizado: l.recebido?.recebido ?? 0 }, mrr: { meta: metaMrrPessoa, realizado: l.mrr } }))
      .sort((a, b) => b.recebido.realizado - a.recebido.realizado || a.nome.localeCompare(b.nome, "pt-BR"));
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
      { titulo: "Top recebido por cabeça no mês", unidade: "reais", itens: topN(vendem.map((l) => ({ nome: l.nome, avatar: avatar(l.id), valor: l.recebido?.recebido ?? 0 }))) },
    ];
  }
  return quadro;
}
