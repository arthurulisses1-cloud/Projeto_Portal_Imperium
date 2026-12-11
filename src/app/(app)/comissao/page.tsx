import { createClient } from "@/lib/supabase/server";
import SimuladorComissao from "./simulador";
import SimuladorVendaRapida from "./simulador-rapido";
import { abrirContestacao } from "./actions";
import { proximoTier } from "@/lib/comissao";
import { buscarRemuneracaoMes, buscarRemuneracaoGrowth } from "@/lib/remuneracao";
import { ANALISTA_GROWTH_ID } from "@/lib/acessos-especiais";
import { buscarProgressoMarcos } from "@/lib/marcos";
import { getViewerContext } from "@/lib/preview";
import { PAPEL_PRINCIPAL, type Rank } from "@/lib/carreira";
import { RANK_LABELS } from "@/lib/labels";
import { logErroSupabase } from "@/lib/log-erro-supabase";
import { Table, Th, Td, Tr } from "@/components/ui/Table";
import { IconLock } from "@/components/ui/icons";
import { Badge } from "@/components/ui/Badge";
import { hojeBR } from "@/lib/data-br";

const MESES = [
  "Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez",
];

const PAPEL_LABEL: Record<string, string> = {
  sdr: "SDR",
  closer: "Closer",
  ambos: "Sozinho (SDR+Closer)",
  gestao: "Gestão",
  time: "Time (gestão)",
};

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

const STATUS_LABELS: Record<string, string> = { aberto: "Aberta", resolvido: "Resolvida" };

