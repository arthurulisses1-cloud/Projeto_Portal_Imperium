import { Fragment } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import {
  buscarPaceMes,
  resolverLinhasComparativo,
  buscarComparativoPorCabeca,
  buscarMediaConsolidadaPorCabeca,
  type PaceDia,
  type LinhaComparativo,
  type LinhaMedia,
} from "@/lib/pace";
import type { EscopoTime } from "@/lib/metas";
import { hojeBR, paraDataUTC } from "@/lib/data-br";
import { podeVerArea } from "@/lib/permissoes-analista";
import Card from "@/components/ui/Card";

const MESES = [
  "", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
function num(v: number) {
  return Math.round(v).toLocaleString("pt-BR");
}
function pct(v: number | null) {
  return v === null ? "—" : `${(v * 100).toFixed(1)}%`;
}
function pctDia(realizado: number, meta: number) {
  return meta > 0 ? `${((realizado / meta) * 100).toFixed(0)}%` : "—";
}

// Semáforo da conversão realizada contra a meta — pedido do Diretor,
// 2026-09-16: "abaixo da meta: vermelho, dentro ou próximo da meta:
// amarelo, acima da meta: verde". "Próximo" = dentro de 15% do alvo
// (mesma tolerância que o "em risco" de Comando Geral usa, só que
// espelhada: lá é <80% do esperado, aqui >=85% já conta como perto).
function corConversao(realizadoPct: number | null, metaPct: number | null): string {
  if (realizadoPct === null || metaPct === null || metaPct === 0) return "text-gold";
  if (realizadoPct >= metaPct) return "text-success-bright";
  if (realizadoPct >= metaPct * 0.85) return "text-amber-400";
  return "text-wine-bright";
}

// Linha do resumo Meta/Realizado (mesmo par etapa+conversão que a
// planilha de Forecast mostra: "Alôs: 48.000 (50,0%)"). `metaPercentual`
// só é passado no card Realizado, pra colorir a conversão contra a meta.
function LinhaResumo({
  label,
  valor,
  percentual,
  metaPercentual,
  formato,
}: {
  label: string;
  valor: number;
  percentual: number | null;
  metaPercentual?: number | null;
  formato: "num" | "moeda";
}) {
  const cor = metaPercentual !== undefined ? corConversao(percentual, metaPercentual) : "text-gold";
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-stone-400">{label}</span>
      <span className="text-stone-100">
        {formato === "moeda" ? moeda(valor) : num(valor)}
        {percentual !== null && <span className={`ml-1.5 text-xs ${cor}`}>({pct(percentual)})</span>}
      </span>
    </div>
  );
}

const CAMPOS_ACUMULAVEIS = ["tentativas", "alos", "conexoes", "entrevistas", "assinadosQtd", "assinadosValor", "pagosQtd", "pagosValor"] as const;
type CampoAcumulavel = (typeof CAMPOS_ACUMULAVEIS)[number];

type Pill = { label: string; href: string; ativo: boolean };

