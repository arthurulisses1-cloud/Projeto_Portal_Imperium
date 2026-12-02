"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ConsolidadoVista, LinhaCompromissoVista, QuadroVista, ResumoVista, TopVista, UnidadeVista } from "@/lib/gestao-vista";
import { NEGOCIO_COR, nomeEquipe } from "@/lib/negocios";

const SEGUNDOS_POR_QUADRO = 30;
const SEGUNDOS_ATUALIZACAO = 120;
/** Finance e Galácticos abrem na versão clara, como no resto do portal; os demais na escura. */
const CLARO_POR_PADRAO = ["vorp-finance", "matchsales"];

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const formatar = (v: number, u: UnidadeVista) => (u === "reais" ? brl.format(v) : u === "kwh" ? `${nf.format(v)} kWh` : nf.format(v));
const pct = (real: number, meta: number) => (meta > 0 ? Math.min(100, Math.round((real / meta) * 100)) : 0);

function Foto({ nome, avatar, tamanho = 2 }: { nome: string; avatar: string | null; tamanho?: number }) {
  const estilo = { width: `${tamanho}rem`, height: `${tamanho}rem` };
  if (avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={avatar} alt={nome} style={estilo} className="shrink-0 rounded-full border border-gold/50 object-cover" />;
  }
  return (
    <span style={estilo} className="flex shrink-0 items-center justify-center rounded-full border border-imperium-line bg-imperium-raised text-xs font-semibold text-stone-300">
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function Barra({ real, meta, cor = "bg-gold" }: { real: number; meta: number; cor?: string }) {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-imperium-raised">
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${pct(real, meta)}%` }} />
    </div>
  );
}

function Cartao({ titulo, children, className = "" }: { titulo: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex min-h-0 flex-col rounded-lg border border-imperium-line bg-imperium-surface p-3 ${className}`}>
      <h2 className="mb-2 shrink-0 text-[0.7rem] font-semibold uppercase tracking-widest text-gold">{titulo}</h2>
      <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
    </section>
  );
}

