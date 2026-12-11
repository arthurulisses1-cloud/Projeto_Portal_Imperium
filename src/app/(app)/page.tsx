import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import MuralForm from "./mural-form";
import { excluirPostMural } from "./mural-actions";
import Card from "@/components/ui/Card";
import Laurel from "@/components/ui/Laurel";
import BarraMeta from "@/components/ui/BarraMeta";
import BarraMetaToggle from "@/components/ui/BarraMetaToggle";
import EnquetePoll, { type EnqueteData } from "@/components/ui/EnquetePoll";
import CentralNotificacoes from "@/components/CentralNotificacoes";
import LeadsCobrancaMural from "@/components/LeadsCobrancaMural";
import TarefasMuralWidget from "@/components/TarefasMuralWidget";
import CampanhasFeed from "@/components/CampanhasFeed";
import { IconHorn, IconBallot, IconMedal, IconScroll } from "@/components/ui/icons";
import { buscarMetaIndividual, buscarMetaExercito, buscarProducaoPagaExercito, buscarMetaTribo, buscarProducaoPagaTribo, buscarMetaFirma, buscarProducaoPagaFirma } from "@/lib/metas";
import { buscarCampanhasAtivas } from "@/lib/campanhas";
import { getViewerContext } from "@/lib/preview";
import { buscarComentarios, buscarReacoes } from "@/lib/social";
import ComentariosReacoes from "@/components/ui/ComentariosReacoes";
import { hojeBR } from "@/lib/data-br";
import { podeVerArea } from "@/lib/permissoes-analista";
import { ACADEMY_RH } from "@/lib/acessos-especiais";
import { buscarAulasCobranca } from "@/lib/academy";
import CobrancaFechamento from "@/components/academy/CobrancaFechamento";
import PainelNegocios from "@/components/ui/PainelNegocios";
import { buscarPainelNegocios } from "@/lib/negocio-painel";
import { NEGOCIO_COR, nomeEquipe } from "@/lib/negocios";
import MetaExecutivo from "@/components/negocio/MetaExecutivo";
import { buscarPaceNegocios, calcularPace } from "@/lib/pace-negocio";
import { buscarPainelSdr, ehGestorDeSdrs, vinculoPreVendas } from "@/lib/sdr-negocio";
import { MuralSdr } from "@/components/negocio/PainelSdr";
import { MuralCloser } from "@/components/negocio/PainelCloser";
import { buscarPainelCloser, ehPainelCloser, setupDoNegocio, vinculoCloser } from "@/lib/closer-negocio";
import { buscarPainelHead } from "@/lib/head-negocio";
import { buscarPainelEnergia, vinculoEnergia } from "@/lib/energy-time";
import { MuralEnergia, MuralEnergiaHead } from "@/components/negocio/PainelEnergia";
import { MuralHead } from "@/components/negocio/PainelHead";
import { MuralFinance, MuralFinanceHead } from "@/components/negocio/PainelFinance";
import { SLUG_FINANCE, buscarPainelFinance } from "@/lib/finance-time";
import DestaqueSetup from "@/components/negocio/DestaqueSetup";
import { createAdminClient } from "@/lib/supabase/admin";
import { VISAO_EXECUTIVA } from "@/lib/visao-executiva";
import { MATRI_ANTIGO_ATIVO } from "@/lib/rotas-legadas";
import CompromissosDosTimes from "@/components/negocio/CompromissosDosTimes";
import { buscarCompromissosDosTimesPace } from "@/lib/compromisso-pace";

const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