export default async function ComissaoPage(
  props: {
    searchParams: Promise<{ ano?: string; mes?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const viewer = await getViewerContext(supabase);
  if (!viewer) return null;
  const meId = viewer.effectiveId;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("rank, role")
    .eq("id", meId)
    .single();
  logErroSupabase(`ComissaoPage: profiles (id=${meId})`, profileError);

  const rank = (profile?.rank ?? "legionario") as Rank | "diretor";
  const role = profile?.role ?? "sdr";
  const souAnalistaGrowth = meId === ANALISTA_GROWTH_ID;
  // Analista de Growth (Igor) não tem cargo/rank de verdade — ganha sobre a
  // receita do canal Inbound, não produção pessoal (ver ANALISTA_GROWTH_ID
  // em acessos-especiais.ts). "Gestão" é só o slot que calcularRemuneracao
  // usa pra produção sem SDR/Closer — igual em buscarRemuneracaoGrowth.
  const papelPrincipal = souAnalistaGrowth ? "gestao" : (PAPEL_PRINCIPAL[rank] ?? "sdr");
  const rankLabel = souAnalistaGrowth ? "Analista de Growth" : (RANK_LABELS[rank] ?? rank);

  // Mês visto pode ser diferente do mês corrente (ex: fechando a folha de
  // Agosto já em Setembro, o time precisa conseguir ver/contestar a
  // comissão de Agosto) — mesmo padrão de seletor ?ano=&mes= usado em
  // /dre, /fechamento, /metas e /parceiros, com fallback pro mês atual.
  const [anoHoje, mesHoje] = hojeBR().split("-").map(Number);
  const ano = Number(searchParams.ano) || anoHoje;
  const mes = Number(searchParams.mes) || mesHoje;
  const mesEhAtual = ano === anoHoje && mes === mesHoje;
  const inicioMes = `${ano}-${String(mes).padStart(2, "0")}-01`;
  const fimMesExclusivo = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, "0")}-01`;
  const mesAnterior = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const mesSeguinte = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };

  const { remuneracao, tiers, extrato, producaoPrincipal, producaoTotal } = souAnalistaGrowth
    ? await buscarRemuneracaoGrowth(supabase, inicioMes, fimMesExclusivo).then((g) => ({
        remuneracao: g.remuneracao,
        tiers: g.tiers,
        extrato: [],
        producaoPrincipal: g.remuneracao?.gestao.producao ?? 0,
        producaoTotal: g.remuneracao?.gestao.producao ?? 0,
      }))
    : await buscarRemuneracaoMes(supabase, meId, role, rank, inicioMes, fimMesExclusivo);

  const proximo = remuneracao ? proximoTier(tiers, producaoPrincipal, papelPrincipal) : null;

  const { data: historico } = await supabase
    .from("comissao_mensal")
    .select("ano, mes, producao_realizada, fixo, variavel, total")
    .eq("profile_id", meId)
    .order("ano", { ascending: false })
    .order("mes", { ascending: false })
    .limit(6);

  const { marcos } = await buscarProgressoMarcos(supabase, meId, role);

  // "O que você recebe": snapshot travado pelo Diretor no dia 1 (fechamento_
  // pessoas), não o número live, pra não mudar debaixo do funcionário entre
  // o dia 1 e o pagamento. Precisa ser o snapshot do MÊS QUE ESTÁ SENDO
  // VISTO, não "o último mês fechado, seja lá qual for" — antes disso
  // misturava o card "Ago/2026" (produção live de Agosto, o mês
  // selecionado) com o pagamento de outro mês (ex: Julho, se Agosto ainda
  // não tinha sido fechado), o que parecia bug pro time (achado pelo
  // Diretor, 2026-09-01, fechando a folha de Agosto). Só quando NENHUM mês
  // foi selecionado (?ano=&mes= vazios, olhando "hoje") mantém o
  // comportamento antigo: mostra o último mês fechado, seja qual for — é o
  // "o que vem por aí" de quem não está procurando um mês específico.
  let recebimento: { ano: number; mes: number; fixo: number; bonus: number; variavel: number; campanhas: number } | null = null;
  let mesSelecionadoNaoFechado = false;
  if (mesEhAtual) {
    const { data: fechamentosRecentes } = await supabase
      .from("fechamentos_mensais")
      .select("id, ano, mes")
      .eq("status", "fechado")
      .order("ano", { ascending: false })
      .order("mes", { ascending: false })
      .limit(3);
    for (const f of fechamentosRecentes ?? []) {
      const { data: minhaLinha } = await supabase
        .from("fechamento_pessoas")
        .select("fixo, bonus, variavel, campanhas")
        .eq("fechamento_id", f.id)
        .eq("profile_id", meId)
        .maybeSingle();
      if (minhaLinha) {
        recebimento = {
          ano: f.ano,
          mes: f.mes,
          fixo: Number(minhaLinha.fixo),
          bonus: Number(minhaLinha.bonus),
          variavel: Number(minhaLinha.variavel),
          campanhas: Number(minhaLinha.campanhas ?? 0),
        };
        break;
      }
    }
  } else {
    const { data: fechamentoSelecionado } = await supabase
      .from("fechamentos_mensais")
      .select("id")
      .eq("ano", ano)
      .eq("mes", mes)
      .eq("status", "fechado")
      .maybeSingle();
    if (fechamentoSelecionado) {
      const { data: minhaLinha } = await supabase
        .from("fechamento_pessoas")
        .select("fixo, bonus, variavel, campanhas")
        .eq("fechamento_id", fechamentoSelecionado.id)
        .eq("profile_id", meId)
        .maybeSingle();
      if (minhaLinha) {
        recebimento = {
          ano,
          mes,
          fixo: Number(minhaLinha.fixo),
          bonus: Number(minhaLinha.bonus),
          variavel: Number(minhaLinha.variavel),
          campanhas: Number(minhaLinha.campanhas ?? 0),
        };
      }
    } else {
      mesSelecionadoNaoFechado = true;
    }
  }
  const mesPagamento = recebimento ? (recebimento.mes === 12 ? { ano: recebimento.ano + 1, mes: 1 } : { ano: recebimento.ano, mes: recebimento.mes + 1 }) : null;

  const { data: contestacoes } = await supabase
    .from("contestacoes")
    .select("id, referencia, valor_contestado, motivo, status, resposta, created_at")
    .eq("profile_id", meId)
    .order("created_at", { ascending: false });

  const parcelas: { chave: "sdr" | "closer" | "gestao"; titulo: string }[] = [
    { chave: "sdr", titulo: "Comissão como SDR" },
    { chave: "closer", titulo: "Comissão como Closer" },
    { chave: "gestao", titulo: souAnalistaGrowth ? "Comissão sobre o canal Inbound" : role === "diretor" ? "Comissão de Gestão (firma)" : "Comissão de Gestão (time)" },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">
            Comissão de {MESES[mes - 1]}/{ano}
          </h1>
          <p className="text-xs text-stone-400">Visão privada — só você e o Diretor veem isso</p>
          {ano * 100 + mes >= 202611 ? (
            <p className="mt-1 text-xs text-amber-400">
              Este mês já segue o modelo novo por negócio. <a href={`/comissao-negocio?mes=${ano}-${String(mes).padStart(2, "0")}`} className="underline">Abrir a Comissão do Mês nova</a>.
            </p>
          ) : (
            <p className="mt-1 text-xs text-stone-500">Fechamento no modelo antigo (até outubro/2026).</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/comissao?ano=${mesAnterior.ano}&mes=${mesAnterior.mes}`}
            className="btn-outline px-2.5 py-1.5 text-xs"
          >
            ← {MESES[mesAnterior.mes - 1]}
          </a>
          {!mesEhAtual && (
            <a href="/comissao" className="btn-outline px-2.5 py-1.5 text-xs">
              Mês atual
            </a>
          )}
          <a
            href={`/comissao?ano=${mesSeguinte.ano}&mes=${mesSeguinte.mes}`}
            className="btn-outline px-2.5 py-1.5 text-xs"
          >
            {MESES[mesSeguinte.mes - 1]} →
          </a>
        </div>
      </div>

      {mesSelecionadoNaoFechado && (
        <section className="card-imp">
          <h2 className="kicker mb-3">O que você recebe</h2>
          <p className="text-sm text-stone-500">
            {MESES[mes - 1]}/{ano} ainda não foi fechado pelo Diretor — assim que fechar, o valor exato de
            pagamento aparece aqui.
          </p>
        </section>
      )}

      {recebimento && mesPagamento && (
        <section className="card-imp">
          <h2 className="kicker mb-3">O que você recebe</h2>
          <p className="mb-3 text-[11px] text-stone-600">
            Fechado com base em {MESES[recebimento.mes - 1]}/{recebimento.ano}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded border border-imperium-line bg-imperium-bg/40 p-3">
              <p className="text-[11px] uppercase tracking-wide text-stone-500">
                Dia 5/{MESES[mesPagamento.mes - 1]} · Fixo + Bônus
              </p>
              <p className="text-lg text-gold-bright">{moeda(recebimento.fixo + recebimento.bonus)}</p>
            </div>
            <div className="rounded border border-imperium-line bg-imperium-bg/40 p-3">
              <p className="text-[11px] uppercase tracking-wide text-stone-500">
                Dia 15/{MESES[mesPagamento.mes - 1]} · Comissão
              </p>
              <p className="text-lg text-gold-bright">{moeda(recebimento.variavel)}</p>
              {recebimento.campanhas > 0 && (
                <p className="mt-1 text-[11px] text-gold">
                  Inclui {moeda(recebimento.campanhas)} de bônus lançado pelo Diretor
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="card-imp">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="kicker">{mesEhAtual ? "Mês atual" : `${MESES[mes - 1]}/${ano}`}</h2>
          {remuneracao && (
            <Badge tone="gold">
              {rankLabel} · Tier {remuneracao.tierIdx + 1} de {tiers.length}
            </Badge>
          )}
        </div>

        {remuneracao ? (
          <>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-imperium-line pb-4">
              <div>
                <p className="text-xs text-stone-500">Produção total do mês</p>
                <p className="text-lg text-stone-100">{moeda(producaoTotal)}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500">Remuneração total do mês</p>
                <p className="text-2xl text-gold-bright">{moeda(remuneracao.total)}</p>
              </div>
            </div>

            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded border border-imperium-line bg-imperium-bg/40 p-3">
                <p className="text-[11px] uppercase tracking-wide text-stone-500">Fixo</p>
                <p className="text-sm text-stone-100">{moeda(remuneracao.fixo)}</p>
              </div>
              {parcelas.map((p) => {
                const parcela = remuneracao[p.chave];
                return (
                  <div
                    key={p.chave}
                    className={`rounded border p-3 ${
                      parcela.producao > 0 ? "border-gold/30 bg-gold/5" : "border-imperium-line bg-imperium-bg/40"
                    }`}
                  >
                    <p className="text-[11px] uppercase tracking-wide text-stone-500">{p.titulo}</p>
                    <p className="text-sm text-stone-100">{moeda(parcela.variavel)}</p>
                    <p className="text-[11px] text-stone-600">
                      {parcela.pct}% de {moeda(parcela.producao)}
                    </p>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-stone-500">
              Tier definido pela produção{" "}
              {papelPrincipal === "gestao"
                ? "total do time/firma (inclui suas vendas pessoais)"
                : `como ${PAPEL_LABEL[papelPrincipal] ?? papelPrincipal}`}
              : <span className="text-gold">{moeda(producaoPrincipal)}</span>
              {proximo && (
                <>
                  {" "}
                  — faltam <span className="text-gold-bright">{moeda(proximo.faltaProducao)}</span> pro
                  próximo tier (+{moeda(proximo.ganhoTotal)} na comissão total).
                </>
              )}
              {!proximo && <span className="ml-1 text-success-bright">Você já está no tier máximo.</span>}
            </p>
          </>
        ) : (
          <p className="text-sm text-stone-500">
            Nenhuma faixa de comissão cadastrada pro seu cargo ainda — fale com o Diretor.
          </p>
        )}

        {historico && historico.length > 0 && (
          <div className="mt-6">
            <p className="mb-2 text-xs uppercase tracking-wide text-stone-500">
              Comparativo com meses anteriores
            </p>
            <Table>
              <thead>
                <tr>
                  <Th>Mês</Th>
                  <Th align="right">Produção</Th>
                  <Th align="right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {historico.map((h) => (
                  <Tr key={`${h.ano}-${h.mes}`}>
                    <Td className="text-stone-300">
                      {MESES[h.mes - 1]}/{h.ano}
                    </Td>
                    <Td align="right" className="text-stone-400">
                      {moeda(h.producao_realizada)}
                    </Td>
                    <Td align="right" className="text-stone-100">{moeda(h.total)}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </section>

      {/* Tabela de tier, simuladores e marcos: consulta ocasional, não o que
          se checa todo dia — colapsados por padrão pra não competir de
          igual pra igual com "Mês atual"/"Extrato", que são o que importa
          na maioria das visitas. */}
      <details className="card-imp group">
        <summary className="kicker flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <span>Tabela de comissão · {rankLabel} e simuladores</span>
          <span className="text-[10px] normal-case text-stone-500 transition group-open:rotate-180">▾</span>
        </summary>
        <div className="mt-4">
          <Table>
            <thead>
              <tr>
                <Th>Produção mín.</Th>
                <Th align="right">Fixo</Th>
                <Th align="right">% SDR</Th>
                <Th align="right">% Closer</Th>
                <Th align="right">% Gestão</Th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((t, i) => {
                const ativo = remuneracao?.tierIdx === i;
                return (
                  <Tr key={t.producao_min} active={ativo}>
                    <Td className={ativo ? "text-gold-bright" : "text-stone-300"}>
                      {moeda(t.producao_min)} {ativo && "← você está aqui"}
                    </Td>
                    <Td align="right" className="text-stone-100">{moeda(t.fixo)}</Td>
                    <Td align="right" className={papelPrincipal === "sdr" ? "text-gold" : "text-stone-500"}>
                      {t.pct_sdr}%
                    </Td>
                    <Td align="right" className={papelPrincipal === "closer" ? "text-gold" : "text-stone-500"}>
                      {t.pct_closer}%
                    </Td>
                    <Td align="right" className={papelPrincipal === "gestao" ? "text-gold" : "text-stone-500"}>
                      {t.pct_gestao}%
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
          <p className="mt-2 text-[11px] text-stone-600">
            Coluna destacada em dourado = papel principal do seu cargo (define o tier). As outras duas
            rendem comissão à parte sempre que você atua nesse papel numa venda, sem mudar seu tier.
          </p>

          {/* "Gestão" (Líder/Diretor) também simula — lookupComissao já
              suporta esse papel (usa pct_gestao da tabela), só a UI escondia
              antes (liberado a pedido do Diretor, 2026-08-22). */}
          <div className="mt-4">
            <SimuladorVendaRapida tiers={tiers} producaoAtual={producaoPrincipal} papel={papelPrincipal} />
          </div>
          <div className="mt-4">
            <SimuladorComissao tiers={tiers} papel={papelPrincipal} />
          </div>
        </div>
      </details>

      <details className="card-imp group">
        <summary className="kicker flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <span>Sistema de Marcos</span>
          <span className="text-[10px] normal-case text-stone-500 transition group-open:rotate-180">▾</span>
        </summary>
        <div className="mt-4">
          {marcos.length === 0 && (
            <p className="text-sm text-stone-500">
              Nenhum marco cadastrado ainda — peça ao Diretor pra rodar a migração de Sistema de
              Marcos.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {marcos.map((m) => (
              <div
                key={m.id}
                className={`overflow-hidden rounded-lg border ${
                  m.alcancado ? "border-gold" : m.elegivel ? "border-gold/50 border-dashed" : "border-imperium-line-strong"
                }`}
              >
                <div className={`relative aspect-video ${m.alcancado || m.elegivel ? "" : "grayscale"}`}>
                  {m.imagemUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.imagemUrl} alt={m.nome} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-imperium-bg/60 text-3xl">
                      {m.icone}
                    </div>
                  )}
                  {!m.alcancado && !m.elegivel && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/45">
                      <IconLock className="h-6 w-6 text-stone-300" />
                    </span>
                  )}
                  <Badge
                    tone={m.alcancado ? "success" : m.elegivel ? "gold" : "neutral"}
                    variant={m.alcancado ? "solid" : "pill"}
                    className="absolute right-2 top-2 !text-[9px]"
                  >
                    {m.alcancado ? "Desbloqueado" : m.elegivel ? "Disponível este mês" : "Bloqueado"}
                  </Badge>
                </div>
                <div className="p-3">
                  <p className="text-sm text-stone-100">{m.nome}</p>
                  <p className="text-xs text-stone-500">
                    Marco de {moeda(m.threshold)}
                    {!m.alcancado && !m.elegivel && ` · faltam ${moeda(m.falta)}`}
                    {m.elegivel && " · fale com o Diretor pra confirmar o resgate"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </details>

      <section className="card-imp">
        <h2 className="kicker mb-4">
          Extrato de {MESES[mes - 1]}/{ano} {role === "lider" || role === "diretor" ? "(operações do time)" : ""}
        </h2>
        {extrato.length > 0 ? (
          <Table minWidth="min-w-[820px]">
            <thead>
              <tr>
                <Th className="px-2">Data</Th>
                <Th className="px-2">Cliente</Th>
                <Th className="px-2">SDR</Th>
                <Th className="px-2">Closer</Th>
                <Th className="px-2">Origem</Th>
                <Th className="px-2">Papel</Th>
                <Th align="right" className="px-2">Crédito</Th>
                <Th align="right" className="px-2">%</Th>
                <Th align="right" className="px-2">Comissão</Th>
                <Th className="px-2"></Th>
              </tr>
            </thead>
            <tbody>
              {extrato.map((v) => {
                const tierAtivo = remuneracao ? tiers[remuneracao.tierIdx] : null;
                const pctAplicado =
                  v.papel === "sdr"
                    ? tierAtivo?.pct_sdr
                    : v.papel === "closer"
                      ? tierAtivo?.pct_closer
                      : v.papel === "time"
                        ? tierAtivo?.pct_gestao
                        : v.papel === "ambos"
                          ? Math.max(tierAtivo?.pct_sdr ?? 0, tierAtivo?.pct_closer ?? 0)
                          : undefined;
                const comissaoVenda = pctAplicado !== undefined ? Math.round((pctAplicado / 100) * v.valor) : null;
                return (
                  <Tr key={v.id} className="align-top">
                    <Td className="px-2 whitespace-nowrap text-stone-300">
                      {new Date(v.data + "T00:00:00").toLocaleDateString("pt-BR")}
                    </Td>
                    <Td className="px-2 text-stone-300">{v.cliente ?? "—"}</Td>
                    <Td className="px-2 text-stone-400">{v.sdrNome ?? "—"}</Td>
                    <Td className="px-2 text-stone-400">{v.closerNome ?? "—"}</Td>
                    <Td className="px-2 text-stone-400">{v.origem ?? "—"}</Td>
                    <Td className="px-2 whitespace-nowrap text-stone-400">{PAPEL_LABEL[v.papel] ?? v.papel}</Td>
                    <Td align="right" className="px-2 whitespace-nowrap text-stone-100">{moeda(v.valor)}</Td>
                    <Td align="right" className="px-2 whitespace-nowrap text-stone-500">
                      {pctAplicado !== undefined ? `${pctAplicado}%` : "—"}
                    </Td>
                    <Td align="right" className="px-2 whitespace-nowrap text-gold-bright">
                      {comissaoVenda !== null ? moeda(comissaoVenda) : "—"}
                    </Td>
                    <Td align="right" className="px-2 whitespace-nowrap">
                      <a
                        href={`#contestar`}
                        className="text-[11px] text-stone-600 hover:text-gold hover:underline"
                        title="Contestar essa venda"
                      >
                        Contestar
                      </a>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        ) : (
          <p className="text-sm text-stone-500">Nenhuma venda registrada neste mês ainda.</p>
        )}
      </section>

      <details id="contestar" className="card-imp scroll-mt-20 group">
        <summary className="kicker flex cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <span>Contestação{contestacoes && contestacoes.length > 0 ? ` (${contestacoes.length})` : ""}</span>
          <span className="text-[10px] normal-case text-stone-500 transition group-open:rotate-180">▾</span>
        </summary>

        <form action={abrirContestacao} className="mb-6 mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-xs text-stone-400">Referência (opcional)</label>
              <input name="referencia" placeholder="Ex: Venda #4471" className="input-imp" />
            </div>
            <div>
              <label className="mb-1 block text-xs text-stone-400">
                Valor contestado (opcional)
              </label>
              <input name="valor_contestado" type="number" step="0.01" className="input-imp" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-stone-400">Motivo</label>
            <textarea name="motivo" required rows={2} className="input-imp" />
          </div>
          <button type="submit" className="btn-gold">
            Abrir contestação
          </button>
        </form>

        {contestacoes && contestacoes.length > 0 && (
          <ul className="space-y-2">
            {contestacoes.map((c) => (
              <li key={c.id} className="border-t border-imperium-line pt-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-stone-300">{c.referencia ?? "Sem referência"}</span>
                  <span className={c.status === "aberto" ? "text-gold" : "text-success-bright"}>
                    {STATUS_LABELS[c.status]}
                  </span>
                </div>
                <p className="text-xs text-stone-500">{c.motivo}</p>
                {c.resposta && (
                  <p className="mt-1 text-xs text-stone-400">Resposta: {c.resposta}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </details>
    </main>
  );
}