function Compromisso({ linhas }: { linhas: LinhaCompromissoVista[] }) {
  return (
    <Cartao titulo="Compromisso do dia · lançado x realizado" className="h-full">
      <ul className="flex h-full flex-col justify-around gap-1.5">
        {linhas.map((p) => {
          // Todos os indicadores do cargo aparecem; o que a pessoa não se comprometeu a fazer fica como "sem meta".
          const kpis = p.kpis;
          return (
            <li key={p.id} className="flex items-center gap-2.5">
              <Foto nome={p.nome} avatar={p.avatar} tamanho={2.4} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.85rem] font-medium leading-tight text-stone-100">{p.nome}</p>
                {p.faltou && !p.lancou ? (
                  <p className="text-[0.7rem] text-stone-500">Faltou</p>
                ) : p.automatico && !p.lancou ? (
                  <p className="text-[0.7rem] text-stone-500">Compromisso automático</p>
                ) : !p.lancou || !kpis.some((k) => k.meta > 0) ? (
                  <p className="text-[0.7rem] font-semibold text-warning-bright">Não lançou o compromisso</p>
                ) : (
                  <div className="mt-0.5 flex gap-3">
                    {kpis.map((k) => (
                      <div key={k.chave} className="min-w-0 flex-1">
                        <div className="flex justify-between gap-1 text-[0.65rem] leading-tight text-stone-400">
                          <span className="truncate">{k.label}</span>
                          {k.meta > 0 ? (
                            <span className={"shrink-0 tabular-nums " + (k.realizado >= k.meta ? "text-success-bright" : "text-stone-100")}>
                              {nf.format(k.realizado)}/{nf.format(k.meta)}
                            </span>
                          ) : (
                            <span className="shrink-0 tabular-nums text-stone-500">{nf.format(k.realizado)} · sem meta</span>
                          )}
                        </div>
                        <Barra real={k.realizado} meta={k.meta} cor={k.realizado >= k.meta ? "bg-success" : "bg-gold"} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </li>
          );
        })}
        {linhas.length === 0 && <li className="text-sm text-stone-500">Ninguém do time com compromisso diário.</li>}
      </ul>
    </Cartao>
  );
}

function Top({ top }: { top: TopVista }) {
  const maior = top.itens[0]?.valor ?? 0;
  return (
    <Cartao titulo={top.titulo} className="h-full">
      {top.itens.length === 0 ? (
        <p className="text-[0.8rem] text-stone-500">Ainda sem resultado no mês.</p>
      ) : (
        <ol className="flex h-full flex-col justify-around gap-1">
          {top.itens.map((i, idx) => (
            <li key={i.nome} className="flex items-center gap-2">
              <span className="w-4 text-center text-[0.8rem] font-semibold text-gold">{idx + 1}</span>
              <Foto nome={i.nome} avatar={i.avatar} tamanho={1.8} />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-[0.8rem] leading-tight">
                  <span className="truncate text-stone-100">{i.nome}</span>
                  <span className="shrink-0 font-semibold tabular-nums text-stone-100">{formatar(i.valor, top.unidade)}</span>
                </div>
                <Barra real={i.valor} meta={maior} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Cartao>
  );
}

function Contas({ contas }: { contas: NonNullable<QuadroVista["contas"]> }) {
  // As linhas se repartem por toda a altura do cartão, com letra e números grandes (leitura de longe).
  const colunas = "grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem_5.5rem] items-center gap-2";
  return (
    <Cartao titulo="Contas subidas no mês · válidas e inválidas" className="h-full">
      <div className="flex h-full flex-col">
        <div className={colunas + " pb-1 text-[0.75rem] uppercase tracking-widest text-stone-500"}>
          <span>Executivo</span>
          <span className="text-right">Subidas</span>
          <span className="text-right">Válidas</span>
          <span className="text-right">Inválidas</span>
        </div>
        <ul className="flex min-h-0 flex-1 flex-col">
          {contas.map((c) => (
            <li key={c.id} className={colunas + " min-h-0 flex-1 border-t border-imperium-line/60"}>
              <span className="flex min-w-0 items-center gap-3">
                <Foto nome={c.nome} avatar={c.avatar} tamanho={2.4} />
                <span className="truncate text-[1.2rem] font-medium text-stone-100">{c.nome}</span>
              </span>
              <span className="text-right text-[1.7rem] font-semibold leading-none tabular-nums text-stone-100">{c.subidas}</span>
              <span className="text-right text-[1.5rem] leading-none tabular-nums text-success-bright">{c.validas}</span>
              <span className="text-right text-[1.5rem] leading-none tabular-nums text-wine-bright">{c.invalidas}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1 shrink-0 text-[0.7rem] text-stone-500">Inválida = conta que não serve (consumo baixo, baixa renda, projeto solar) e foi direto para a perda; válida = subiu na Sunne.</p>
      </div>
    </Cartao>
  );
}

function Producao({ p }: { p: NonNullable<QuadroVista["producao"]> }) {
  return (
    <Cartao titulo={p.rotulo} className="h-full">
      <div className="flex h-full flex-col justify-center">
        <p className="text-[2rem] font-semibold leading-none tabular-nums text-stone-100">
          {brl.format(p.realizado)} <span className="text-[1rem] font-normal text-stone-500">de {brl.format(p.meta)}</span>
        </p>
        <div className="mt-2">
          <Barra real={p.realizado} meta={p.meta} />
        </div>
        <p className="mt-1 text-[0.7rem] text-stone-500">{pct(p.realizado, p.meta)}% da meta</p>
      </div>
    </Cartao>
  );
}

function PorCabeca({ pessoas }: { pessoas: NonNullable<QuadroVista["porCabeca"]> }) {
  const cel = (rotulo: string, v: { meta: number; realizado: number }) => (
    <div className="min-w-0 flex-1">
      <div className="flex justify-between gap-1 text-[0.65rem] leading-tight text-stone-400">
        <span>{rotulo}</span>
        <span className="tabular-nums text-stone-100">
          {brl.format(v.realizado)}/{brl.format(v.meta)}
        </span>
      </div>
      <Barra real={v.realizado} meta={v.meta} cor={v.realizado >= v.meta ? "bg-success" : "bg-gold"} />
    </div>
  );
  return (
    <Cartao titulo="Recebido e MRR por cabeça · meta x realizado" className="h-full">
      <ul className="flex h-full flex-col justify-around gap-1.5">
        {pessoas.map((p) => (
          <li key={p.id} className="flex items-center gap-2.5">
            <Foto nome={p.nome} avatar={p.avatar} tamanho={2.2} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.85rem] font-medium leading-tight text-stone-100">{p.nome}</p>
              <div className="mt-0.5 flex gap-3">
                {cel("Recebido", p.recebido)}
                {cel("MRR", p.mrr)}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

/** Tudo do negócio numa tela só: compromisso à esquerda; produção e tops à direita. */
function Quadro({ q }: { q: QuadroVista }) {
  const principal = q.producao ? <Producao p={q.producao} /> : q.contas ? <Contas contas={q.contas} /> : q.porCabeca ? <PorCabeca pessoas={q.porCabeca} /> : null;
  const colunasTops = q.tops.length >= 3 ? "grid-cols-3" : "grid-cols-2";
  return (
    <div className="grid min-h-0 flex-1 grid-cols-12 gap-3">
      <div className="col-span-5 min-h-0">
        <Compromisso linhas={q.compromisso} />
      </div>
      <div className="col-span-7 flex min-h-0 flex-col gap-3">
        {principal && <div className={"min-h-0 " + (q.producao ? "flex-[0_0_auto] h-[9rem]" : q.contas ? "flex-[1.7]" : "flex-[1.25]")}>{principal}</div>}
        <div className={`grid min-h-0 flex-1 gap-3 ${colunasTops}`}>
          {q.tops.map((t) => (
            <Top key={t.titulo} top={t} />
          ))}
        </div>
      </div>
    </div>
  );
}

const brlCheio = (v: number) => brl.format(v);
const kwhFmt = (v: number) => `${nf.format(v)} kWh`;

function BarraMeta({ rotulo, valor, meta, cor, ritmoPct, fmt = brlCheio }: { rotulo: string; valor: number; meta: number; cor: string; ritmoPct: number | null; fmt?: (v: number) => string }) {
  const p = meta > 0 ? Math.round((valor / meta) * 100) : null;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-[0.8rem]">
        <span className="uppercase tracking-widest text-stone-500">{rotulo}</span>
        <span className="text-stone-300">
          <span className="text-[1.1rem] font-semibold tabular-nums text-stone-100">{fmt(valor)}</span>
          {meta > 0 ? ` de ${fmt(meta)} · ${p}%` : " · sem meta"}
        </span>
      </div>
      <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-imperium-raised">
        <div className="h-full rounded-full" style={{ width: `${Math.min(100, p ?? 0)}%`, backgroundColor: `rgb(${cor})` }} />
        {ritmoPct !== null && meta > 0 && <div className="absolute top-0 h-full w-0.5 bg-stone-200/80" style={{ left: `${Math.min(100, ritmoPct)}%` }} />}
      </div>
    </div>
  );
}

function Situacao({ recebido, meta, ritmoPct }: { recebido: number; meta: number; ritmoPct: number | null }) {
  const falta = Math.max(0, meta - recebido);
  const esperado = ritmoPct !== null ? (meta * ritmoPct) / 100 : null;
  const noRitmo = esperado === null ? null : recebido >= esperado;
  return (
    <span>
      {falta === 0 ? "meta batida" : `faltam ${brlCheio(falta)}`}
      {noRitmo !== null && <span className={noRitmo ? "text-success-bright" : "text-wine-bright"}> · {noRitmo ? "no ritmo" : `${brlCheio((esperado as number) - recebido)} abaixo do ritmo`}</span>}
    </span>
  );
}

/** Última tela: a empresa e cada negócio contra a meta do mês (mesmos números do painel do Mural). */
function Resumo({ r }: { r: ResumoVista }) {
  const ativos = r.linhas.filter((l) => l.status === "ativo");
  const arquivados = r.linhas.filter((l) => l.status === "arquivado" && l.recebido > 0);
  const metaTotal = ativos.reduce((s, l) => s + l.meta, 0);
  const recebidoTotal = r.linhas.reduce((s, l) => s + l.recebido + (l.extra?.recebido ?? 0), 0);
  const pctTotal = metaTotal > 0 ? Math.round((recebidoTotal / metaTotal) * 100) : null;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <section className="shrink-0 rounded-lg border border-imperium-line bg-imperium-surface p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[0.75rem] uppercase tracking-widest text-stone-500">Recebimento da empresa · {r.mesLabel}</p>
            <p className="mt-1 text-[2.4rem] font-semibold leading-none tabular-nums text-gold-bright">
              {brlCheio(recebidoTotal)}
              <span className="ml-3 text-[1.1rem] font-normal text-stone-400">{metaTotal > 0 ? `de ${brlCheio(metaTotal)}` : "(sem forecast)"}</span>
            </p>
          </div>
          {pctTotal !== null && <p className="text-[3rem] font-semibold leading-none text-stone-100">{pctTotal}%</p>}
        </div>
        {metaTotal > 0 && (
          <div className="relative mt-3 h-3.5 overflow-hidden rounded-full bg-imperium-raised">
            <div className="h-full rounded-full bg-gold" style={{ width: `${Math.min(100, pctTotal ?? 0)}%` }} />
            {r.ritmoPct !== null && <div className="absolute top-0 h-full w-0.5 bg-stone-200/80" style={{ left: `${Math.min(100, r.ritmoPct)}%` }} />}
          </div>
        )}
        <p className="mt-2 text-[0.8rem] text-stone-400">
          {metaTotal > 0 && <Situacao recebido={recebidoTotal} meta={metaTotal} ritmoPct={r.ritmoPct} />}
          {arquivados.length > 0 && <span className="text-stone-500"> · Inclui {arquivados.map((a) => `${nomeEquipe(a)}: ${brlCheio(a.recebido)}`).join(" · ")}</span>}
        </p>
      </section>
      <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
        {ativos.map((n) => {
          const cor = NEGOCIO_COR[n.slug] ?? "201 162 74";
          const p = n.meta > 0 ? Math.round((n.recebido / n.meta) * 100) : null;
          return (
            <section key={n.id} className="flex min-h-0 flex-col justify-between gap-2 overflow-hidden rounded-lg border bg-imperium-surface p-4" style={{ borderColor: `rgb(${cor} / 0.55)` }}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {n.equipe_bandeira && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={n.equipe_bandeira} alt="" className="h-14 w-14 shrink-0 rounded-md object-cover" />
                  )}
                  <p className="truncate text-[1.4rem] font-semibold" style={{ color: `rgb(${cor})` }}>
                    {nomeEquipe(n)}
                  </p>
                </div>
                <p className="text-[2.6rem] font-semibold leading-none text-stone-100">{p === null ? "—" : `${p}%`}</p>
              </div>
              <BarraMeta rotulo="Recebido" valor={n.recebido} meta={n.meta} cor={cor} ritmoPct={r.ritmoPct} />
              {n.mrrMeta > 0 && <BarraMeta rotulo="MRR" valor={n.mrrRealizado} meta={n.mrrMeta} cor={cor} ritmoPct={r.ritmoPct} />}
              {n.kwhMeta > 0 && <BarraMeta rotulo="kWh no mês" valor={n.kwhRealizado} meta={n.kwhMeta} cor={cor} ritmoPct={r.ritmoPct} fmt={kwhFmt} />}
              {n.extra && (n.extra.vendas > 0 || n.extra.recebido > 0) && (
                <p className="text-[0.75rem] text-stone-400">
                  <span className="uppercase tracking-widest text-stone-500">Extra</span> <span className="font-semibold text-stone-200">{brlCheio(n.extra.recebido)}</span> · {n.extra.vendas} {n.extra.vendas === 1 ? "venda" : "vendas"} do Matri, fora da meta
                </p>
              )}
              <p className="text-[0.75rem] text-stone-500">
                {n.vendasQtd} {n.vendasQtd === 1 ? "lançamento" : "lançamentos"} no mês
                {n.meta > 0 && (
                  <>
                    {" · "}
                    <Situacao recebido={n.recebido} meta={n.meta} ritmoPct={r.ritmoPct} />
                  </>
                )}
              </p>
            </section>
          );
        })}
      </div>
    </div>
  );
}

/** Última tela: o compromisso do dia de cada negócio somado, prometido x cumprido, em quatro quadros. */
function ConsolidadoCompromisso({ itens }: { itens: ConsolidadoVista[] }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
      {itens.map((n) => {
        const cor = NEGOCIO_COR[n.slug] ?? "201 162 74";
        const ating = n.atingimento === null ? null : Math.round(n.atingimento * 100);
        const kpis = n.kpis;
        return (
          <section key={n.slug} className="flex min-h-0 flex-col gap-2 overflow-hidden rounded-lg border bg-imperium-surface p-4" style={{ borderColor: `rgb(${cor} / 0.55)` }}>
            <div className="flex shrink-0 items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                {n.bandeira && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={n.bandeira} alt="" className="h-12 w-12 shrink-0 rounded-md object-cover" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-[1.3rem] font-semibold" style={{ color: `rgb(${cor})` }}>
                    {n.nome}
                  </p>
                  <p className="text-[0.75rem] text-stone-400">
                    {n.lancaram} de {n.esperados} {n.esperados === 1 ? "lançou" : "lançaram"} o compromisso
                  </p>
                </div>
              </div>
              <p className="text-[2.6rem] font-semibold leading-none text-stone-100">{ating === null ? "—" : `${ating}%`}</p>
            </div>
            {kpis.length === 0 ? (
              <p className="my-auto text-center text-[1rem] text-stone-500">Ninguém lançou o compromisso de hoje.</p>
            ) : (
              <ul className="flex min-h-0 flex-1 flex-col justify-around gap-1.5">
                {kpis.map((k) => {
                  const p = k.meta > 0 ? Math.round((k.realizado / k.meta) * 100) : 0;
                  return (
                    <li key={k.chave}>
                      <div className="flex items-baseline justify-between gap-2 text-[0.85rem]">
                        <span className="truncate text-stone-300">{k.label}</span>
                        <span className="shrink-0 text-stone-400">
                          <span className={"text-[1.3rem] font-semibold tabular-nums " + (k.realizado >= k.meta ? "text-success-bright" : "text-stone-100")}>{nf.format(k.realizado)}</span>
                          {" / "}
                          {nf.format(k.meta)} · {p}%
                        </span>
                      </div>
                      <div className="mt-0.5 h-3 overflow-hidden rounded-full bg-imperium-raised">
                        <div className="h-full rounded-full" style={{ width: `${Math.min(100, p)}%`, backgroundColor: `rgb(${cor})` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

type Tela = { tipo: "quadro"; q: QuadroVista } | { tipo: "resumo" } | { tipo: "compromisso" };

export default function QuadrosVista({ quadros, resumo, consolidado, falhas, hoje, fixo }: { quadros: QuadroVista[]; resumo: ResumoVista | null; consolidado: ConsolidadoVista[] | null; falhas: string[]; hoje: string; fixo: boolean }) {
  const router = useRouter();
  const [indice, setIndice] = useState(0);
  // As telas dos negócios, depois o resumo contra a meta e, por último, o compromisso do dia de cada negócio.
  const telas: Tela[] = [
    ...quadros.map((q) => ({ tipo: "quadro" as const, q })),
    ...(resumo ? [{ tipo: "resumo" as const }] : []),
    ...(consolidado && consolidado.length > 0 ? [{ tipo: "compromisso" as const }] : []),
  ];
  const total = telas.length;
  const posicao = Math.min(indice, Math.max(0, total - 1));
  const tela = telas[posicao];
  const naResumo = tela?.tipo === "resumo";
  const noCompromisso = tela?.tipo === "compromisso";
  const atual = tela?.tipo === "quadro" ? tela.q : undefined;

  useEffect(() => {
    if (fixo || total < 2) return;
    const t = setInterval(() => setIndice((i) => (i + 1) % total), SEGUNDOS_POR_QUADRO * 1000);
    return () => clearInterval(t);
  }, [fixo, total]);

  useEffect(() => {
    const t = setInterval(() => router.refresh(), SEGUNDOS_ATUALIZACAO * 1000);
    return () => clearInterval(t);
  }, [router]);

  // Cada quadro veste a identidade do próprio negócio (as mesmas variáveis do resto do portal, lidas do <html>).
  useEffect(() => {
    const el = document.documentElement;
    const antes = { negocio: el.getAttribute("data-negocio"), modo: el.getAttribute("data-modo") };
    if (atual) {
      el.setAttribute("data-negocio", atual.slug);
      el.setAttribute("data-modo", CLARO_POR_PADRAO.includes(atual.slug) ? "claro" : "escuro");
    } else {
      // O resumo da empresa usa o visual padrão do portal.
      el.removeAttribute("data-negocio");
      el.removeAttribute("data-modo");
    }
    return () => {
      for (const [attr, v] of [["data-negocio", antes.negocio], ["data-modo", antes.modo]] as const) {
        if (v === null) el.removeAttribute(attr);
        else el.setAttribute(attr, v);
      }
    };
  }, [atual]);

  // A tela inteira escala com a largura (TV de 1080p ou de 4K), para caber tudo sem rolar.
  useEffect(() => {
    const el = document.documentElement;
    const anterior = el.style.fontSize;
    const ajustar = () => {
      el.style.fontSize = `${Math.max(10, Math.min(32, window.innerWidth / 84, window.innerHeight / 46))}px`;
    };
    ajustar();
    window.addEventListener("resize", ajustar);
    return () => {
      window.removeEventListener("resize", ajustar);
      el.style.fontSize = anterior;
    };
  }, []);

  const dia = `${hoje.slice(8)}/${hoje.slice(5, 7)}`;

  return (
    <main className="flex h-screen flex-col gap-3 overflow-hidden bg-imperium-bg p-4 text-stone-100">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {atual?.bandeira && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={atual.bandeira} alt="" className="h-12 w-12 rounded-lg border border-imperium-line object-cover" />
          )}
          <div>
            <p className="text-[0.65rem] uppercase tracking-widest text-stone-500">Gestão à vista · {dia}</p>
            <h1 className="font-display text-[1.7rem] font-semibold leading-tight text-gold-bright">{naResumo ? "Resumo · negócios x meta" : noCompromisso ? "Compromisso do dia · prometido x cumprido" : atual?.nome ?? "Gestão à vista"}</h1>
          </div>
        </div>
        {total > 1 && (
          <nav className="flex gap-1.5">
            {telas.map((t) => (t.tipo === "quadro" ? t.q.nome : t.tipo === "resumo" ? "Resumo" : "Compromisso")).map((nome, i) => (
              <button
                key={nome}
                type="button"
                onClick={() => setIndice(i)}
                className={"rounded-full border px-3 py-1 text-[0.7rem] " + (i === posicao ? "border-gold bg-gold/15 text-gold-bright" : "border-imperium-line text-stone-400 hover:text-stone-200")}
              >
                {nome}
              </button>
            ))}
          </nav>
        )}
      </header>
      {falhas.length > 0 && <p className="shrink-0 rounded border border-warning/40 p-2 text-[0.8rem] text-warning-bright">Não consegui ler: {falhas.join(", ")}. Os demais quadros estão atualizados.</p>}
      {noCompromisso && consolidado ? <ConsolidadoCompromisso itens={consolidado} /> : naResumo && resumo ? <Resumo r={resumo} /> : atual ? <Quadro q={atual} /> : <p className="text-stone-500">Nenhum negócio disponível para você.</p>}
    </main>
  );
}