export default async function MuralPage(
  props: {
    searchParams: Promise<{ ano?: string; mes?: string; lancado?: string; negocio?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();

  // Preview-aware: se o Diretor tá pré-visualizando como outra pessoa, o Mural
  // (igual Forecast/Comissão/Minha Produção) mostra os dados DELA, não os
  // dele — antes essa página ignorava a pré-visualização inteira.
  const viewer = await getViewerContext(supabase);
  if (!viewer) return null;
  const meId = viewer.effectiveId;
  const meRole = viewer.effectiveRole;
  // Visão executiva: vê o Mural dos 4 negócios como o Diretor, sem financeiro nem comissões.
  const visaoExecutiva = VISAO_EXECUTIVA.has(meId);
  // Meta/painel financeiro do Mural são conteúdo de $$ — só entra pro
  // Analista se a área "financeiro" estiver liberada (os outros widgets do
  // Mural, tipo Central de Notificações, são do "mural" mesmo, sempre on).
  const analistaFinanceiroLiberado = meRole === "analista" && (await podeVerArea(supabase, meId, meRole, "financeiro"));
  // RH da Imperium Academy (Alana/Letícia) — pedido do Diretor, 2026-09-22:
  // "gostei da visão de Cobrança de fechamento, coloque no Mural delas...
  // pode tirar a Central de Notificações, esses números não são tão
  // importantes pra elas". Recorte por pessoa (não por papel/área), então
  // não interfere em nenhum outro Analista.
  const isAcademyRh = ACADEMY_RH.some((p) => p.id === meId);
  // Todo Analista vê o Mural como o Diretor (pedido do Diretor, 2026-12-03): quadrantes dos negócios, Mural do Head de cada
  // negócio e compromisso do dia dos times. Fica de fora o RH da Academy, que tem o Mural próprio acima. A meta da firma também. A área
  // "financeiro" do Analista libera só a visão das comissões.
  const muralComoDiretor = visaoExecutiva || (meRole === "analista" && !isAcademyRh);
  const aulasCobrancaRh = isAcademyRh ? await buscarAulasCobranca(supabase) : null;

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "full_name, avatar_emoji, avatar_url, role, rank, stars_total, tribo:tribos!profiles_tribo_id_fkey(id, nome, exercito:exercitos(id, nome))"
    )
    .eq("id", meId)
    .single();

  const { data: muralPosts } = await supabase
    .from("mural_posts")
    .select("id, tipo, titulo, corpo, midia_url, created_at, autor_id, autor:profiles!mural_posts_autor_id_fkey(full_name)")
    .order("created_at", { ascending: false })
    .limit(8);

  // Marca que essa pessoa abriu o Mural agora — some a bolinha vermelha da
  // lateral (ver temNovidadeMural em src/lib/pendencias.ts). Melhor-esforço:
  // se falhar, só a bolinha continua acesa, nada quebra na página.
  await supabase.from("profiles").update({ mural_visto_em: new Date().toISOString() }).eq("id", meId);

  const hoje = hojeBR();

  // "Resultados do mês" pode ser um mês passado (pedido do Diretor,
  // 2026-09-01: ver Agosto de novo mesmo já em Setembro) — mesmo padrão de
  // seletor ?ano=&mes= de /comissao, /dre etc. Compromisso de hoje (Central
  // de Notificações, abaixo) fica de fora de propósito (é sempre HOJE, não
  // faz sentido olhar um compromisso de um mês passado).
  const [anoHoje, mesHoje] = hoje.split("-").map(Number);
  const ano = Number(searchParams.ano) || anoHoje;
  const mes = Number(searchParams.mes) || mesHoje;
  const mesEhAtual = ano === anoHoje && mes === mesHoje;
  const inicioMes = `${ano}-${String(mes).padStart(2, "0")}-01`;
  const fimMesExclusivo = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
  const mesAnterior = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const mesSeguinte = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };

  const { data: vendasMes } = await supabase
    .from("vendas")
    .select("valor")
    .eq("profile_id", meId)
    .gte("data", inicioMes)
    .lt("data", fimMesExclusivo);
  const pagosMes = (vendasMes ?? []).reduce((s, v) => s + Number(v.valor), 0);

  const { data: quotes } = await supabase
    .from("sage_quotes")
    .select("texto, fonte")
    .eq("ativo", true);

  const anoAtualStr = Number(hojeBR().slice(0, 4));
  const dayOfYear = Math.floor(
    (Date.now() - new Date(Date.UTC(anoAtualStr, 0, 0)).getTime()) / 86400000
  );
  const quote =
    quotes && quotes.length > 0 ? quotes[dayOfYear % quotes.length] : null;

  const { metaCreditoIndividual: metaIndividual } = await buscarMetaIndividual(supabase, meId, { ano, mes });

  const campanhasAtivas = await buscarCampanhasAtivas(supabase);

  // Central de Notificações: Diretor vê a firma inteira (sem escopo), Líder só
  // o próprio Exército, Closer só a própria Tribo, SDR só a própria produção
  // (individual — "seu time" viraria "só você" pra quem não lidera ninguém).
  // Líder não tem tribo_id (lidera o Exército inteiro, não uma Tribo) —
  // resolve via exercitos.legado_id.
  const triboAtual = profile?.tribo as unknown as { id: string; nome: string; exercito: { id: string; nome: string } | null } | null;
  let escopoCentral:
    | { tipo: "exercito"; exercitoId: string }
    | { tipo: "tribo"; triboId: string }
    | { tipo: "individual"; profileId: string }
    | null = null;
  if (MATRI_ANTIGO_ATIVO && meRole === "lider") {
    const { data: exercitoLiderado } = await supabase.from("exercitos").select("id").eq("legado_id", meId).maybeSingle();
    if (exercitoLiderado) escopoCentral = { tipo: "exercito", exercitoId: exercitoLiderado.id };
  } else if (MATRI_ANTIGO_ATIVO && meRole === "closer" && triboAtual?.id) {
    escopoCentral = { tipo: "tribo", triboId: triboAtual.id };
  } else if (meRole === "sdr") {
    escopoCentral = { tipo: "individual", profileId: meId };
  }

  // Fora o Diretor (e analista/investidor), a Central mostra só as pessoas dos negócios de quem está vendo:
  // closer, SDR e head de uma BU não enxergam quem é de outra empresa.
  let apenasIdsCentral: string[] | undefined;
  if (meRole === "closer" || meRole === "sdr" || meRole === "lider") {
    // Só negócios ativos: quem foi de uma tribo da Matri (arquivada) não vê mais aquele time na Central.
    const { data: meusNegocios } = await supabase.from("profile_negocios").select("negocio_id, negocios!inner(status)").eq("profile_id", meId).eq("negocios.status", "ativo");
    const idsNegocios = Array.from(new Set((meusNegocios ?? []).map((n) => n.negocio_id as string)));
    const { data: timeNegocios } = idsNegocios.length ? await supabase.from("profile_negocios").select("profile_id").in("negocio_id", idsNegocios) : { data: [] };
    apenasIdsCentral = Array.from(new Set([meId, ...(timeNegocios ?? []).map((t) => t.profile_id as string)]));
  }

  // Pra filtro "Apenas as que estou envolvido" em CampanhasFeed (pedido do
  // Diretor, 2026-08-27) — Tribo/Exército de quem tá vendo, quando aplicável.
  const meTriboId = triboAtual?.id ?? null;
  const meExercitoId = escopoCentral?.tipo === "exercito" ? escopoCentral.exercitoId : triboAtual?.exercito?.id ?? null;

  // Líder ganha a mesma barra "quanto fez × quanto devia × quanto falta" que
  // SDR/Closer já tinham no Mural, só que no nível do Exército inteiro.
  let metaExercito = 0;
  let pagoExercitoMes = 0;
  if (meRole === "lider" && escopoCentral?.tipo === "exercito") {
    [metaExercito, pagoExercitoMes] = await Promise.all([
      buscarMetaExercito(supabase, escopoCentral.exercitoId, { ano, mes }),
      buscarProducaoPagaExercito(supabase, escopoCentral.exercitoId, inicioMes, fimMesExclusivo),
    ]);
  }

  // Closer também vê a meta do TIME (Tribo), não só a fatia pessoal — a meta
  // da Tribo é a soma da meta dos SDRs + a meta de produção individual do
  // Closer; bater a produção pessoal não quer dizer que a Tribo bateu.
  let metaTribo = 0;
  let pagoTriboMes = 0;
  if (meRole === "closer" && escopoCentral?.tipo === "tribo") {
    [metaTribo, pagoTriboMes] = await Promise.all([
      buscarMetaTribo(supabase, escopoCentral.triboId, { ano, mes }).then((r) => r.metaCreditoTribo),
      buscarProducaoPagaTribo(supabase, escopoCentral.triboId, inicioMes, fimMesExclusivo),
    ]);
  }

  // Diretor ganha a mesma barra "quanto fez × quanto devia × quanto falta"
  // que SDR/Closer/Líder já tinham no Mural, só que no nível da firma inteira.
  let metaFirma = 0;
  let pagoFirmaMes = 0;
  if (meRole === "diretor" || meRole === "investidor" || analistaFinanceiroLiberado || muralComoDiretor) {
    [metaFirma, pagoFirmaMes] = await Promise.all([
      buscarMetaFirma(supabase, { ano, mes }),
      buscarProducaoPagaFirma(supabase, inicioMes, fimMesExclusivo),
    ]);
  }

  // Enquetes: pré-computa opções + votos dos posts do tipo 'enquete' já carregados
  const enquetePostIds = (muralPosts ?? []).filter((p) => p.tipo === "enquete").map((p) => p.id);
  const enquetesPorPost = new Map<string, EnqueteData>();
  if (enquetePostIds.length > 0) {
    const { data: enquetesRows } = await supabase
      .from("enquetes")
      .select("id, mural_post_id")
      .in("mural_post_id", enquetePostIds);
    const enqueteIds = (enquetesRows ?? []).map((e) => e.id);
    const [{ data: opcoesRows }, { data: votosRows }] = await Promise.all([
      supabase.from("enquete_opcoes").select("id, enquete_id, texto, ordem").in("enquete_id", enqueteIds).order("ordem"),
      supabase.from("enquete_votos").select("enquete_id, opcao_id, profile_id").in("enquete_id", enqueteIds),
    ]);
    for (const e of enquetesRows ?? []) {
      const opcoes = (opcoesRows ?? [])
        .filter((o) => o.enquete_id === e.id)
        .map((o) => ({
          id: o.id,
          texto: o.texto,
          votos: (votosRows ?? []).filter((v) => v.opcao_id === o.id).length,
        }));
      const totalVotos = opcoes.reduce((s, o) => s + o.votos, 0);
      const meuVoto =
        (votosRows ?? []).find((v) => v.enquete_id === e.id && v.profile_id === meId)?.opcao_id ?? null;
      enquetesPorPost.set(e.mural_post_id, { enqueteId: e.id, opcoes, totalVotos, meuVoto });
    }
  }

  // Comentários/reações — compartilhado entre posts do Mural e Campanhas
  // (ver src/lib/social.ts). Lista de pessoas pra marcar @menção não
  // inclui a própria pessoa (não faz sentido marcar a si mesmo).
  const muralPostIds = (muralPosts ?? []).map((p) => p.id);
  const campanhaIds = campanhasAtivas.map((c) => c.id);
  const [comentariosPorMural, reacoesPorMural, comentariosPorCampanha, reacoesPorCampanha, { data: todasPessoas }] =
    await Promise.all([
      buscarComentarios(supabase, "mural_post", muralPostIds),
      buscarReacoes(supabase, "mural_post", muralPostIds, meId),
      buscarComentarios(supabase, "campanha", campanhaIds),
      buscarReacoes(supabase, "campanha", campanhaIds, meId),
      supabase.from("profiles").select("id, full_name").neq("id", meId).order("full_name"),
    ]);
  const pessoasParaMarcar = (todasPessoas ?? []).map((p) => ({ id: p.id, nome: p.full_name }));

  // Multinegócio: painel de 4 quadrantes (recebido x meta) logo no topo, só pra
  // quem enxerga $ da firma. Se a migration ainda não rodou, vem vazio e some.
  const verPainelNegocios = meRole === "diretor" || meRole === "investidor" || analistaFinanceiroLiberado || muralComoDiretor;
  const painelNegocios = verPainelNegocios ? await buscarPainelNegocios(supabase, ano, mes) : [];

  // Diretor: o compromisso do dia de cada time, consolidado (4 quadros).
  let compromissosTimes: Awaited<ReturnType<typeof buscarCompromissosDosTimesPace>> = [];
  if (meRole === "diretor" || muralComoDiretor) {
    try {
      compromissosTimes = await buscarCompromissosDosTimesPace(createAdminClient(), hoje);
    } catch (e) {
      console.error("Mural: compromissos dos times falhou", e);
    }
  }

  // Ritmo: só no mês corrente, % do mês já transcorrido.
  const ritmoPct =
    ano === anoHoje && mes === mesHoje ? Math.round((Number(hoje.slice(8, 10)) / new Date(ano, mes, 0).getDate()) * 100) : null;
  // Executivo de um negócio: a primeira coisa do Mural é a meta individual, onde deveria estar (pace) e onde está.
  let metaExecutivo: React.ReactNode = null;
  // Diretor: escolhe um negócio e vê o Mural do Head dele (reuniões do dia, pace, time), logo abaixo dos quadrantes dos negócios.
  const negociosDoHead = meRole === "diretor" || meRole === "investidor" || muralComoDiretor ? painelNegocios.filter((l) => l.status === "ativo") : [];
  const negocioDoHead = negociosDoHead.find((l) => l.slug === searchParams.negocio) ?? null;
  let visaoDoHead: React.ReactNode = null;
  if (negocioDoHead) {
    const n = negocioDoHead;
    const cor = NEGOCIO_COR[n.slug] ?? "201 162 74";
    const rotulo = MESES[mes - 1] + " de " + ano;
    try {
      if (n.slug === "vorp-energy") {
        visaoDoHead = <MuralEnergiaHead painel={await buscarPainelEnergia(createAdminClient(), { ano, mes, hoje })} equipe={nomeEquipe(n)} cor={cor} mesLabel={rotulo} mesAtual={mesEhAtual} />;
      } else if (n.slug === SLUG_FINANCE) {
        const [pn] = await buscarPaceNegocios(supabase, ano, mes, hoje, [n.slug]);
        if (pn) {
          const painelF = await buscarPainelFinance(createAdminClient(), pn, { ano, mes, hoje });
          visaoDoHead = <MuralFinanceHead painel={painelF} equipe={nomeEquipe(n)} cor={cor} mesLabel={rotulo} mesAtual={mesEhAtual} vendasParaAprovar={painelF.funil.find((e) => e.chave === "venda")?.leads.length ?? 0} />;
        }
      } else if (ehPainelCloser(n.slug)) {
        visaoDoHead = <MuralHead painel={await buscarPainelHead(createAdminClient(), { id: n.id, slug: n.slug }, { ano, mes, hoje })} equipe={nomeEquipe(n)} cor={cor} mesLabel={rotulo} mesAtual={mesEhAtual} />;
      }
    } catch (e) {
      console.error("Mural: visão do Head falhou", n.slug, e);
    }
  }
  // SDR (pré-vendas) de um negócio com CRM (Acrópole): pace de reuniões agendadas e realizadas, no-show e vendas.
  const preVendas = meRole !== "diretor" && meRole !== "investidor" ? await vinculoPreVendas(supabase, meId) : null;
  if (preVendas) {
    try {
      const painel = await buscarPainelSdr(createAdminClient(), preVendas, { id: meId, nome: profile?.full_name ?? "" }, { ano, mes, hoje });
      metaExecutivo = (
        <MuralSdr
          painel={painel}
          equipe={nomeEquipe(preVendas)}
          cor={NEGOCIO_COR[preVendas.slug] ?? "201 162 74"}
          mesLabel={MESES[mes - 1] + " de " + ano}
          mesAtual={mesEhAtual}
        />
      );
    } catch (e) {
      console.error("Mural: painel do SDR falhou", e);
    }
    // Gestor de SDRs (Jorge): o Mural dele + o painel de gestão do time, como o do Head.
    if (metaExecutivo && ehGestorDeSdrs(meId) && ehPainelCloser(preVendas.slug)) {
      try {
        const painelHead = await buscarPainelHead(createAdminClient(), preVendas, { ano, mes, hoje });
        metaExecutivo = (
          <>
            {metaExecutivo}
            <MuralHead painel={painelHead} equipe={nomeEquipe(preVendas)} cor={NEGOCIO_COR[preVendas.slug] ?? "201 162 74"} mesLabel={MESES[mes - 1] + " de " + ano} mesAtual={mesEhAtual} />
          </>
        );
      } catch (e) {
        console.error("Mural: painel de gestão do time falhou", e);
      }
    }
  }
  // Closer da Acrópole (Vorp): pace de recebido/MRR e as reuniões (previstas, do dia e realizadas).
  const closerVorp = !metaExecutivo && meRole !== "diretor" && meRole !== "investidor" ? await vinculoCloser(supabase, meId) : null;
  if (closerVorp) {
    try {
      const painel = await buscarPainelCloser(createAdminClient(), closerVorp, { id: meId, nome: profile?.full_name ?? "" }, { ano, mes, hoje });
      metaExecutivo = (
        <MuralCloser
          painel={painel}
          equipe={nomeEquipe(closerVorp)}
          cor={NEGOCIO_COR[closerVorp.slug] ?? "201 162 74"}
          mesLabel={MESES[mes - 1] + " de " + ano}
          mesAtual={mesEhAtual}
        />
      );
    } catch (e) {
      console.error("Mural: painel do closer falhou", e);
    }
  }
  // Maximus Energy: todo executivo faz o processo completo. Mural de cara com o funil das contas e os paces de kWh e faturamento;
  // o Head vê o do time e o de cada vendedor.
  if (!metaExecutivo && meRole !== "diretor" && meRole !== "investidor") {
    const vEnergia = await vinculoEnergia(supabase, meId);
    if (vEnergia) {
      try {
        const painelE = await buscarPainelEnergia(createAdminClient(), { ano, mes, hoje });
        const corE = NEGOCIO_COR[vEnergia.slug] ?? "201 162 74";
        const rotuloMes = MESES[mes - 1] + " de " + ano;
        if (vEnergia.cargo === "head") {
          metaExecutivo = <MuralEnergiaHead painel={painelE} equipe={nomeEquipe(vEnergia)} cor={corE} mesLabel={rotuloMes} mesAtual={mesEhAtual} />;
        } else {
          const eu = painelE.pessoas.find((p) => p.id === meId);
          if (eu) metaExecutivo = <MuralEnergia pessoa={eu} equipe={nomeEquipe(vEnergia)} cor={corE} mesLabel={rotuloMes} mesAtual={mesEhAtual} />;
        }
      } catch (e) {
        console.error("Mural: painel do Energy falhou", e);
      }
    }
  }
  if (!metaExecutivo && meRole !== "diretor" && meRole !== "investidor") {
    const { data: vinculos } = await supabase
      .from("profile_negocios")
      .select("principal, cargo, negocios(slug, status)")
      .eq("profile_id", meId);
    type VP = { principal: boolean; cargo: string; negocios: { slug: string; status: string } | { slug: string; status: string }[] | null };
    const ativos = ((vinculos ?? []) as unknown as VP[])
      .map((v) => ({ principal: v.principal, cargo: v.cargo, n: Array.isArray(v.negocios) ? v.negocios[0] : v.negocios }))
      .filter((v) => v.n && v.n.status === "ativo")
      // Head primeiro: quem chefia um negócio abre o Mural com o pace do time.
      .sort((a, b) => Number(b.cargo === "head") - Number(a.cargo === "head") || Number(b.principal) - Number(a.principal));
    for (const v of ativos) {
      const [pn] = await buscarPaceNegocios(supabase, ano, mes, hoje, [v.n!.slug]);
      const eu = pn?.pessoas.find((p) => p.id === meId);
      const time = v.cargo === "head";
      if (!pn || (!time && (!eu || eu.meta === null))) continue;
      // Vorp Finance: paces de R$, entrevistas e subidos e o funil em R$ por etapa (executivo: o dele; Head: o do time).
      if (pn.negocio.slug === SLUG_FINANCE) {
        try {
          const painelF = await buscarPainelFinance(createAdminClient(), pn, { ano, mes, hoje });
          const corF = NEGOCIO_COR[SLUG_FINANCE] ?? "201 162 74";
          const rotuloF = MESES[mes - 1] + " de " + ano;
          metaExecutivo = time ? (
            <MuralFinanceHead
              painel={painelF}
              equipe={nomeEquipe(pn.negocio)}
              cor={corF}
              mesLabel={rotuloF}
              mesAtual={mesEhAtual}
              vendasParaAprovar={painelF.funil.find((e) => e.chave === "venda")?.leads.length ?? 0}
            />
          ) : (
            <MuralFinance painel={painelF} pessoaId={meId} equipe={nomeEquipe(pn.negocio)} cor={corF} mesLabel={rotuloF} mesAtual={mesEhAtual} />
          );
          break;
        } catch (e) {
          console.error("Mural: painel do Finance falhou", e);
        }
      }
      // Head de um negócio com CRM (Match Sales): painel de gestão do time (pace, reuniões e quem precisa de atenção).
      if (time && ehPainelCloser(pn.negocio.slug)) {
        try {
          // O Head vê o Mural no mesmo formato do executivo, com os números do time, e a tabela de quem precisa de atenção.
          const painelHead = await buscarPainelHead(createAdminClient(), pn.negocio, { ano, mes, hoje });
          metaExecutivo = (
            <MuralHead
              painel={painelHead}
              equipe={nomeEquipe(pn.negocio)}
              cor={NEGOCIO_COR[pn.negocio.slug] ?? "201 162 74"}
              mesLabel={MESES[mes - 1] + " de " + ano}
              mesAtual={mesEhAtual}
            />
          );
          break;
        } catch (e) {
          console.error("Mural: painel do head falhou", e);
        }
      }
      const setupTime = time ? await setupDoNegocio(createAdminClient(), pn.negocio, { ano, mes, hoje }) : null;
      metaExecutivo = (
        <>
        <MetaExecutivo
          time={time}
          pace={time ? pn.pace : calcularPace({ meta: eu!.meta!, recebido: eu!.recebido, hoje, ano, mes })}
          equipe={nomeEquipe(pn.negocio)}
          cor={NEGOCIO_COR[pn.negocio.slug] ?? "201 162 74"}
          mesLabel={MESES[mes - 1] + " de " + ano}
          mesAtual={mesEhAtual}
        />
        {setupTime && <DestaqueSetup setup={setupTime} recebidoMeta={pn.pace.meta} time cor={NEGOCIO_COR[pn.negocio.slug] ?? "201 162 74"} />}
        </>
      );
      break;
    }
  }

  // Meus Leads (cobranças de atualização) agora é só do time do Vorp Finance.
  const { data: finMembro } = await supabase
    .from("profile_negocios")
    .select("negocio_id, negocios!inner(slug)")
    .eq("profile_id", meId)
    .eq("negocios.slug", "vorp-finance")
    .limit(1);
  const ehFinance = (finMembro ?? []).length > 0;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {profile?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar_url}
              alt={profile.full_name}
              className="h-20 w-20 shrink-0 rounded-full border-2 border-gold/50 object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-gold/50 bg-imperium-bg font-display text-2xl text-gold">
              {(profile?.full_name ?? "?")
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((p: string) => p[0])
                .join("")
                .toUpperCase()}
            </div>
          )}
          <p className="font-display text-2xl text-gold-bright">
            Salve, {profile?.full_name?.split(" ")[0] ?? "executivo"}.
          </p>
        </div>

        {/* Resultados do mês (metas, painel financeiro, Guerra Civil/Guerra
            de Tribos/Ranking) podem ser vistos de um mês passado — só
            "Compromisso de hoje" acima fica de fora de propósito (é sempre
            HOJE, não faz sentido olhar um compromisso de um mês passado).
            Guerra Civil etc. já respeitavam esse seletor até 2026-08-31,
            quando ficaram travados no mês corrente por engano — corrigido
            2026-09-01 (Diretor: "quando volto pro mural de agosto os dados
            dessas competições aparecem zerados"). */}
        <div className="flex items-center gap-2">
          <a
            href={`/?ano=${mesAnterior.ano}&mes=${mesAnterior.mes}`}
            className="btn-outline px-2.5 py-1.5 text-xs"
            title="Ver resultados de um mês anterior"
          >
            ← {MESES[mesAnterior.mes - 1].slice(0, 3)}
          </a>
          <span className="font-display text-sm text-stone-200">
            {MESES[mes - 1]}/{ano}
          </span>
          {!mesEhAtual && (
            <Link href="/" className="btn-outline px-2.5 py-1.5 text-xs">
              Mês atual
            </Link>
          )}
          <a
            href={`/?ano=${mesSeguinte.ano}&mes=${mesSeguinte.mes}`}
            className="btn-outline px-2.5 py-1.5 text-xs"
            title="Ver resultados do mês seguinte"
          >
            {MESES[mesSeguinte.mes - 1].slice(0, 3)} →
          </a>
        </div>
      </div>

      {painelNegocios.length > 0 && (
        <PainelNegocios linhas={painelNegocios} mesLabel={MESES[mes - 1] + " de " + ano} ritmoPct={ritmoPct} />
      )}
      {negociosDoHead.length > 0 && (
        <section className="flex flex-wrap items-center gap-2 text-sm" aria-label="Visão do Head por negócio">
          <span className="text-xs uppercase tracking-wider text-stone-500">Visão do Head</span>
          {negociosDoHead.map((n) => {
            const ativo = negocioDoHead?.slug === n.slug;
            const base = `/?ano=${ano}&mes=${mes}`;
            return (
              <Link
                key={n.slug}
                href={ativo ? base : `${base}&negocio=${n.slug}`}
                className={`rounded border px-3 py-1 ${ativo ? "border-gold text-stone-100" : "border-imperium-line text-stone-400 hover:text-stone-100"}`}
              >
                {nomeEquipe(n)}
              </Link>
            );
          })}
        </section>
      )}
      {visaoDoHead}
      {metaExecutivo}
      {/* O Diretor não vê o resumo de tarefas em aberto no Mural (pedido em 2026-11-19); as tarefas seguem na aba Tarefas. */}
      {(meRole === "lider" || meRole === "closer" || meRole === "sdr" || (meRole === "analista" && !muralComoDiretor)) && (
        <TarefasMuralWidget userId={meId} />
      )}

      {ehFinance && <LeadsCobrancaMural userId={meId} role={meRole} />}

      {isAcademyRh && aulasCobrancaRh && <CobrancaFechamento aulas={aulasCobrancaRh} />}

      {!isAcademyRh &&
        (meRole === "diretor" || meRole === "lider" || meRole === "closer" || meRole === "sdr" || meRole === "analista") && (
          <CentralNotificacoes
            escopo={escopoCentral}
            viewerId={meId}
            apenasIds={apenasIdsCentral}
            topo={compromissosTimes.length > 0 ? <CompromissosDosTimes times={compromissosTimes} dia={hoje} /> : undefined}
          />
        )}

      {MATRI_ANTIGO_ATIVO && !metaExecutivo && meRole === "sdr" && metaIndividual > 0 && (
        <Card title={mesEhAtual ? "Meta do mês" : `Meta de ${MESES[mes - 1]}/${ano}`}>
          <BarraMeta realizado={pagosMes} meta={metaIndividual} mesFechado={!mesEhAtual} />
        </Card>
      )}

      {MATRI_ANTIGO_ATIVO && !metaExecutivo && meRole === "closer" && (metaTribo > 0 || metaIndividual > 0) && (
        <Card title={mesEhAtual ? "Meta do mês" : `Meta de ${MESES[mes - 1]}/${ano}`}>
          <BarraMetaToggle
            individual={{ realizado: pagosMes, meta: metaIndividual }}
            tribo={{ realizado: pagoTriboMes, meta: metaTribo }}
            triboNome={triboAtual?.nome ?? "sua Tribo"}
            mesFechado={!mesEhAtual}
          />
        </Card>
      )}

      {MATRI_ANTIGO_ATIVO && !metaExecutivo && meRole === "lider" && metaExercito > 0 && (
        <Card
          title={`Meta ${mesEhAtual ? "do mês" : `de ${MESES[mes - 1]}/${ano}`} · ${escopoCentral?.tipo === "exercito" ? "Exército" : "time"}`}
        >
          <BarraMeta realizado={pagoExercitoMes} meta={metaExercito} mesFechado={!mesEhAtual} />
        </Card>
      )}

      {MATRI_ANTIGO_ATIVO && (meRole === "diretor" || meRole === "investidor" || analistaFinanceiroLiberado || muralComoDiretor) && metaFirma > 0 && (
        <Card title={`Meta ${mesEhAtual ? "do mês" : `de ${MESES[mes - 1]}/${ano}`} · Firma`}>
          <BarraMeta realizado={pagoFirmaMes} meta={metaFirma} mesFechado={!mesEhAtual} />
        </Card>
      )}

      {quote && (
        <div className="flex items-center gap-3 border-y border-imperium-line py-2.5 text-center">
          <Laurel className="hidden h-3 w-8 shrink-0 -scale-x-100 text-gold/30 sm:block" />
          <p className="min-w-0 flex-1 font-serif text-sm italic text-stone-300">
            &quot;{quote.texto}&quot; <span className="not-italic text-stone-600">— {quote.fonte}</span>
          </p>
          <Laurel className="hidden h-3 w-8 shrink-0 text-gold/30 sm:block" />
        </div>
      )}

      {MATRI_ANTIGO_ATIVO && campanhasAtivas.length > 0 && (
        <CampanhasFeed
          campanhas={campanhasAtivas}
          podeGerenciar={meRole === "lider" || meRole === "diretor"}
          meId={meId}
          meTriboId={meTriboId}
          meExercitoId={meExercitoId}
          isDiretor={meRole === "diretor"}
          comentariosPorCampanha={comentariosPorCampanha}
          reacoesPorCampanha={reacoesPorCampanha}
          pessoas={pessoasParaMarcar}
        />
      )}

      {(meRole === "closer" || meRole === "lider" || meRole === "diretor") && (
        <details className="card-imp group">
          <summary className="kicker flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-1.5">
              <IconScroll className="h-4 w-4" /> Publicar no Mural
            </span>
            <span className="text-[10px] normal-case text-stone-500 transition group-open:rotate-180">▾</span>
          </summary>
          <div className="mt-4">
            <MuralForm podeAviso={meRole === "lider" || meRole === "diretor"} podeEnquete={meRole === "diretor"} />
            {MATRI_ANTIGO_ATIVO && (meRole === "lider" || meRole === "diretor") && (
              <a
                href="/campanhas"
                className="mt-3 block rounded border border-imperium-line px-3 py-2 text-center text-xs text-gold transition hover:border-gold hover:bg-gold/10"
              >
                + Gerenciar campanhas
              </a>
            )}
          </div>
        </details>
      )}

      <Card title="Avisos e Reconhecimentos">
        {muralPosts && muralPosts.length > 0 ? (
          <ul className="space-y-4">
            {muralPosts.map((post) => {
              const autor = post.autor as unknown as { full_name: string } | null;
              return (
                <li
                  key={post.id}
                  id={`post-${post.id}`}
                  className="flex gap-4 rounded border border-imperium-line bg-imperium-bg/40 p-4 scroll-mt-20"
                >
                  <span className="mt-0.5 shrink-0 text-gold">
                    {post.tipo === "aviso" ? (
                      <IconHorn className="h-6 w-6" />
                    ) : post.tipo === "enquete" ? (
                      <IconBallot className="h-6 w-6" />
                    ) : (
                      <IconMedal className="h-6 w-6" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-base text-gold-bright">{post.titulo}</p>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-[10px] uppercase tracking-wide text-stone-600">
                          {post.tipo === "aviso" ? "Aviso" : post.tipo === "enquete" ? "Enquete" : "Reconhecimento"}
                        </span>
                        {(post.autor_id === meId || meRole === "diretor") && (
                          <form action={excluirPostMural}>
                            <input type="hidden" name="id" value={post.id} />
                            <button type="submit" className="text-[10px] text-stone-600 hover:text-wine-bright">
                              Excluir
                            </button>
                          </form>
                        )}
                      </span>
                    </div>
                    {post.corpo && <p className="mt-1 text-sm text-stone-300">{post.corpo}</p>}
                    {post.midia_url &&
                      (/\.(mp4|webm|mov|m4v)$/i.test(post.midia_url) ? (
                        <video
                          src={post.midia_url}
                          controls
                          className="mt-3 max-h-64 rounded border border-imperium-line"
                        />
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={post.midia_url}
                          alt=""
                          className="mt-3 max-h-64 rounded border border-imperium-line object-cover"
                        />
                      ))}
                    {post.tipo === "enquete" && enquetesPorPost.get(post.id) && (
                      <EnquetePoll dados={enquetesPorPost.get(post.id)!} />
                    )}
                    <p className="mt-2 text-xs text-stone-600">
                      {autor?.full_name ?? "Gestão"} ·{" "}
                      {new Date(post.created_at).toLocaleDateString("pt-BR")}
                    </p>
                    <ComentariosReacoes
                      alvoTipo="mural_post"
                      alvoId={post.id}
                      meId={meId}
                      isDiretor={meRole === "diretor"}
                      comentarios={comentariosPorMural.get(post.id) ?? []}
                      reacoes={reacoesPorMural.get(post.id) ?? { porEmoji: [], minhaReacao: null }}
                      pessoas={pessoasParaMarcar}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-stone-500">Nenhum aviso publicado ainda.</p>
        )}
      </Card>
    </main>
  );
}

