import { createClient } from "@/lib/supabase/server";
import { FUNNEL_STAGES, FUNNEL_LABELS, periodoParaDatas, type FunilEtapa } from "@/lib/funil";
import { buscarMetaIndividual, calcularFunilMeta } from "@/lib/metas";
import { buscarFunilColetivo } from "@/lib/time";
import { calcularGargalo } from "@/lib/gargalo";
import { gerarParecer } from "@/lib/oraculo";
import SimuladorMeta from "./simulador";
import Card from "@/components/ui/Card";
import BarraProgresso from "@/components/ui/BarraProgresso";
import { getViewerContext } from "@/lib/preview";
import { IconAlert, IconCheck, IconBook } from "@/components/ui/icons";
import { hojeBR } from "@/lib/data-br";
import ProducaoFinance from "@/components/negocio/ProducaoFinance";
import { buscarPainelSdr, vinculoPreVendas } from "@/lib/sdr-negocio";
import { AvisoSdr, FunilSdr, QuadradosSdr, VendasSdr } from "@/components/negocio/PainelSdr";
import { NEGOCIO_COR, nomeEquipe } from "@/lib/negocios";
import { createAdminClient } from "@/lib/supabase/admin";

const MESES_SDR = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];

type Periodo = "hoje" | "semana" | "mes" | "personalizado";
type Visao = "total" | "individual" | "tribo";

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

