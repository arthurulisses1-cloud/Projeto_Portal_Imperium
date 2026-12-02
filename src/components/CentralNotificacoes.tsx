import { createClient } from "@/lib/supabase/server";
import { IconLaurel } from "@/components/ui/icons";
import { Badge } from "@/components/ui/Badge";
import { calcularThreshold, buscarProducaoMesParaMarcos } from "@/lib/marcos";
import { buscarMetaComTaxas, calcularFunilMeta, buscarRealizadoDia, type EscopoTime } from "@/lib/metas";
import { resolverIdsDoEscopo } from "@/lib/pace";
import { FUNNEL_STAGES, FUNNEL_LABELS, type FunilEtapa } from "@/lib/funil";
import { hojeBR, amanhaBR, paraDataUTC, ehFimDeSemana, ultimoDiaUtilAntes } from "@/lib/data-br";
import { buscarSubidos, contarPorPessoa } from "@/lib/subidos";
import { DISPENSADOS_COMPROMISSO } from "@/lib/acessos-especiais";
import { idsComCompromissoAutomatico } from "@/lib/compromisso-time";
import { buscarFeedbacksMes, type AlvoFeedback } from "@/lib/feedback-mes";
import FeedbackMes, { type ItemFeedback } from "@/components/FeedbackMes";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ReactNode } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { MATRI_ANTIGO_ATIVO } from "@/lib/rotas-legadas";
import { desmarcarFaltaTime, marcarFaltaTime } from "@/app/(app)/exercito/actions";

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

type StatusTime = {
  nivel: "exercito" | "tribo";
  nome: string;
  entrevistas: number;
  entrevistasMeta: number | null;
  assinaturas: number;
  assinaturasMeta: number | null;
  pagos: number;
  pagosMeta: number | null;
};

// "X está fazendo..." por Exército/Tribo — pedido do Diretor, 2026-09-18.
// Cada time usa a MESMA fórmula do bloco "Até agora, seu time está
// fazendo" (buscarRealizadoDia + calcularFunilMeta/diasNoMes), só que
// escopado a cada Exército/Tribo em vez da firma inteira.
async function buscarStatusPorTime(supabase: SupabaseClient, hojeStr: string, diasNoMes: number): Promise<StatusTime[]> {
  const [{ data: exercitos }, { data: tribos }] = await Promise.all([
    supabase.from("exercitos").select("id, nome").order("nome"),
    supabase.from("tribos").select("id, nome, exercito_id"),
  ]);

  async function statusDoEscopo(nivel: "exercito" | "tribo", nome: string, escopoTime: EscopoTime): Promise<StatusTime> {
    const ids = await resolverIdsDoEscopo(supabase, escopoTime);
    const [{ metaCredito, metaTicketMedio, taxas }, realizado] = await Promise.all([
      buscarMetaComTaxas(supabase, escopoTime),
      buscarRealizadoDia(supabase, escopoTime, ids, hojeStr),
    ]);
    const cascata = calcularFunilMeta(metaCredito, metaTicketMedio, taxas);
    const metaDia = (v: number | null) => (v !== null ? Math.round(v / diasNoMes) : null);
    return {
      nivel,
      nome,
      entrevistas: realizado.entrevistas,
      entrevistasMeta: metaDia(cascata.entrevistas),
      assinaturas: realizado.assinaturas,
      assinaturasMeta: metaDia(cascata.assinaturas),
      pagos: realizado.pagos,
      pagosMeta: metaDia(cascata.pagos),
    };
  }

  const resultado: StatusTime[] = [];
  for (const e of exercitos ?? []) {
    resultado.push(await statusDoEscopo("exercito", e.nome, { tipo: "exercito", exercitoId: e.id }));
    for (const t of (tribos ?? []).filter((t) => t.exercito_id === e.id)) {
      resultado.push(await statusDoEscopo("tribo", t.nome, { tipo: "tribo", triboId: t.id }));
    }
  }
  return resultado;
}

// Antes era a aba "/central" — agora embutido direto no Mural, escopado por
// quem tá vendo: Diretor vê a firma inteira, Líder só o próprio Exército,
// Closer só a própria Tribo, SDR só a própria produção (via `escopo`; sem
// escopo = sem filtro extra = firma inteira).
type Escopo = EscopoTime;

