"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { LinhaCompromissoVista, QuadroVista, TopVista, UnidadeVista } from "@/lib/gestao-vista";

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
  return (
    <Cartao titulo="Contas subidas no mês · válidas e inválidas" className="h-full">
      <table className="w-full text-[0.8rem]">
        <thead>
          <tr className="text-left text-[0.6rem] uppercase tracking-widest text-stone-500">
            <th className="pb-1 font-normal">Executivo</th>
            <th className="pb-1 text-right font-normal">Subidas</th>
            <th className="pb-1 text-right font-normal">Válidas</th>
            <th className="pb-1 text-right font-normal">Inválidas</th>
          </tr>
        </thead>
        <tbody>
          {contas.map((c) => (
            <tr key={c.id} className="border-t border-imperium-line/60">
              <td className="py-0.5">
                <span className="flex items-center gap-2">
                  <Foto nome={c.nome} avatar={c.avatar} tamanho={1.3} />
                  <span className="truncate text-stone-100">{c.nome}</span>
                </span>
              </td>
              <td className="py-0.5 text-right font-semibold tabular-nums text-stone-100">{c.subidas}</td>
              <td className="py-0.5 text-right tabular-nums text-success-bright">{c.validas}</td>
              <td className="py-0.5 text-right tabular-nums text-wine-bright">{c.invalidas}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-[0.6rem] text-stone-500">Inválida = conta que não serve (consumo baixo, baixa renda, projeto solar) e foi direto para a perda; válida = subiu na Sunne.</p>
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

export default function QuadrosVista({ quadros, falhas, hoje, fixo }: { quadros: QuadroVista[]; falhas: string[]; hoje: string; fixo: boolean }) {
  const router = useRouter();
  const [indice, setIndice] = useState(0);
  const atual = quadros[Math.min(indice, Math.max(0, quadros.length - 1))];

  useEffect(() => {
    if (fixo || quadros.length < 2) return;
    const t = setInterval(() => setIndice((i) => (i + 1) % quadros.length), SEGUNDOS_POR_QUADRO * 1000);
    return () => clearInterval(t);
  }, [fixo, quadros.length]);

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
            <h1 className="font-display text-[1.7rem] font-semibold leading-tight text-gold-bright">{atual?.nome ?? "Gestão à vista"}</h1>
          </div>
        </div>
        {quadros.length > 1 && (
          <nav className="flex gap-1.5">
            {quadros.map((q, i) => (
              <button
                key={q.slug}
                type="button"
                onClick={() => setIndice(i)}
                className={"rounded-full border px-3 py-1 text-[0.7rem] " + (i === indice ? "border-gold bg-gold/15 text-gold-bright" : "border-imperium-line text-stone-400 hover:text-stone-200")}
              >
                {q.nome}
              </button>
            ))}
          </nav>
        )}
      </header>
      {falhas.length > 0 && <p className="shrink-0 rounded border border-warning/40 p-2 text-[0.8rem] text-warning-bright">Não consegui ler: {falhas.join(", ")}. Os demais quadros estão atualizados.</p>}
      {atual ? <Quadro q={atual} /> : <p className="text-stone-500">Nenhum negócio disponível para você.</p>}
    </main>
  );
}