export default async function ProducaoPage(
  props: {
    searchParams: Promise<{ periodo?: string; visao?: string; de?: string; ate?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  // "Personalizado" só vale de verdade com as duas datas preenchidas —
  // sem isso cai pro mês, igual ao default de sempre.
  const personalizadoValido =
    searchParams.periodo === "personalizado" && !!searchParams.de && !!searchParams.ate;
  const periodo: Periodo = personalizadoValido
    ? "personalizado"
    : searchParams.periodo === "hoje" || searchParams.periodo === "semana"
      ? searchParams.periodo
      : "mes";

  const supabase = await createClient();
  const viewer = await getViewerContext(supabase);
  if (!viewer) return null;
  const meId = viewer.effectiveId;

  // Vorp Finance: a produção é o funil de Meus Leads (Entrevistas, Subidos, Em pendência, Ganhos) + meta de pagos.
  const { data: vincFinance } = await supabase
    .from("profile_negocios")
    .select("negocio_id, negocios!inner(slug)")
    .eq("profile_id", meId)
    .eq("negocios.slug", "vorp-finance")
    .limit(1);
  if ((vincFinance ?? []).length > 0) return <ProducaoFinance supabase={supabase} meId={meId} hoje={hojeBR()} />;

  // SDR (pré-vendas) de negócio com CRM (Acrópole): funil do mês com meta de volume e conversão etapa por etapa.
  const preVendas = await vinculoPreVendas(supabase, meId);
  if (preVendas) {
    const hoje = hojeBR();
    const ano = Number(hoje.slice(0, 4));
    const mes = Number(hoje.slice(5, 7));
    const painel = await buscarPainelSdr(createAdminClient(), preVendas, { id: meId, nome: viewer.effectiveNome }, { ano, mes, hoje });
    return (
      <main className="mx-auto max-w-4xl space-y-5 px-6 py-8">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Minha produção</h1>
          <p className="mt-1 text-sm text-stone-400">
            {nomeEquipe(preVendas)} · {MESES_SDR[mes - 1]} de {ano}
          </p>
        </div>
        <AvisoSdr painel={painel} />
        <FunilSdr painel={painel} />
        <QuadradosSdr painel={painel} cor={NEGOCIO_COR[preVendas.slug] ?? "201 162 74"} />
        <VendasSdr painel={painel} />
      </main>
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, tribo_id")
    .eq("id", meId)
    .single();

  const ehCloser = profile?.role === "closer";
  const visao: Visao =
    ehCloser && (searchParams.visao === "individual" || searchParams.visao === "tribo")
      ? searchParams.visao
      : "total";

  // Closer só se importa do funil a partir de Entrevistas — tentativas/alôs/
  // conexões são atividade de SDR e não aparecem pra ele.
  const etapasVisiveis: readonly FunilEtapa[] = ehCloser
    ? FUNNEL_STAGES.filter((e) => e !== "tentativas" && e !== "alos" && e !== "conexoes")
    : FUNNEL_STAGES;

  // "Produção via tribo" agrega todo mundo da própria Tribo (é o time que o
  // closer lidera); "individual" isola só o que ele fechou sozinho (papel
  // "ambos" — sem SDR envolvido); "total" é a produção dele com qualquer papel.
  let idsProducao = [meId];
  let papelFiltro: string | null = null;
  if (visao === "individual") papelFiltro = "ambos";
  if (visao === "tribo" && profile?.tribo_id) {
    const { data: membrosTribo } = await supabase
      .from("profiles")
      .select("id")
      .eq("tribo_id", profile.tribo_id)
      .in("role", ["sdr", "closer"]);
    idsProducao = (membrosTribo ?? []).map((m) => m.id);
    if (idsProducao.length === 0) idsProducao = [meId];
  }

  const { inicio, fim } =
    periodo === "personalizado" ? { inicio: searchParams.de!, fim: searchParams.ate! } : periodoParaDatas(periodo);

  let queryLinhas = supabase
    .from("producao_funil")
    .select("etapa, realizado, meta")
    .in("profile_id", idsProducao)
    .gte("data", inicio)
    .lte("data", fim);
  if (papelFiltro) queryLinhas = queryLinhas.eq("papel", papelFiltro);
  const { data: linhas } = await queryLinhas;

  const totais = Object.fromEntries(
    FUNNEL_STAGES.map((etapa) => [etapa, { realizado: 0, meta: 0 }])
  ) as Record<FunilEtapa, { realizado: number; meta: number }>;

  for (const linha of linhas ?? []) {
    const etapa = linha.etapa as FunilEtapa;
    totais[etapa].realizado += linha.realizado;
    totais[etapa].meta += linha.meta;
  }

  // Mês inteiro sempre, independente do filtro de período — meta/simulador/gargalo são sobre o mês
  const { inicio: inicioMes, fim: fimMes } = periodoParaDatas("mes");
  const { data: linhasMes } = await supabase
    .from("producao_funil")
    .select("etapa, realizado, meta")
    .eq("profile_id", meId)
    .gte("data", inicioMes)
    .lte("data", fimMes);

  const totaisMes = Object.fromEntries(
    FUNNEL_STAGES.map((etapa) => [etapa, { realizado: 0, meta: 0 }])
  ) as Record<FunilEtapa, { realizado: number; meta: number }>;
  for (const linha of linhasMes ?? []) {
    const etapa = linha.etapa as FunilEtapa;
    totaisMes[etapa].realizado += linha.realizado;
    totaisMes[etapa].meta += linha.meta;
  }

  let valorPago = 0;
  let ticketMedio: number | null = null;
  if (visao === "tribo") {
    // Achado 2026-09-11: somar `vendas.valor` de todo mundo da Tribo sem
    // filtro dobrava o crédito sempre que SDR e Closer da mesma venda eram
    // os dois da Tribo (o caso comum) — cada operação vira 2 linhas em
    // `vendas`, uma por papel, cada uma com o valor CHEIO. Aqui a produção
    // "via Tribo" é por PESSOA (qualquer um da Tribo, em qualquer papel,
    // mesmo fechando fora — ver aviso "fechosForaDaTribo" abaixo), não a
    // regra estrita "os dois do mesmo time" da Guerra de Tribos — então
    // conta por OPERAÇÃO (weekly_operacoes, 1 linha só) em vez de por
    // pessoa, sem trocar quem entra na soma.
    const { data: opsPeriodo } = await supabase
      .from("weekly_operacoes")
      .select("valor")
      .eq("status", "PAGO")
      .gte("data", inicio)
      .lte("data", fim)
      .or(`sdr_profile_id.in.(${idsProducao.join(",")}),closer_profile_id.in.(${idsProducao.join(",")})`);
    valorPago = (opsPeriodo ?? []).reduce((s, o) => s + Number(o.valor), 0);
    ticketMedio = opsPeriodo && opsPeriodo.length > 0 ? valorPago / opsPeriodo.length : null;
  } else {
    let queryVendas = supabase.from("vendas").select("valor").in("profile_id", idsProducao).gte("data", inicio).lte("data", fim);
    if (papelFiltro) queryVendas = queryVendas.eq("papel", papelFiltro);
    const { data: vendasPeriodo } = await queryVendas;
    valorPago = (vendasPeriodo ?? []).reduce((s, v) => s + Number(v.valor), 0);
    ticketMedio = vendasPeriodo && vendasPeriodo.length > 0 ? valorPago / vendasPeriodo.length : null;
  }

  // Sinaliza quando o closer fechou pra alguém fora da própria Tribo — esse
  // crédito já está contado no total da Tribo (ele é membro dela), isso é só
  // um aviso de transparência, não muda a soma.
  let fechosForaDaTribo: { qtd: number; valor: number } | null = null;
  if (visao === "tribo" && profile?.tribo_id) {
    const { data: opsFechadas } = await supabase
      .from("weekly_operacoes")
      .select("sdr_profile_id, valor, status")
      .eq("closer_profile_id", meId)
      .gte("data", inicio)
      .lte("data", fim);
    const idsFora = (opsFechadas ?? [])
      .filter((o) => o.sdr_profile_id)
      .map((o) => o.sdr_profile_id as string);
    if (idsFora.length > 0) {
      const { data: sdrsEnvolvidos } = await supabase.from("profiles").select("id, tribo_id").in("id", idsFora);
      const triboPorSdr = new Map((sdrsEnvolvidos ?? []).map((s) => [s.id, s.tribo_id]));
      const fora = (opsFechadas ?? []).filter(
        (o) => o.sdr_profile_id && triboPorSdr.get(o.sdr_profile_id) !== profile.tribo_id && o.status === "PAGO"
      );
      if (fora.length > 0) {
        fechosForaDaTribo = { qtd: fora.length, valor: fora.reduce((s, o) => s + Number(o.valor), 0) };
      }
    }
  }

  const { metaCreditoIndividual, metaTicketMedio, taxas } = await buscarMetaIndividual(supabase, meId);
  const metaFunilIndividual = calcularFunilMeta(metaCreditoIndividual, metaTicketMedio, taxas);

  // meta de crédito prorateada pro período selecionado (mês inteiro = 100%)
  const [anoHoje, mesHoje] = hojeBR().split("-").map(Number);
  const diasNoMes = new Date(Date.UTC(anoHoje, mesHoje, 0)).getUTCDate();
  const diasPersonalizado =
    periodo === "personalizado"
      ? Math.max(1, Math.round((new Date(fim + "T00:00:00").getTime() - new Date(inicio + "T00:00:00").getTime()) / 86400000) + 1)
      : null;
  const fatorPeriodo =
    periodo === "hoje"
      ? 1 / diasNoMes
      : periodo === "semana"
        ? 7 / diasNoMes
        : periodo === "personalizado"
          ? diasPersonalizado! / diasNoMes
          : 1;
  const metaCreditoPeriodo = metaCreditoIndividual * fatorPeriodo;
  const pctMeta = metaCreditoPeriodo > 0 ? (valorPago / metaCreditoPeriodo) * 100 : null;

  // Diagnóstico de gargalo — sempre sobre o mês inteiro
  let realizadoTribo: Record<FunilEtapa, number> | undefined;
  if (profile?.tribo_id) {
    const { data: membros } = await supabase.from("profiles").select("id").eq("tribo_id", profile.tribo_id);
    const coletivo = await buscarFunilColetivo(supabase, (membros ?? []).map((m) => m.id));
    realizadoTribo = Object.fromEntries(
      FUNNEL_STAGES.map((e) => [e, coletivo[e].realizado])
    ) as Record<FunilEtapa, number>;
  }
  const realizadoMesSimples = Object.fromEntries(
    FUNNEL_STAGES.map((e) => [e, totaisMes[e].realizado])
  ) as Record<FunilEtapa, number>;
  const gargalo = calcularGargalo(realizadoMesSimples, taxas, realizadoTribo);

  // Melhor dia da semana pra prospecção — últimos 90 dias, tentativas → conexões
  const noventaDiasAtras = new Date();
  noventaDiasAtras.setDate(noventaDiasAtras.getDate() - 90);
  const { data: linhasProspeccao } = await supabase
    .from("producao_funil")
    .select("data, etapa, realizado")
    .eq("profile_id", meId)
    .in("etapa", ["tentativas", "conexoes"])
    .gte("data", noventaDiasAtras.toISOString().slice(0, 10));

  const DIA_LABEL = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const porDiaSemana = Array.from({ length: 7 }, () => ({ tentativas: 0, conexoes: 0 }));
  for (const row of linhasProspeccao ?? []) {
    const diaSemana = new Date(row.data + "T00:00:00").getDay();
    if (row.etapa === "tentativas") porDiaSemana[diaSemana].tentativas += row.realizado;
    else porDiaSemana[diaSemana].conexoes += row.realizado;
  }
  const ranqueDias = porDiaSemana
    .map((d, i) => ({ dia: DIA_LABEL[i], ...d, taxa: d.tentativas > 0 ? (d.conexoes / d.tentativas) * 100 : 0 }))
    .filter((d) => d.tentativas > 0)
    .sort((a, b) => b.taxa - a.taxa);

  // O Simulador de meta precisa da meta DE VERDADE (metaFunilIndividual,
  // derivada de crédito ÷ ticket médio ÷ taxas esperadas) — producao_funil.meta
  // nunca é preenchido pelo sync (fica sempre 0, mesmo motivo já documentado
  // acima no card "Volume"), então passar totaisMes puro deixava o Simulador
  // sempre achando que a meta de Pagos era 0 (achado 2026-08-24).
  const totaisParaSimulador = Object.fromEntries(
    FUNNEL_STAGES.map((etapa) => [etapa, { realizado: totaisMes[etapa].realizado, meta: metaFunilIndividual[etapa] ?? 0 }])
  ) as Record<FunilEtapa, { realizado: number; meta: number }>;

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Minha Produção</h1>
          <p className="text-sm italic text-stone-500">O campo de batalha — realizado × meta</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {(["hoje", "semana", "mes"] as Periodo[]).map((p) => (
            <a
              key={p}
              href={`/producao?periodo=${p}&visao=${visao}`}
              className={`rounded px-3 py-1.5 text-xs uppercase transition ${
                periodo === p
                  ? "bg-gold text-imperium-bg"
                  : "border border-imperium-line text-stone-300 hover:border-gold"
              }`}
            >
              {p === "hoje" ? "Hoje" : p === "semana" ? "Semana" : "Mês"}
            </a>
          ))}
          <form method="get" className="flex items-center gap-1.5">
            <input type="hidden" name="periodo" value="personalizado" />
            <input type="hidden" name="visao" value={visao} />
            <input
              type="date"
              name="de"
              required
              defaultValue={periodo === "personalizado" ? inicio : undefined}
              className="input-imp px-2 py-1 text-xs"
            />
            <span className="text-stone-600">–</span>
            <input
              type="date"
              name="ate"
              required
              defaultValue={periodo === "personalizado" ? fim : undefined}
              className="input-imp px-2 py-1 text-xs"
            />
            <button
              type="submit"
              className={`rounded px-3 py-1.5 text-xs uppercase transition ${
                periodo === "personalizado"
                  ? "bg-gold text-imperium-bg"
                  : "border border-imperium-line text-stone-300 hover:border-gold"
              }`}
            >
              Personalizado
            </button>
          </form>
          {ehCloser && (
            <>
              <span className="mx-1 self-center text-stone-700">·</span>
              {(["total", "individual", "tribo"] as Visao[]).map((v) => (
                <a
                  key={v}
                  href={`/producao?periodo=${periodo}&visao=${v}${
                    periodo === "personalizado" ? `&de=${inicio}&ate=${fim}` : ""
                  }`}
                  className={`rounded px-3 py-1.5 text-xs uppercase transition ${
                    visao === v
                      ? "bg-gold text-imperium-bg"
                      : "border border-imperium-line text-stone-300 hover:border-gold"
                  }`}
                >
                  {v === "total" ? "Produção total" : v === "individual" ? "Produção individual" : "Produção via tribo"}
                </a>
              ))}
            </>
          )}
        </div>
      </div>

      {fechosForaDaTribo && (
        <div className="flex items-start gap-2 rounded border border-gold/40 bg-gold/10 px-4 py-2.5 text-xs text-gold-dim">
          <IconAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            Inclui {fechosForaDaTribo.qtd} fechamento(s) seu(s) fora da própria Tribo neste período (
            {moeda(fechosForaDaTribo.valor)}) — já contado no total da Tribo, mas não é pipeline orgânico dela.
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="kicker mb-2">Valor pago no período</p>
          <p className="font-display text-2xl text-gold-bright">{moeda(valorPago)}</p>
          {pctMeta !== null && (
            <p className="mt-1 text-xs text-success-bright">
              {pctMeta.toFixed(0)}% da meta ({moeda(metaCreditoPeriodo)})
            </p>
          )}
        </Card>
        <Card>
          <p className="kicker mb-2">Ticket médio</p>
          <p className="font-display text-2xl text-gold-bright">
            {ticketMedio !== null ? moeda(ticketMedio) : "—"}
          </p>
        </Card>
        <Card>
          <p className="kicker mb-2">Pagos (qtd) no período</p>
          <p className="font-display text-2xl text-gold-bright">{totais.pagos.realizado}</p>
          {metaFunilIndividual.pagos && (
            <p className="mt-1 text-xs text-stone-500">
              meta {Math.round(metaFunilIndividual.pagos * fatorPeriodo)}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card title="Volume">
          <div className="space-y-3">
            {etapasVisiveis.map((etapa) => {
              // producao_funil.meta vem sempre 0 do sync (nunca foi
              // populado) — a meta de verdade é a derivada de
              // metaFunilIndividual (crédito ÷ ticket médio ÷ taxas
              // esperadas), prorateada pro período selecionado.
              const metaBruta = metaFunilIndividual[etapa];
              const meta = metaBruta !== null ? Math.round(metaBruta * fatorPeriodo) : null;
              return (
                <div key={etapa} className="flex items-center gap-3 text-sm">
                  <span className="w-24 shrink-0 text-stone-400">{FUNNEL_LABELS[etapa]}</span>
                  <BarraProgresso realizado={totais[etapa].realizado} meta={meta ?? 0} />
                  <span className="w-20 shrink-0 text-right text-stone-100">
                    {totais[etapa].realizado}/{meta ?? "—"}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Taxa de conversão (%)">
          <div className="space-y-3">
            {etapasVisiveis.map((etapa, i) => {
              const anterior = i > 0 ? totais[etapasVisiveis[i - 1]].realizado : null;
              const pct = anterior && anterior > 0 ? (totais[etapa].realizado / anterior) * 100 : null;
              const taxaEsperada = i > 0 ? taxas.get(`${etapasVisiveis[i - 1]}_${etapa}`) : null;
              return (
                <div key={etapa} className="flex items-center gap-3 text-sm">
                  <span className="w-24 shrink-0 text-stone-400">{FUNNEL_LABELS[etapa]}</span>
                  <BarraProgresso realizado={pct ?? 0} meta={taxaEsperada ? taxaEsperada * 100 : 100} />
                  <span className="w-24 shrink-0 text-right text-stone-100">
                    {pct !== null ? `${pct.toFixed(0)}%` : "—"}
                    {taxaEsperada != null && (
                      <span className="ml-1 text-[10px] text-stone-500">/ {(taxaEsperada * 100).toFixed(0)}%</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {!ehCloser && ranqueDias.length > 0 && (
        <Card title="Melhor dia pra prospectar" right={<span className="text-xs text-stone-500">Últimos 90 dias</span>}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {ranqueDias.map((d, i) => (
              <div
                key={d.dia}
                className={`rounded border p-3 text-center ${
                  i === 0 ? "border-gold bg-gold/10" : "border-imperium-line"
                }`}
              >
                <p className={`text-xs ${i === 0 ? "text-gold-bright" : "text-stone-400"}`}>{d.dia}</p>
                <p className={`mt-1 font-display text-lg ${i === 0 ? "text-gold-bright" : "text-stone-200"}`}>
                  {d.taxa.toFixed(0)}%
                </p>
                <p className="text-[10px] text-stone-600">{d.conexoes}/{d.tentativas} conexões</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card title="Parecer do Oráculo">
        <ul className="space-y-2.5">
          {gerarParecer({ gargalo, ticketMedio, metaTicketMedio, pctMeta }).map(
            (item, i) => (
              <li
                key={i}
                className={`flex items-start gap-2 text-sm ${
                  item.tom === "alerta"
                    ? "text-wine-bright"
                    : item.tom === "elogio"
                      ? "text-success-bright"
                      : "text-stone-300"
                }`}
              >
                <span className="mt-0.5 shrink-0">
                  {item.tom === "alerta" ? (
                    <IconAlert className="h-4 w-4" />
                  ) : item.tom === "elogio" ? (
                    <IconCheck className="h-4 w-4" />
                  ) : (
                    <IconBook className="h-4 w-4" />
                  )}
                </span>
                <span>
                  {item.texto}
                  {item.texto.includes("Trilha de Formação") && (
                    <>
                      {" "}
                      <a href="/trilha" className="text-gold hover:underline">
                        abrir na Trilha →
                      </a>
                    </>
                  )}
                </span>
              </li>
            )
          )}
        </ul>
      </Card>

      <SimuladorMeta totais={totaisParaSimulador} />
    </main>
  );
}