export default async function PacePage(
  props: {
    searchParams: Promise<{ exercito?: string; tribo?: string; pessoa?: string; ano?: string; mes?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: meuPerfil } = await supabase.from("profiles").select("role, tribo_id, full_name").eq("id", user.id).single();
  if (!meuPerfil || !["sdr", "closer", "lider", "diretor", "analista"].includes(meuPerfil.role)) redirect("/");
  if (meuPerfil.role === "analista" && !(await podeVerArea(supabase, user.id, meuPerfil.role, "dados"))) redirect("/");

  const [{ data: exercitos }, { data: tribos }] = await Promise.all([
    supabase.from("exercitos").select("id, nome, legado_id").order("nome"),
    supabase.from("tribos").select("id, nome, exercito_id, closer:profiles!tribos_closer_id_fkey(id, full_name)").order("nome"),
  ]);
  const nomeExercitoPorId = new Map((exercitos ?? []).map((e) => [e.id, e.nome]));
  const nomeTriboPorId = new Map((tribos ?? []).map((t) => [t.id, t.nome]));

  // Resolve o escopo pedido (searchParams), validando permissão por papel
  // — pedido do Diretor, 2026-09-16: Diretor escolhe Geral/Exército/Tribo à
  // vontade; Líder vê o próprio Exército e pode entrar em cada Tribo dele;
  // Closer vê a própria Tribo e pode entrar em cada pessoa dela; SDR só
  // enxerga o próprio pace, sem seletor.
  let escopo: EscopoTime = null;
  let subtitulo = "Geral da firma";
  let pills: { titulo: string; itens: Pill[] }[] = [];

  if (meuPerfil.role === "sdr") {
    escopo = { tipo: "individual", profileId: user.id };
    subtitulo = "Seu pace pessoal";
  } else if (meuPerfil.role === "closer") {
    const minhaTribo = (tribos ?? []).find((t) => (t.closer as unknown as { id: string } | null)?.id === user.id);
    if (!minhaTribo) {
      return (
        <main className="mx-auto max-w-lg px-6 py-16 text-center">
          <h1 className="font-display text-xl text-gold-bright">Sem Tribo vinculada</h1>
          <p className="mt-2 text-sm text-stone-400">Você ainda não tem uma Tribo. Crie uma em &ldquo;Minha Tribo&rdquo; primeiro.</p>
        </main>
      );
    }
    const { data: sdrsDaTribo } = await supabase
      .from("profiles")
      .select("id, full_name")
      .eq("tribo_id", minhaTribo.id)
      .eq("role", "sdr")
      .eq("ativo", true)
      .order("full_name");
    const pessoasValidas = new Set([user.id, ...(sdrsDaTribo ?? []).map((s) => s.id)]);
    if (searchParams.pessoa && pessoasValidas.has(searchParams.pessoa)) {
      escopo = { tipo: "individual", profileId: searchParams.pessoa };
      subtitulo = searchParams.pessoa === user.id ? "Seu pace pessoal" : (sdrsDaTribo ?? []).find((s) => s.id === searchParams.pessoa)?.full_name ?? "Pessoa";
    } else {
      escopo = { tipo: "tribo", triboId: minhaTribo.id };
      subtitulo = `Tribo ${minhaTribo.nome}`;
    }
    pills = [
      {
        titulo: "Ver",
        itens: [
          { label: `Geral da Tribo`, href: "/pace", ativo: !searchParams.pessoa },
          { label: "Eu", href: "/pace?pessoa=" + user.id, ativo: searchParams.pessoa === user.id },
          ...(sdrsDaTribo ?? []).map((s) => ({ label: s.full_name, href: `/pace?pessoa=${s.id}`, ativo: searchParams.pessoa === s.id })),
        ],
      },
    ];
  } else if (meuPerfil.role === "lider") {
    const meuExercito = (exercitos ?? []).find((e) => e.legado_id === user.id);
    if (!meuExercito) {
      return (
        <main className="mx-auto max-w-lg px-6 py-16 text-center">
          <h1 className="font-display text-xl text-gold-bright">Sem Exército vinculado</h1>
          <p className="mt-2 text-sm text-stone-400">Peça pro Diretor te vincular como Legado de um Exército.</p>
        </main>
      );
    }
    const minhasTribos = (tribos ?? []).filter((t) => t.exercito_id === meuExercito.id);
    const triboValida = searchParams.tribo && minhasTribos.some((t) => t.id === searchParams.tribo) ? searchParams.tribo : null;
    if (triboValida) {
      escopo = { tipo: "tribo", triboId: triboValida };
      subtitulo = `Tribo ${nomeTriboPorId.get(triboValida) ?? ""}`;
    } else {
      escopo = { tipo: "exercito", exercitoId: meuExercito.id };
      subtitulo = `Exército ${meuExercito.nome}`;
    }
    pills = [
      {
        titulo: "Ver",
        itens: [
          { label: `Meu Exército`, href: "/pace", ativo: !triboValida },
          ...minhasTribos.map((t) => ({ label: t.nome, href: `/pace?tribo=${t.id}`, ativo: triboValida === t.id })),
        ],
      },
    ];
  } else {
    // diretor
    const triboValida = searchParams.tribo && (tribos ?? []).some((t) => t.id === searchParams.tribo) ? searchParams.tribo : null;
    const exercitoValido = searchParams.exercito && (exercitos ?? []).some((e) => e.id === searchParams.exercito) ? searchParams.exercito : null;
    if (triboValida) {
      escopo = { tipo: "tribo", triboId: triboValida };
      subtitulo = `Tribo ${nomeTriboPorId.get(triboValida) ?? ""}`;
    } else if (exercitoValido) {
      escopo = { tipo: "exercito", exercitoId: exercitoValido };
      subtitulo = `Exército ${nomeExercitoPorId.get(exercitoValido) ?? ""}`;
    } else {
      escopo = null;
      subtitulo = "Geral da firma (IMPERIUM)";
    }
    pills = [
      {
        titulo: "Visão geral",
        itens: [
          { label: "IMPERIUM (geral)", href: "/pace", ativo: !triboValida && !exercitoValido },
          ...(exercitos ?? []).map((e) => ({ label: e.nome, href: `/pace?exercito=${e.id}`, ativo: exercitoValido === e.id })),
        ],
      },
      {
        titulo: "Tribos",
        itens: (tribos ?? []).map((t) => ({
          label: `${t.nome} (${nomeExercitoPorId.get(t.exercito_id) ?? ""})`,
          href: `/pace?tribo=${t.id}`,
          ativo: triboValida === t.id,
        })),
      },
    ];
  }

  // Seletor de mês — pedido do Diretor, 2026-09-18. Mesmo padrão de /dre
  // (setas ← mês / mês →, via searchParams), preservando o escopo (Tribo/
  // Exército/pessoa) já escolhido ao trocar de mês.
  const hoje = hojeBR();
  const [anoAtual, mesAtual] = hoje.split("-").map(Number);
  const ano = Number(searchParams.ano) || anoAtual;
  const mes = Number(searchParams.mes) || mesAtual;
  const ehMesAtual = ano === anoAtual && mes === mesAtual;

  const inicioMesStr = `${ano}-${String(mes).padStart(2, "0")}-01`;
  const ultimoDiaDoMes = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  const fimDoMesStr = `${ano}-${String(mes).padStart(2, "0")}-${String(ultimoDiaDoMes).padStart(2, "0")}`;
  // "Semana"/"Dia" só fazem sentido pro mês corrente (são recortes até
  // HOJE) — num mês passado/futuro, "Mês" já cobre o mês inteiro.
  const fimPeriodoMes = ehMesAtual ? hoje : fimDoMesStr;
  const inicioSemana = (() => {
    const seg = paraDataUTC(hoje);
    seg.setUTCDate(seg.getUTCDate() - ((seg.getUTCDay() + 6) % 7));
    return seg.toISOString().slice(0, 10);
  })();

  function comMes(href: string): string {
    if (ehMesAtual) return href;
    const sep = href.includes("?") ? "&" : "?";
    return `${href}${sep}ano=${ano}&mes=${mes}`;
  }
  function hrefMes(novoAno: number, novoMes: number): string {
    const params = new URLSearchParams();
    if (searchParams.tribo) params.set("tribo", searchParams.tribo);
    if (searchParams.exercito) params.set("exercito", searchParams.exercito);
    if (searchParams.pessoa) params.set("pessoa", searchParams.pessoa);
    if (!(novoAno === anoAtual && novoMes === mesAtual)) {
      params.set("ano", String(novoAno));
      params.set("mes", String(novoMes));
    }
    const qs = params.toString();
    return qs ? `/pace?${qs}` : "/pace";
  }
  const mesAnterior = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const mesSeguinte = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };

  const [pace, linhasEscopo] = await Promise.all([
    buscarPaceMes(supabase, escopo, { ano, mes }),
    resolverLinhasComparativo(supabase, escopo, tribos ?? [], { ano, mes }),
  ]);
  const [comparativoMes, comparativoSemana, comparativoDia, mediaConsolidada] = await Promise.all([
    buscarComparativoPorCabeca(supabase, linhasEscopo, inicioMesStr, fimPeriodoMes),
    ehMesAtual ? buscarComparativoPorCabeca(supabase, linhasEscopo, inicioSemana, hoje) : Promise.resolve([]),
    ehMesAtual ? buscarComparativoPorCabeca(supabase, linhasEscopo, hoje, hoje) : Promise.resolve([]),
    buscarMediaConsolidadaPorCabeca(supabase, linhasEscopo, { ano, mes }),
  ]);

  // Acumulado = soma corrida de (realizado - meta) dia a dia, mesma
  // fórmula da planilha — computado aqui pra não guardar estado redundante
  // em buscarPaceMes. Também soma Realizado/Meta do mês inteiro por campo,
  // pra linha de Total no fim da tabela (pedido do Diretor, 2026-09-16:
  // "na última linha do pace coloque o total... total realizado x meta
  // total e conversão média x meta também na tabela").
  const acumulado: Record<CampoAcumulavel, number> = {
    tentativas: 0, alos: 0, conexoes: 0, entrevistas: 0,
    assinadosQtd: 0, assinadosValor: 0, pagosQtd: 0, pagosValor: 0,
  };
  const totalRealizado: Record<CampoAcumulavel, number> = { ...acumulado };
  const totalMeta: Record<CampoAcumulavel, number> = { ...acumulado };
  const linhas = pace.dias.map((dia) => {
    const acc: Record<CampoAcumulavel, number> = { ...acumulado };
    for (const campo of CAMPOS_ACUMULAVEIS) {
      acumulado[campo] += dia[campo].realizado - dia[campo].meta;
      acc[campo] = acumulado[campo];
      totalRealizado[campo] += dia[campo].realizado;
      totalMeta[campo] += dia[campo].meta;
    }
    return { dia, acc };
  });
  const tkmTotal = { realizado: pace.realizado.tkm, meta: pace.meta.tkm };

  return (
    <main className="mx-auto max-w-[1400px] space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Pace</h1>
          <p className="kicker mt-1">
            Ritmo diário do funil — {MESES[mes]}, {subtitulo}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a href={hrefMes(mesAnterior.ano, mesAnterior.mes)} className="btn-outline px-2.5 py-1.5 text-xs">
            ← {MESES[mesAnterior.mes].slice(0, 3)}
          </a>
          <span className="font-display text-sm text-stone-200">
            {MESES[mes]}/{ano}
          </span>
          <a href={hrefMes(mesSeguinte.ano, mesSeguinte.mes)} className="btn-outline px-2.5 py-1.5 text-xs">
            {MESES[mesSeguinte.mes].slice(0, 3)} →
          </a>
        </div>
      </div>

      {pills.length > 0 && (
        <div className="space-y-2">
          {pills.map((grupo) => (
            <div key={grupo.titulo} className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-wide text-stone-500">{grupo.titulo}:</span>
              {grupo.itens.map((p) => (
                <a
                  key={p.href}
                  href={comMes(p.href)}
                  className={`rounded-full px-3 py-1 text-xs transition ${
                    p.ativo ? "bg-gold text-imperium-bg" : "border border-imperium-line text-stone-300 hover:border-gold/40"
                  }`}
                >
                  {p.label}
                </a>
              ))}
            </div>
          ))}
        </div>
      )}

      {mediaConsolidada.length > 0 && (
        <Card title="Média por cabeça — ritmo do mês">
          <p className="mb-3 text-[11px] text-stone-600">
            Régua no último dia útil já fechado (ontem, se o mês for o corrente) — não mistura o dia de hoje ainda
            em andamento, pra dar um número concreto do ritmo real do time. Dia = média por dia útil fechado; Semana
            = Dia × 5; Mês = total já realizado nos dias fechados, por cabeça.
          </p>
          <div className="grid gap-4 lg:grid-cols-3">
            <TabelaMedia titulo="Dia" linhas={mediaConsolidada} periodo="dia" />
            <TabelaMedia titulo="Semana" linhas={mediaConsolidada} periodo="semana" />
            <TabelaMedia titulo="Mês" linhas={mediaConsolidada} periodo="mes" />
          </div>
          {mediaConsolidada[0]?.diasUteisCompletos === 0 && (
            <p className="mt-2 text-[11px] text-stone-600">Ainda não há dia útil fechado neste mês.</p>
          )}
        </Card>
      )}

      {comparativoMes.length > 0 && (
        <details className="rounded border border-imperium-line">
          <summary className="cursor-pointer px-4 py-3 text-sm text-stone-300">
            Ver tempo real (realizado de hoje / desta semana, ainda em andamento)
          </summary>
          <div className="border-t border-imperium-line px-4 py-4">
            <div className={`grid gap-4 ${ehMesAtual ? "lg:grid-cols-3" : ""}`}>
              <TabelaComparativo titulo="Mês" comparativo={comparativoMes} />
              {ehMesAtual && (
                <>
                  <TabelaComparativo titulo="Semana" comparativo={comparativoSemana} />
                  <TabelaComparativo titulo="Dia" comparativo={comparativoDia} />
                </>
              )}
            </div>
            {!ehMesAtual && <p className="mt-2 text-[11px] text-stone-600">Semana e Dia só aparecem pro mês corrente.</p>}
          </div>
        </details>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Card title="Meta do mês">
          <div className="space-y-1.5">
            <LinhaResumo label="Tentativas" valor={pace.meta.tentativas} percentual={null} formato="num" />
            <LinhaResumo label="Alôs" valor={pace.meta.alos} percentual={pace.meta.alosPct} formato="num" />
            <LinhaResumo label="Conexões" valor={pace.meta.conexoes} percentual={pace.meta.conexoesPct} formato="num" />
            <LinhaResumo label="Entrevistas" valor={pace.meta.entrevistas} percentual={pace.meta.entrevistasPct} formato="num" />
            <LinhaResumo label="Assinados" valor={pace.meta.assinados} percentual={pace.meta.assinadosPct} formato="num" />
            <LinhaResumo label="Pagos" valor={pace.meta.pagos} percentual={pace.meta.pagosPct} formato="num" />
            <div className="mt-2 border-t border-imperium-line pt-2">
              <LinhaResumo label="Ticket médio" valor={pace.meta.tkm} percentual={null} formato="moeda" />
              <LinhaResumo label="Crédito" valor={pace.meta.credito} percentual={null} formato="moeda" />
            </div>
          </div>
        </Card>

        <Card title="Realizado do mês">
          <div className="space-y-1.5">
            <LinhaResumo label="Tentativas" valor={pace.realizado.tentativas} percentual={null} formato="num" />
            <LinhaResumo label="Alôs" valor={pace.realizado.alos} percentual={pace.realizado.alosPct} metaPercentual={pace.meta.alosPct} formato="num" />
            <LinhaResumo label="Conexões" valor={pace.realizado.conexoes} percentual={pace.realizado.conexoesPct} metaPercentual={pace.meta.conexoesPct} formato="num" />
            <LinhaResumo label="Entrevistas" valor={pace.realizado.entrevistas} percentual={pace.realizado.entrevistasPct} metaPercentual={pace.meta.entrevistasPct} formato="num" />
            <LinhaResumo label="Assinados" valor={pace.realizado.assinados} percentual={pace.realizado.assinadosPct} metaPercentual={pace.meta.assinadosPct} formato="num" />
            <LinhaResumo label="Pagos" valor={pace.realizado.pagos} percentual={pace.realizado.pagosPct} metaPercentual={pace.meta.pagosPct} formato="num" />
            <div className="mt-2 border-t border-imperium-line pt-2">
              <LinhaResumo label="Ticket médio" valor={pace.realizado.tkm} percentual={null} formato="moeda" />
              <LinhaResumo label="Crédito" valor={pace.realizado.credito} percentual={null} formato="moeda" />
            </div>
          </div>
        </Card>
      </div>

      <Card title="Pace diário">
        <div className="overflow-x-auto">
          <table className="min-w-[2200px] border-collapse text-xs">
            <thead>
              <tr>
                <th colSpan={3} className="sticky left-0 z-10 bg-imperium-surface" />
                <GrupoHeader titulo="Tentativas" cor="bg-stone-700/40" />
                <GrupoHeader titulo="Alôs" cor="bg-wine/20" />
                <GrupoHeader titulo="Conexões" cor="bg-gold/20" />
                <GrupoHeader titulo="Entrevistas" cor="bg-stone-700/40" />
                <GrupoHeader titulo="Assinados R$" cor="bg-success/20" />
                <GrupoHeader titulo="Assinados Qtd" cor="bg-success/10" />
                <GrupoHeader titulo="Pagos R$" cor="bg-gold/30" />
                <GrupoHeader titulo="Pagos Qtd" cor="bg-gold/15" />
                <th colSpan={3} className="border-b border-imperium-line px-2 py-1 text-center text-[10px] uppercase tracking-wide text-stone-400">
                  Ticket Médio
                </th>
              </tr>
              <tr className="text-[10px] uppercase tracking-wide text-stone-500">
                <th className="sticky left-0 z-10 bg-imperium-surface px-2 py-1 text-left">Dia</th>
                <th className="px-2 py-1 text-left">Data</th>
                <th className="px-2 py-1 text-left">Útil</th>
                {Array.from({ length: 8 }).map((_, i) => (
                  <SubHeader key={i} comAcumulado />
                ))}
                <SubHeaderTkm />
              </tr>
            </thead>
            <tbody>
              {linhas.map(({ dia, acc }) => (
                <LinhaDia key={dia.data} dia={dia} acc={acc} hoje={hoje} />
              ))}
            </tbody>
            <tfoot>
              <LinhaTotal totalRealizado={totalRealizado} totalMeta={totalMeta} acumulado={acumulado} tkm={tkmTotal} />
            </tfoot>
          </table>
        </div>
      </Card>
    </main>
  );
}

// Um dos 3 blocos (Mês/Semana/Dia) do quadro "Média por cabeça" — pedido
// do Diretor, 2026-09-17: "pode quebrar em 3 colunas, mês, semana e dia".
// Real vs Ideal por cabeça — mesmo semáforo de corConversao (abaixo do
// ideal: vermelho, perto — dentro de 85%: amarelo, na meta ou acima: verde).
function corRealVsIdeal(real: number, ideal: number): string {
  if (ideal <= 0) return "text-stone-100";
  if (real >= ideal) return "text-success-bright";
  if (real >= ideal * 0.85) return "text-amber-400";
  return "text-wine-bright";
}

function TabelaComparativo({ titulo, comparativo }: { titulo: string; comparativo: LinhaComparativo[] }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-wide text-stone-500">{titulo}</p>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wide text-stone-500">
              <th className="py-1 pr-4" rowSpan={2}>
                Etapa
              </th>
              {comparativo.map((c) => (
                <th key={c.label} colSpan={2} className="border-b border-imperium-line px-3 py-1 text-center">
                  {c.label}
                  <span className="block text-[10px] normal-case text-stone-600">
                    {c.numPessoas} pessoa{c.numPessoas === 1 ? "" : "s"}
                  </span>
                </th>
              ))}
            </tr>
            <tr className="text-left text-[10px] uppercase tracking-wide text-stone-600">
              {comparativo.map((c) => (
                <Fragment key={c.label}>
                  <th className="px-2 py-0.5 text-right font-normal">Real</th>
                  <th className="px-2 py-0.5 text-right font-normal">Ideal</th>
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                { campo: "tentativas", label: "Tentativas", moedaFmt: false },
                { campo: "alos", label: "Alôs", moedaFmt: false },
                { campo: "conexoes", label: "Conexões", moedaFmt: false },
                { campo: "entrevistas", label: "Entrevistas", moedaFmt: false },
                { campo: "assinados", label: "Assinados", moedaFmt: false },
                { campo: "pagos", label: "Pagos", moedaFmt: false },
                { campo: "pagosValor", label: "Pagos R$", moedaFmt: true },
              ] as const
            ).map(({ campo, label, moedaFmt }) => (
              <tr key={campo} className="border-t border-imperium-line/50">
                <td className="py-1.5 pr-4 text-stone-300">{label}</td>
                {comparativo.map((c) => {
                  const real = c.numPessoas > 0 ? c.porCabeca[campo] / c.numPessoas : 0;
                  const ideal = c.ideal[campo];
                  const fmt = (v: number) => (moedaFmt ? moeda(v) : v.toFixed(1));
                  return (
                    <Fragment key={c.label}>
                      <td className={`px-2 py-1.5 text-right ${corRealVsIdeal(real, ideal)}`}>{c.numPessoas > 0 ? fmt(real) : "—"}</td>
                      <td className="px-2 py-1.5 text-right text-stone-500">{fmt(ideal)}</td>
                    </Fragment>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Mesma tabela visual de TabelaComparativo, mas pra buscarMediaConsolidadaPorCabeca
// — aqui real/ideal já vêm por cabeça (régua no dia anterior), sem dividir
// de novo por numPessoas.
function TabelaMedia({ titulo, linhas, periodo }: { titulo: string; linhas: LinhaMedia[]; periodo: "dia" | "semana" | "mes" }) {
  return (
    <div>
      <p className="mb-1.5 text-[11px] uppercase tracking-wide text-stone-500">{titulo}</p>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wide text-stone-500">
              <th className="py-1 pr-4" rowSpan={2}>
                Etapa
              </th>
              {linhas.map((l) => (
                <th key={l.label} colSpan={2} className="border-b border-imperium-line px-3 py-1 text-center">
                  {l.label}
                  <span className="block text-[10px] normal-case text-stone-600">
                    {l.numPessoas} pessoa{l.numPessoas === 1 ? "" : "s"}
                  </span>
                </th>
              ))}
            </tr>
            <tr className="text-left text-[10px] uppercase tracking-wide text-stone-600">
              {linhas.map((l) => (
                <Fragment key={l.label}>
                  <th className="px-2 py-0.5 text-right font-normal">Real</th>
                  <th className="px-2 py-0.5 text-right font-normal">Ideal</th>
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                { campo: "tentativas", label: "Tentativas", moedaFmt: false },
                { campo: "alos", label: "Alôs", moedaFmt: false },
                { campo: "conexoes", label: "Conexões", moedaFmt: false },
                { campo: "entrevistas", label: "Entrevistas", moedaFmt: false },
                { campo: "assinados", label: "Assinados", moedaFmt: false },
                { campo: "pagos", label: "Pagos", moedaFmt: false },
                { campo: "pagosValor", label: "Pagos R$", moedaFmt: true },
              ] as const
            ).map(({ campo, label, moedaFmt }) => (
              <tr key={campo} className="border-t border-imperium-line/50">
                <td className="py-1.5 pr-4 text-stone-300">{label}</td>
                {linhas.map((l) => {
                  const real = l[periodo].real[campo];
                  const ideal = l[periodo].ideal[campo];
                  const fmt = (v: number) => (moedaFmt ? moeda(v) : v.toFixed(1));
                  return (
                    <Fragment key={l.label}>
                      <td className={`px-2 py-1.5 text-right ${corRealVsIdeal(real, ideal)}`}>
                        {l.numPessoas > 0 ? fmt(real) : "—"}
                      </td>
                      <td className="px-2 py-1.5 text-right text-stone-500">{fmt(ideal)}</td>
                    </Fragment>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GrupoHeader({ titulo, cor }: { titulo: string; cor: string }) {
  return (
    <th colSpan={4} className={`border-b border-imperium-line px-2 py-1 text-center text-[10px] uppercase tracking-wide text-stone-300 ${cor}`}>
      {titulo}
    </th>
  );
}

function SubHeader({ comAcumulado }: { comAcumulado: boolean }) {
  return (
    <>
      <th className="px-1.5 py-1 text-right">Real.</th>
      <th className="px-1.5 py-1 text-right">Meta</th>
      <th className="px-1.5 py-1 text-right">Ating.</th>
      {comAcumulado && <th className="px-1.5 py-1 text-right">Acum.</th>}
    </>
  );
}

function SubHeaderTkm() {
  return (
    <>
      <th className="px-1.5 py-1 text-right">Real.</th>
      <th className="px-1.5 py-1 text-right">Meta</th>
      <th className="px-1.5 py-1 text-right">Ating.</th>
    </>
  );
}

function Celula({ children, mut }: { children: React.ReactNode; mut?: boolean }) {
  return <td className={`px-1.5 py-1 text-right ${mut ? "text-stone-500" : "text-stone-100"}`}>{children}</td>;
}

function CelulaAcum({ v, moedaFmt }: { v: number; moedaFmt?: boolean }) {
  const cor = v > 0 ? "text-success-bright" : v < 0 ? "text-wine-bright" : "text-stone-500";
  return <td className={`px-1.5 py-1 text-right ${cor}`}>{moedaFmt ? moeda(v) : num(v)}</td>;
}

function GrupoCelulas({
  par,
  acumulado,
  moedaFmt,
}: {
  par: { realizado: number; meta: number };
  acumulado: number;
  moedaFmt?: boolean;
}) {
  return (
    <>
      <Celula>{moedaFmt ? moeda(par.realizado) : num(par.realizado)}</Celula>
      <Celula mut>{moedaFmt ? moeda(par.meta) : num(par.meta)}</Celula>
      <Celula mut>{pctDia(par.realizado, par.meta)}</Celula>
      <CelulaAcum v={acumulado} moedaFmt={moedaFmt} />
    </>
  );
}

function LinhaDia({ dia, acc, hoje }: { dia: PaceDia; acc: Record<CampoAcumulavel, number>; hoje: string }) {
  // Destaca a linha do dia atual — pedido do Diretor, 2026-09-18: "deixe a
  // linha toda pintada ou com algum destaque pra ser perceptível qual o
  // dia" — sem isso é fácil se perder rolando a tabela do mês inteiro.
  const ehHoje = dia.data === hoje;
  return (
    <tr className={`border-b border-imperium-line/50 ${!dia.util ? "opacity-40" : ""} ${ehHoje ? "bg-gold/10 ring-1 ring-inset ring-gold/40" : ""}`}>
      <td className={`sticky left-0 z-10 px-2 py-1 capitalize text-stone-300 ${ehHoje ? "bg-imperium-surface font-semibold text-gold-bright" : "bg-imperium-bg"}`}>
        {dia.diaSemana.replace("-feira", "")}
        {ehHoje && <span className="ml-1 text-[10px] uppercase tracking-wide text-gold">hoje</span>}
      </td>
      <td className="px-2 py-1 text-stone-400">{new Date(dia.data + "T00:00:00").toLocaleDateString("pt-BR")}</td>
      <td className="px-2 py-1 text-stone-500">{dia.util ? "Útil" : "—"}</td>
      <GrupoCelulas par={dia.tentativas} acumulado={acc.tentativas} />
      <GrupoCelulas par={dia.alos} acumulado={acc.alos} />
      <GrupoCelulas par={dia.conexoes} acumulado={acc.conexoes} />
      <GrupoCelulas par={dia.entrevistas} acumulado={acc.entrevistas} />
      <GrupoCelulas par={dia.assinadosValor} acumulado={acc.assinadosValor} moedaFmt />
      <GrupoCelulas par={dia.assinadosQtd} acumulado={acc.assinadosQtd} />
      <GrupoCelulas par={dia.pagosValor} acumulado={acc.pagosValor} moedaFmt />
      <GrupoCelulas par={dia.pagosQtd} acumulado={acc.pagosQtd} />
      <Celula>{moeda(dia.tkm.realizado)}</Celula>
      <Celula mut>{moeda(dia.tkm.meta)}</Celula>
      <Celula mut>{pctDia(dia.tkm.realizado, dia.tkm.meta)}</Celula>
    </tr>
  );
}

// Linha de total do mês — pedido do Diretor, 2026-09-16: "na última
// linha do pace coloque o total... total realizado x meta total e
// conversão média x meta também na tabela, não só lá em cima". Mesma
// estrutura de colunas de LinhaDia (reaproveita GrupoCelulas), só que
// com a soma do mês inteiro em vez do dia — "Acum." aqui é o mesmo
// número que a última linha de Acumulado já mostrava, só que junto do
// Realizado/Meta/Atingimento% totais, sem precisar rolar até o fim.
function LinhaTotal({
  totalRealizado,
  totalMeta,
  acumulado,
  tkm,
}: {
  totalRealizado: Record<CampoAcumulavel, number>;
  totalMeta: Record<CampoAcumulavel, number>;
  acumulado: Record<CampoAcumulavel, number>;
  tkm: { realizado: number; meta: number };
}) {
  return (
    <tr className="border-t-2 border-gold/40 bg-imperium-surface font-medium">
      <td className="sticky left-0 z-10 bg-imperium-surface px-2 py-1.5 text-gold-bright" colSpan={3}>
        Total do mês
      </td>
      {/* Mesma ordem de colunas de LinhaDia — Valor antes de Qtd em
          Assinados/Pagos, senão a linha de total desalinha com o cabeçalho. */}
      <GrupoCelulas par={{ realizado: totalRealizado.tentativas, meta: totalMeta.tentativas }} acumulado={acumulado.tentativas} />
      <GrupoCelulas par={{ realizado: totalRealizado.alos, meta: totalMeta.alos }} acumulado={acumulado.alos} />
      <GrupoCelulas par={{ realizado: totalRealizado.conexoes, meta: totalMeta.conexoes }} acumulado={acumulado.conexoes} />
      <GrupoCelulas par={{ realizado: totalRealizado.entrevistas, meta: totalMeta.entrevistas }} acumulado={acumulado.entrevistas} />
      <GrupoCelulas par={{ realizado: totalRealizado.assinadosValor, meta: totalMeta.assinadosValor }} acumulado={acumulado.assinadosValor} moedaFmt />
      <GrupoCelulas par={{ realizado: totalRealizado.assinadosQtd, meta: totalMeta.assinadosQtd }} acumulado={acumulado.assinadosQtd} />
      <GrupoCelulas par={{ realizado: totalRealizado.pagosValor, meta: totalMeta.pagosValor }} acumulado={acumulado.pagosValor} moedaFmt />
      <GrupoCelulas par={{ realizado: totalRealizado.pagosQtd, meta: totalMeta.pagosQtd }} acumulado={acumulado.pagosQtd} />
      <Celula>{moeda(tkm.realizado)}</Celula>
      <Celula mut>{moeda(tkm.meta)}</Celula>
      <Celula mut>{pctDia(tkm.realizado, tkm.meta)}</Celula>
    </tr>
  );
}