export default async function CentralNotificacoes({
  escopo = null,
  viewerId,
  ocultarLegado = true,
  apenasIds,
  topo,
}: {
  /** Conteúdo no alto da Central (ex.: os quadros de compromisso do dia de cada time, na visão do Diretor). */
  topo?: ReactNode;
  /** Só as pessoas do time (negócio) de quem vê: fora delas ninguém aparece, e os números da firma inteira somem. Só o Diretor vê tudo. */
  apenasIds?: string[];
  escopo?: Escopo;
  viewerId?: string;
  /** Limpeza do CRM antigo (2026-11): esconde "Como cada Exército/Tribo está no mês" e "Subidos pro compliance". */
  ocultarLegado?: boolean;
}) {
  const supabase = await createClient();
  const pessoal = escopo?.tipo === "individual";

  const { data: pessoasRaw } = await supabase
    .from("profiles")
    .select("id, full_name, role, data_admissao, tribo:tribos!profiles_tribo_id_fkey(id, nome, exercito_id)")
    .in("role", ["sdr", "closer"])
    .eq("ativo", true);

  type TriboRef = { id: string; nome: string; exercito_id: string };
  const pessoasEscopo = (pessoasRaw ?? []).filter((p) => {
    if (apenasIds && !apenasIds.includes(p.id)) return false;
    if (!escopo) return true;
    const tribo = p.tribo as unknown as TriboRef | null;
    if (escopo.tipo === "individual") return p.id === escopo.profileId;
    if (escopo.tipo === "tribo") return tribo?.id === escopo.triboId;
    return tribo?.exercito_id === escopo.exercitoId;
  });
  const pessoas = pessoasEscopo.map((p) => ({ id: p.id, full_name: p.full_name, role: p.role, data_admissao: p.data_admissao }));
  const ids = pessoas.map((p) => p.id);

  const hoje = hojeBR();

  // "Como está no mês" — SDR vê o próprio; Closer vê cada membro da Tribo;
  // Líder vê um por Tribo do Exército (pedido do Diretor, 2026-10-13). O
  // Diretor (sem escopo) já tem o "Por time" abaixo.
  let itensFeedback: ItemFeedback[] = [];
  let tituloFeedback = "";
  {
    const alvos: AlvoFeedback[] = [];
    const nomes = new Map<string, string>();
    if (!escopo) {
      // Diretor: um feedback por Exército (soma das Tribos dele)
      const { data: exercitosDir } = await supabase.from("exercitos").select("id, nome").order("nome");
      for (const ex of exercitosDir ?? []) {
        const doExercito = (pessoasRaw ?? []).filter((p) => (p.tribo as unknown as TriboRef | null)?.exercito_id === ex.id);
        const triboIds = Array.from(new Set(doExercito.map((p) => (p.tribo as unknown as TriboRef).id)));
        if (doExercito.length === 0) continue;
        alvos.push({ chave: ex.id, tipo: "time", profileIds: doExercito.map((p) => p.id), papel: "sdr", triboId: null, triboIds });
        nomes.set(ex.id, ex.nome);
      }
      tituloFeedback = "Como cada Exército está no mês";
    } else if (escopo.tipo === "exercito") {
      const porTribo = new Map<string, { nome: string; ids: string[] }>();
      for (const p of pessoasEscopo) {
        const t = p.tribo as unknown as TriboRef | null;
        if (!t) continue;
        const atual = porTribo.get(t.id) ?? { nome: t.nome, ids: [] };
        atual.ids.push(p.id);
        porTribo.set(t.id, atual);
      }
      for (const [triboId, t] of Array.from(porTribo)) {
        alvos.push({ chave: triboId, tipo: "time", profileIds: t.ids, papel: "sdr", triboId });
        nomes.set(triboId, t.nome);
      }
      tituloFeedback = "Como cada Tribo está no mês";
    } else {
      for (const p of pessoasEscopo) {
        const t = p.tribo as unknown as TriboRef | null;
        alvos.push({ chave: p.id, tipo: "pessoa", profileIds: [p.id], papel: p.role === "closer" ? "closer" : "sdr", triboId: t?.id ?? null });
        nomes.set(p.id, p.full_name);
      }
      tituloFeedback = escopo.tipo === "individual" ? "Como você está no mês" : "Como cada membro da Tribo está no mês";
    }
    try {
      const feedbacks = ocultarLegado ? new Map<string, never>() : await buscarFeedbacksMes(supabase, hoje, alvos);
      itensFeedback = alvos.flatMap((a) => {
        const f = feedbacks.get(a.chave);
        return f ? [{ chave: a.chave, nome: nomes.get(a.chave) ?? "", feedback: f }] : [];
      });
    } catch (e) {
      // Feedback é um extra: se falhar, a Central continua inteira.
      console.error("CentralNotificacoes: feedback do mês falhou", e);
    }
  }

  const { data: compromissosHoje } = ids.length
    ? await supabase
        .from("compromissos")
        .select(
          "profile_id, lancado, falta, entrevistas_comp, entrevistas_real, assinaturas_comp, assinaturas_real, pagos_comp, pagos_real, subidos_comp"
        )
        .eq("data", hoje)
        .in("profile_id", ids)
    : { data: [] };
  // Subidos (registrados em Meus Leads) — fora do funil de propósito, só no
  // compromisso e neste report (pedido do Diretor, 2026-10-09).
  const idsComSubido = pessoas.filter((p) => p.role === "closer").map((p) => p.id);
  const subidosMesRegistros = await buscarSubidos(supabase, hoje.slice(0, 7) + "-01", amanhaBR(), idsComSubido);
  const subidosHojeQtd = subidosMesRegistros.filter((r) => r.data === hoje).length;
  const subidosMesQtd = subidosMesRegistros.length;
  const subidosHojePorPessoa = contarPorPessoa(subidosMesRegistros.filter((r) => r.data === hoje));
  const souCloser = !!viewerId && idsComSubido.includes(viewerId);
  const mostrarSubidos = !ocultarLegado && idsComSubido.length > 0 && (!pessoal || souCloser);

  // Quem lança pelo compromisso dos negócios (indicadores do cargo, em compromisso_kpis) também já lançou: conta se há
  // algum indicador com compromisso do dia. Lido com o admin porque a RLS só deixa cada um ver o próprio.
  const { data: kpisHoje } = ids.length ? await createAdminClient().from("compromisso_kpis").select("profile_id, meta").eq("data", hoje).gt("meta", 0).in("profile_id", ids) : { data: [] };
  const lancouHoje = new Set([...(compromissosHoje ?? []).filter((c) => c.lancado).map((c) => c.profile_id), ...(kpisHoje ?? []).map((k) => k.profile_id as string)]);
  // Quem já foi marcado como falta hoje não "esqueceu" de lançar — não faz
  // sentido cobrar compromisso de quem tá ausente.
  const faltouHoje = new Set((compromissosHoje ?? []).filter((c) => c.falta).map((c) => c.profile_id));
  // Closer da Acrópole tem compromisso automático: não há o que lançar.
  const automaticosHoje = ids.length ? await idsComCompromissoAutomatico(createAdminClient(), ids) : new Set<string>();
  // Sábado e domingo não têm compromisso diário — não cobra (pedido do
  // Diretor, 2026-09-07).
  const naoLancaram = ehFimDeSemana(hoje)
    ? []
    : (pessoas ?? []).filter((p) => !lancouHoje.has(p.id) && !faltouHoje.has(p.id) && !DISPENSADOS_COMPROMISSO.has(p.id) && !automaticosHoje.has(p.id));

  // Compromisso do dia — pedido do Diretor, 2026-09-11: SDR vê o próprio;
  // Closer vê o próprio + o da Tribo; Líder vê o do Exército inteiro. Só o
  // dono da UI (SDR/Closer) tem uma linha PESSOAL pra mostrar — pra Líder,
  // "meuCompromisso" fica null de propósito (ele só acompanha a equipe).
  const meuCompromisso = viewerId ? (compromissosHoje ?? []).find((c) => c.profile_id === viewerId) ?? null : null;
  const mostrarCompromissoTime = escopo?.tipo === "tribo" || escopo?.tipo === "exercito";
  const agregadoCompromissoTime = mostrarCompromissoTime
    ? (compromissosHoje ?? []).reduce(
        (acc, c) => ({
          entrevistasComp: acc.entrevistasComp + c.entrevistas_comp,
          entrevistasReal: acc.entrevistasReal + c.entrevistas_real,
          assinaturasComp: acc.assinaturasComp + c.assinaturas_comp,
          assinaturasReal: acc.assinaturasReal + c.assinaturas_real,
          pagosComp: acc.pagosComp + c.pagos_comp,
          pagosReal: acc.pagosReal + c.pagos_real,
          subidosComp: acc.subidosComp + (c.subidos_comp ?? 0),
        }),
        { entrevistasComp: 0, entrevistasReal: 0, assinaturasComp: 0, assinaturasReal: 0, pagosComp: 0, pagosReal: 0, subidosComp: 0 }
      )
    : null;

  const { data: marcos } = await supabase.from("marcos").select("id, nome, threshold, icone").order("ordem");
  // Mesma base que buscarProgressoMarcos (src/lib/marcos.ts): mês corrente,
  // não acumulado do ano — os thresholds são metas de UM mês. Passa pela
  // mesma função que aplica a regra pontual "Compra vale metade" (pedido do
  // Diretor, 2026-08-29 — só na competência marcada em MARCO_COMPETENCIAS_
  // COMPRA_METADE, ver src/lib/marcos.ts).
  const inicioMesMarcos = hoje.slice(0, 7) + "-01";
  const producaoMesPorPessoa = await buscarProducaoMesParaMarcos(supabase, ids, inicioMesMarcos);

  // Marco já resgatado (QUALQUER mês, pra sempre) não entra mais na conta —
  // achado 2026-08-29: o Marcus Ryquelme já ganhou o fone uma vez e ainda
  // aparecia como "perto de bater" o mesmo fone, que não dá pra ganhar de
  // novo. Resgate é por marco+pessoa, vitalício (ver marcos.ts).
  const { data: resgatesTodos } = ids.length
    ? await supabase.from("marcos_resgates").select("profile_id, marco_id").in("profile_id", ids)
    : { data: [] };
  const marcosResgatadosPorPessoa = new Map<string, Set<string>>();
  for (const r of resgatesTodos ?? []) {
    if (!marcosResgatadosPorPessoa.has(r.profile_id)) marcosResgatadosPorPessoa.set(r.profile_id, new Set());
    marcosResgatadosPorPessoa.get(r.profile_id)!.add(r.marco_id);
  }
  function marcosDisponiveisPara(profileId: string) {
    const jaResgatados = marcosResgatadosPorPessoa.get(profileId);
    return (marcos ?? []).filter((m) => !jaResgatados?.has(m.id));
  }

  // "Perto" de verdade = já fez pelo menos 70% do menor marco ainda não
  // batido no mês — sem esse corte, a lista sempre mostrava as 5 pessoas
  // MENOS LONGE (mesmo estando a 50-80% de distância), o que não é "perto"
  // de nada na prática.
  const pertoDeMarco = (MATRI_ANTIGO_ATIVO ? pessoas : [])
    .map((p) => {
      const producao = producaoMesPorPessoa.get(p.id) ?? 0;
      const proximo = marcosDisponiveisPara(p.id)
        .map((m) => ({ ...m, threshold: calcularThreshold(m.nome, m.threshold, p.role) }))
        .filter((m) => producao < m.threshold)
        .sort((a, b) => a.threshold - b.threshold)[0];
      if (!proximo) return null;
      return { id: p.id, nome: p.full_name, marco: proximo.nome, icone: proximo.icone, falta: proximo.threshold - producao, threshold: proximo.threshold };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .filter((x) => x.falta <= x.threshold * 0.3)
    .sort((a, b) => a.falta - b.falta)
    .slice(0, 5);

  // Quem bateu marco (pedido do Diretor, 2026-08-29) — pega o marco MAIS
  // CARO, entre os ainda NÃO resgatados por essa pessoa, que a produção do
  // mês já alcança — celebra a maior conquista disponível, não repete um
  // marco que ela já ganhou em outro mês.
  const bateuMarco = (MATRI_ANTIGO_ATIVO ? pessoas : [])
    .map((p) => {
      const producao = producaoMesPorPessoa.get(p.id) ?? 0;
      const maiorBatido = marcosDisponiveisPara(p.id)
        .map((m) => ({ ...m, threshold: calcularThreshold(m.nome, m.threshold, p.role) }))
        .filter((m) => producao >= m.threshold)
        .sort((a, b) => b.threshold - a.threshold)[0];
      if (!maiorBatido) return null;
      return { id: p.id, nome: p.full_name, marco: maiorBatido.nome, icone: maiorBatido.icone, producao };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.producao - a.producao);

  const agora = paraDataUTC(hoje);
  const aniversarios = (pessoas ?? [])
    .filter((p) => p.data_admissao)
    .map((p) => {
      const admissao = paraDataUTC(p.data_admissao);
      const proximoAniversario = new Date(Date.UTC(agora.getUTCFullYear(), admissao.getUTCMonth(), admissao.getUTCDate()));
      if (proximoAniversario < new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate()))) {
        proximoAniversario.setUTCFullYear(agora.getUTCFullYear() + 1);
      }
      const dias = Math.round((proximoAniversario.getTime() - agora.getTime()) / 86400000);
      const anos = proximoAniversario.getUTCFullYear() - admissao.getUTCFullYear();
      return { id: p.id, nome: p.full_name, dias, anos };
    })
    .filter((a) => a.dias >= 0 && a.dias <= 7)
    .sort((a, b) => a.dias - b.dias);

  // "Ontem seu time fez": funil realizado ONTEM (não hoje — hoje ainda tá
  // em andamento) contra a meta do MÊS pró-rateada por dia (mesmo padrão de
  // /producao: meta_mensal ÷ dias do mês).
  //
  // "Pagos" é especial: weekly_operacoes.data é a data de ASSINATURA, não
  // de pagamento — status vira PAGO dias depois, então filtrar por
  // status='PAGO' e data=ontem quase sempre dá zero (só pega quem assinou E
  // pagou no mesmo dia). Usa pago_em (migration 0041 — a sync grava a data
  // real em que cada operação virou PAGO) tanto pra R$ Pago quanto pra
  // contagem de "pagos", em vez do producao_funil.etapa='pagos' (que tem a
  // mesma limitação de ser keyed pela data de assinatura).
  const ontemStr = ultimoDiaUtilAntes(agora).toISOString().slice(0, 10);
  const hojeStr = hoje;
  const diasNoMes = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + 1, 0)).getUTCDate();

  const [
    { data: funilOntem },
    { data: opsAssinadoOntem },
    { data: opsPagoOntem },
    { metaCredito, metaTicketMedio, taxas },
    realizadoHoje,
    realizadoOntemCorrigido,
  ] = await Promise.all([
      ids.length
        ? supabase
            .from("producao_funil")
            .select("etapa, realizado")
            .in("profile_id", ids)
            .neq("etapa", "pagos")
            .eq("data", ontemStr)
        : Promise.resolve({ data: [] }),
      ids.length
        ? supabase
            .from("weekly_operacoes")
            .select("valor, sdr_profile_id, closer_profile_id")
            .eq("data", ontemStr)
            .or(`sdr_profile_id.in.(${ids.join(",")}),closer_profile_id.in.(${ids.join(",")})`)
        : Promise.resolve({ data: [] }),
      ids.length
        ? supabase
            .from("weekly_operacoes")
            .select("valor, sdr_profile_id, closer_profile_id")
            .eq("pago_em", ontemStr)
            .or(`sdr_profile_id.in.(${ids.join(",")}),closer_profile_id.in.(${ids.join(",")})`)
        : Promise.resolve({ data: [] }),
      buscarMetaComTaxas(supabase, escopo),
      buscarRealizadoDia(supabase, escopo, ids, hojeStr),
      buscarRealizadoDia(supabase, escopo, ids, ontemStr),
    ]);

  // tentativas/alôs/conexões só têm o lado SDR (sem risco de duplicar com
  // Closer) — segue vindo direto do funil. Entrevistas/assinaturas/pagos
  // usam a versão sem duplicar (buscarRealizadoDia, ver src/lib/metas.ts).
  const realizadoOntem = Object.fromEntries(FUNNEL_STAGES.map((e) => [e, 0])) as Record<FunilEtapa, number>;
  for (const r of funilOntem ?? []) realizadoOntem[r.etapa as FunilEtapa] += r.realizado;
  realizadoOntem.entrevistas = realizadoOntemCorrigido.entrevistas;
  realizadoOntem.assinaturas = realizadoOntemCorrigido.assinaturas;
  realizadoOntem.pagos = realizadoOntemCorrigido.pagos;

  const metaMensalPorEtapa = calcularFunilMeta(metaCredito, metaTicketMedio, taxas);
  const metaOntemPorEtapa = Object.fromEntries(
    FUNNEL_STAGES.map((e) => [e, metaMensalPorEtapa[e] !== null ? Math.round(metaMensalPorEtapa[e]! / diasNoMes) : null])
  ) as Record<FunilEtapa, number | null>;
  const metaPagosR$Ontem = metaCredito / diasNoMes;

  const rAssinadoOntem = (opsAssinadoOntem ?? []).reduce((s, o) => s + Number(o.valor), 0);
  const rPagoOntem = (opsPagoOntem ?? []).reduce((s, o) => s + Number(o.valor), 0);

  const temAlgumaMeta = MATRI_ANTIGO_ATIVO && !apenasIds && Object.values(metaOntemPorEtapa).some((v) => v !== null);
  // Sempre mostra a seção pra quem tem escopo pessoal/time (mesmo sem ter
  // lançado ainda — vira um call-to-action, igual o card antigo fazia).
  const temCompromissoPraMostrar = pessoal || mostrarCompromissoTime;

  // "Por time" — pedido do Diretor, 2026-09-18: mesma leitura de "Até agora
  // seu time está fazendo", só que quebrada por Exército/Tribo, só na visão
  // do Diretor (escopo=null=firma inteira; Líder/Closer/SDR já têm o
  // próprio recorte acima, não precisam ver o detalhe dos outros times).
  const statusPorTime = MATRI_ANTIGO_ATIVO && !escopo && !apenasIds ? await buscarStatusPorTime(supabase, hojeStr, diasNoMes) : [];

  if (
    naoLancaram.length === 0 &&
    (pessoal || ehFimDeSemana(hoje) || !pessoas.some((p) => faltouHoje.has(p.id))) &&
    bateuMarco.length === 0 &&
    pertoDeMarco.length === 0 &&
    aniversarios.length === 0 &&
    !temAlgumaMeta &&
    !temCompromissoPraMostrar &&
    itensFeedback.length === 0 &&
    !topo
  )
    return null;

  return (
    <details open className="card-imp group">
      <summary className="mb-4 flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
        <h2 className="kicker">Central de Notificações</h2>
        <span className="flex items-center gap-2 text-xs text-stone-500">
          o que precisa da sua atenção
          <span className="text-[10px] transition group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="mb-4">
        <a
          href="/pace-negocio"
          className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 px-3 py-1 text-xs text-gold hover:bg-gold/10"
        >
          Ver pace →
        </a>
      </div>
      <div className="space-y-5">
        {topo}
        {!ocultarLegado && <FeedbackMes titulo={tituloFeedback} itens={itensFeedback} />}

        {temCompromissoPraMostrar && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">Compromisso de hoje</p>
            <div className="space-y-2">
              {meuCompromisso ? (
                <div className="rounded border border-imperium-line bg-imperium-bg/40 p-3">
                  {mostrarCompromissoTime && (
                    <p className="mb-1.5 text-[11px] uppercase tracking-wide text-stone-500">Seu compromisso</p>
                  )}
                  <ul className={`grid gap-x-4 gap-y-1 text-sm ${souCloser ? "grid-cols-4" : "grid-cols-3"}`}>
                    {(["entrevistas", "assinaturas", "pagos"] as const).map((etapa) => (
                      <li key={etapa} className="flex items-center justify-between">
                        <span className="text-stone-400">{FUNNEL_LABELS[etapa]}</span>
                        <span className="text-stone-200">
                          {meuCompromisso![`${etapa}_real`]}/{meuCompromisso![`${etapa}_comp`]}
                        </span>
                      </li>
                    ))}
                    {souCloser && (
                      <li className="flex items-center justify-between">
                        <span className="text-stone-400">Subidos</span>
                        <span className="text-stone-200">
                          {viewerId ? subidosHojePorPessoa.get(viewerId) ?? 0 : 0}/{(meuCompromisso as { subidos_comp?: number }).subidos_comp ?? 0}
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              ) : (
                pessoal && !DISPENSADOS_COMPROMISSO.has(viewerId ?? "") &&
                !ehFimDeSemana(hoje) && (
                  <p className="text-sm text-stone-500">
                    Você ainda não lançou o compromisso de hoje.{" "}
                    <a href="/compromisso" className="text-gold hover:underline">
                      Lançar agora
                    </a>
                  </p>
                )
              )}

              {agregadoCompromissoTime && (
                <div className="rounded border border-imperium-line bg-imperium-bg/40 p-3">
                  <p className="mb-1.5 text-[11px] uppercase tracking-wide text-stone-500">
                    {escopo?.tipo === "exercito" ? "Compromisso do Exército" : "Compromisso da Tribo"}
                  </p>
                  <ul className={`grid gap-x-4 gap-y-1 text-sm ${mostrarSubidos ? "grid-cols-4" : "grid-cols-3"}`}>
                    <li className="flex items-center justify-between">
                      <span className="text-stone-400">Entrevistas</span>
                      <span className="text-stone-200">
                        {agregadoCompromissoTime.entrevistasReal}/{agregadoCompromissoTime.entrevistasComp}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-stone-400">Assinaturas</span>
                      <span className="text-stone-200">
                        {agregadoCompromissoTime.assinaturasReal}/{agregadoCompromissoTime.assinaturasComp}
                      </span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-stone-400">Pagos</span>
                      <span className="text-stone-200">
                        {agregadoCompromissoTime.pagosReal}/{agregadoCompromissoTime.pagosComp}
                      </span>
                    </li>
                    {mostrarSubidos && (
                      <li className="flex items-center justify-between">
                        <span className="text-stone-400">Subidos</span>
                        <span className="text-stone-200">
                          {subidosHojeQtd}/{agregadoCompromissoTime.subidosComp}
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}

        {mostrarSubidos && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">Subidos pro compliance</p>
            <div className="flex gap-6 rounded border border-imperium-line bg-imperium-bg/40 p-3 text-sm">
              <p className="text-stone-400">
                Hoje <span className="font-display text-lg text-gold-bright">{subidosHojeQtd}</span>
              </p>
              <p className="text-stone-400">
                No mês <span className="font-display text-lg text-gold-bright">{subidosMesQtd}</span>
              </p>
            </div>
          </div>
        )}

        {temAlgumaMeta && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">
              {pessoal ? "Até agora, você está fazendo" : "Até agora, seu time está fazendo"}
            </p>
            <ul className="grid grid-cols-3 gap-x-4 gap-y-1.5 text-sm">
              {(["entrevistas", "assinaturas", "pagos"] as const).map((etapa) => (
                <li key={etapa} className="flex items-center justify-between">
                  <span className="text-stone-400">{FUNNEL_LABELS[etapa]}</span>
                  <span className="text-stone-200">
                    {realizadoHoje[etapa]}/{metaOntemPorEtapa[etapa] ?? "—"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {statusPorTime.length > 0 && (
          <details className="group/times">
            <summary className="mb-2 flex cursor-pointer list-none items-center gap-1.5 text-xs uppercase tracking-wide text-stone-500 hover:text-gold [&::-webkit-details-marker]:hidden">
              Por time
              <span className="text-[10px] normal-case text-stone-600 transition group-open/times:rotate-180">▾</span>
            </summary>
            <ul className="space-y-1">
              {statusPorTime.map((t) => (
                <li
                  key={t.nome}
                  className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 rounded px-2 py-1 text-sm ${
                    t.nivel === "exercito" ? "mt-1.5 bg-imperium-bg/40 font-medium text-stone-100 first:mt-0" : "pl-5 text-stone-300"
                  }`}
                >
                  <span>{t.nome} está fazendo</span>
                  <span className="flex gap-3 text-xs text-stone-400">
                    <span>
                      Entrev. <span className="text-stone-200">{t.entrevistas}/{t.entrevistasMeta ?? "—"}</span>
                    </span>
                    <span>
                      Assin. <span className="text-stone-200">{t.assinaturas}/{t.assinaturasMeta ?? "—"}</span>
                    </span>
                    <span>
                      Pagos <span className="text-stone-200">{t.pagos}/{t.pagosMeta ?? "—"}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        {temAlgumaMeta && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">{pessoal ? "Ontem, você fez" : "Ontem, seu time fez"}</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm sm:grid-cols-3">
              {FUNNEL_STAGES.map((etapa) => (
                <li key={etapa} className="flex items-center justify-between">
                  <span className="text-stone-400">{FUNNEL_LABELS[etapa]}</span>
                  <span className="text-stone-200">
                    {realizadoOntem[etapa]}/{metaOntemPorEtapa[etapa] ?? "—"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
              <span>
                R$ Assinado: <span className="text-gold">{moeda(rAssinadoOntem)}</span>
              </span>
              <span>
                R$ Pago: <span className="text-gold">{moeda(rPagoOntem)}</span> / meta {moeda(metaPagosR$Ontem)}
              </span>
            </div>
          </div>
        )}

        {naoLancaram.length > 0 && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">
              {pessoal ? "Você ainda não lançou o compromisso hoje" : `Não lançaram o compromisso hoje (${naoLancaram.length})`}
            </p>
            {!pessoal && (
              <>
                <ul className="flex flex-wrap gap-2">
                  {naoLancaram.map((p) => (
                    <li key={p.id}>
                      {/* Um clique no nome registra a falta de hoje (dá para desfazer logo abaixo). */}
                      <form action={marcarFaltaTime}>
                        <input type="hidden" name="profile_id" value={p.id} />
                        <button type="submit" title={"Clique para registrar falta de " + p.full_name + " hoje"} className="cursor-pointer transition hover:opacity-70">
                          <Badge tone="warning" variant="tag">
                            {p.full_name}
                          </Badge>
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] text-stone-600">Clique no nome de quem faltou para registrar a falta de hoje.</p>
              </>
            )}
          </div>
        )}

        {!pessoal && !ehFimDeSemana(hoje) && pessoas.some((p) => faltouHoje.has(p.id)) && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">Faltaram hoje</p>
            <ul className="flex flex-wrap gap-2">
              {pessoas
                .filter((p) => faltouHoje.has(p.id))
                .map((p) => (
                  <li key={p.id}>
                    <form action={desmarcarFaltaTime}>
                      <input type="hidden" name="profile_id" value={p.id} />
                      <button type="submit" title={"Desfazer a falta de " + p.full_name} className="cursor-pointer transition hover:opacity-70">
                        <Badge tone="neutral" variant="tag">
                          {p.full_name} · desfazer
                        </Badge>
                      </button>
                    </form>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {bateuMarco.length > 0 && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">Bateu Marco esse mês 🎉</p>
            <ul className="space-y-1.5">
              {bateuMarco.map((m) => (
                <li key={m.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-200">
                    {m.icone} {m.nome} → {m.marco}
                  </span>
                  <span className="text-success-bright">{moeda(m.producao)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {pertoDeMarco.length > 0 && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">Perto de bater um Marco</p>
            <ul className="space-y-1.5">
              {pertoDeMarco.map((m) => (
                <li key={m.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-200">
                    {m.icone} {m.nome} → {m.marco}
                  </span>
                  <span className="text-gold">faltam {moeda(m.falta)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {aniversarios.length > 0 && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">Aniversário de empresa (próximos 7 dias)</p>
            <ul className="space-y-1.5">
              {aniversarios.map((a) => (
                <li key={a.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-stone-200">
                    <IconLaurel className="h-3.5 w-3.5 text-gold" /> {a.nome}
                  </span>
                  <span className="text-gold">
                    {a.anos} {a.anos === 1 ? "ano" : "anos"} — {a.dias === 0 ? "hoje" : `em ${a.dias}d`}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
