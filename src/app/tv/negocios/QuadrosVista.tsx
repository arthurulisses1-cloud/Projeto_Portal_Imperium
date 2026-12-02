"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { LinhaCompromissoVista, QuadroVista, TopVista, UnidadeVista } from "@/lib/gestao-vista";

const SEGUNDOS_POR_QUADRO = 30;
const SEGUNDOS_ATUALIZACAO = 120;

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const formatar = (v: number, u: UnidadeVista) => (u === "reais" ? brl.format(v) : u === "kwh" ? `${nf.format(v)} kWh` : nf.format(v));
const pct = (real: number, meta: number) => (meta > 0 ? Math.min(100, Math.round((real / meta) * 100)) : 0);

function Foto({ nome, avatar, tamanho = 40 }: { nome: string; avatar: string | null; tamanho?: number }) {
  const estilo = { width: tamanho, height: tamanho };
  if (avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={avatar} alt={nome} style={estilo} className="shrink-0 rounded-full border border-gold/40 object-cover" />;
  }
  return (
    <span style={estilo} className="flex shrink-0 items-center justify-center rounded-full border border-imperium-line bg-imperium-raised text-sm font-semibold text-stone-300">
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function Barra({ real, meta, cor = "bg-gold" }: { real: number; meta: number; cor?: string }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-imperium-raised">
      <div className={`h-full rounded-full ${cor}`} style={{ width: `${pct(real, meta)}%` }} />
    </div>
  );
}

function Cartao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-gold">{titulo}</h2>
      {children}
    </section>
  );
}

function Compromisso({ linhas }: { linhas: LinhaCompromissoVista[] }) {
  return (
    <Cartao titulo="Compromisso do dia · lançado x realizado">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {linhas.map((p) => (
          <li key={p.id} className="flex items-start gap-3">
            <Foto nome={p.nome} avatar={p.avatar} tamanho={48} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-stone-100">{p.nome}</p>
              {p.faltou && !p.lancou ? (
                <p className="text-xs text-stone-500">Faltou</p>
              ) : p.automatico && !p.lancou ? (
                <p className="text-xs text-stone-500">Compromisso automático</p>
              ) : !p.lancou ? (
                <p className="text-xs font-medium text-amber-400">Não lançou o compromisso</p>
              ) : (
                <div className="mt-1 space-y-1.5">
                  {p.kpis
                    .filter((k) => k.meta > 0)
                    .map((k) => (
                      <div key={k.chave}>
                        <div className="flex justify-between text-xs text-stone-400">
                          <span>{k.label}</span>
                          <span className={k.realizado >= k.meta ? "text-success-bright" : "text-stone-200"}>
                            {nf.format(k.realizado)} / {nf.format(k.meta)}
                          </span>
                        </div>
                        <Barra real={k.realizado} meta={k.meta} cor={k.realizado >= k.meta ? "bg-success" : "bg-gold"} />
                      </div>
                    ))}
                </div>
              )}
            </div>
          </li>
        ))}
        {linhas.length === 0 && <li className="text-sm text-stone-500">Ninguém do time com compromisso diário.</li>}
      </ul>
    </Cartao>
  );
}

function Top({ top }: { top: TopVista }) {
  const maior = top.itens[0]?.valor ?? 0;
  return (
    <Cartao titulo={top.titulo}>
      {top.itens.length === 0 ? (
        <p className="text-sm text-stone-500">Ainda sem resultado no mês.</p>
      ) : (
        <ol className="space-y-2.5">
          {top.itens.map((i, idx) => (
            <li key={i.nome} className="flex items-center gap-3">
              <span className="w-5 text-center text-sm font-semibold text-gold">{idx + 1}</span>
              <Foto nome={i.nome} avatar={i.avatar} tamanho={36} />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2 text-sm">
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
    <Cartao titulo="Contas subidas no mês · válidas e inválidas">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-widest text-stone-500">
            <th className="pb-2 font-normal">Executivo</th>
            <th className="pb-2 text-right font-normal">Subidas</th>
            <th className="pb-2 text-right font-normal">Válidas</th>
            <th className="pb-2 text-right font-normal">Inválidas</th>
          </tr>
        </thead>
        <tbody>
          {contas.map((c) => (
            <tr key={c.id} className="border-t border-imperium-line/60">
              <td className="py-1.5">
                <span className="flex items-center gap-2">
                  <Foto nome={c.nome} avatar={c.avatar} tamanho={28} />
                  <span className="truncate text-stone-100">{c.nome}</span>
                </span>
              </td>
              <td className="py-1.5 text-right tabular-nums text-stone-100">{c.subidas}</td>
              <td className="py-1.5 text-right tabular-nums text-success-bright">{c.validas}</td>
              <td className="py-1.5 text-right tabular-nums text-wine-bright">{c.invalidas}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-[11px] text-stone-500">Inválida = conta subida que foi perdida; válida = a que segue em andamento ou foi ganha.</p>
    </Cartao>
  );
}

function Producao({ p }: { p: NonNullable<QuadroVista["producao"]> }) {
  return (
    <Cartao titulo={p.rotulo}>
      <p className="text-3xl font-semibold tabular-nums text-stone-100">
        {brl.format(p.realizado)} <span className="text-lg font-normal text-stone-500">de {brl.format(p.meta)}</span>
      </p>
      <div className="mt-3">
        <Barra real={p.realizado} meta={p.meta} />
      </div>
      <p className="mt-1 text-xs text-stone-500">{pct(p.realizado, p.meta)}% da meta</p>
    </Cartao>
  );
}

function PorCabeca({ pessoas }: { pessoas: NonNullable<QuadroVista["porCabeca"]> }) {
  return (
    <Cartao titulo="Recebido e MRR por cabeça · meta x realizado">
      <ul className="grid gap-4 sm:grid-cols-2">
        {pessoas.map((p) => (
          <li key={p.id} className="flex items-start gap-3">
            <Foto nome={p.nome} avatar={p.avatar} tamanho={44} />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="truncate text-sm font-medium text-stone-100">{p.nome}</p>
              <div>
                <div className="flex justify-between text-xs text-stone-400">
                  <span>Recebido</span>
                  <span className="tabular-nums text-stone-200">
                    {brl.format(p.recebido.realizado)} / {brl.format(p.recebido.meta)}
                  </span>
                </div>
                <Barra real={p.recebido.realizado} meta={p.recebido.meta} cor={p.recebido.realizado >= p.recebido.meta ? "bg-success" : "bg-gold"} />
              </div>
              <div>
                <div className="flex justify-between text-xs text-stone-400">
                  <span>MRR</span>
                  <span className="tabular-nums text-stone-200">
                    {brl.format(p.mrr.realizado)} / {brl.format(p.mrr.meta)}
                  </span>
                </div>
                <Barra real={p.mrr.realizado} meta={p.mrr.meta} cor={p.mrr.realizado >= p.mrr.meta ? "bg-success" : "bg-gold"} />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

function Quadro({ q }: { q: QuadroVista }) {
  return (
    <div className="space-y-4">
      <Compromisso linhas={q.compromisso} />
      {q.producao && <Producao p={q.producao} />}
      {q.contas && <Contas contas={q.contas} />}
      {q.porCabeca && <PorCabeca pessoas={q.porCabeca} />}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {q.tops.map((t) => (
          <Top key={t.titulo} top={t} />
        ))}
      </div>
    </div>
  );
}

export default function QuadrosVista({ quadros, falhas, hoje, fixo }: { quadros: QuadroVista[]; falhas: string[]; hoje: string; fixo: boolean }) {
  const router = useRouter();
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    if (fixo || quadros.length < 2) return;
    const t = setInterval(() => setIndice((i) => (i + 1) % quadros.length), SEGUNDOS_POR_QUADRO * 1000);
    return () => clearInterval(t);
  }, [fixo, quadros.length]);

  useEffect(() => {
    const t = setInterval(() => router.refresh(), SEGUNDOS_ATUALIZACAO * 1000);
    return () => clearInterval(t);
  }, [router]);

  const atual = quadros[Math.min(indice, Math.max(0, quadros.length - 1))];
  const dia = `${hoje.slice(8)}/${hoje.slice(5, 7)}`;

  return (
    <main className="min-h-screen bg-imperium-bg p-6 text-stone-100">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-stone-500">Gestão à vista · {dia}</p>
          <h1 className="font-display text-3xl text-gold-bright">{atual?.nome ?? "Gestão à vista"}</h1>
        </div>
        {quadros.length > 1 && (
          <nav className="flex gap-2">
            {quadros.map((q, i) => (
              <button
                key={q.slug}
                type="button"
                onClick={() => setIndice(i)}
                className={"rounded-full border px-3 py-1 text-xs " + (i === indice ? "border-gold bg-gold/15 text-gold-bright" : "border-imperium-line text-stone-400 hover:text-stone-200")}
              >
                {q.nome}
              </button>
            ))}
          </nav>
        )}
      </header>
      {falhas.length > 0 && <p className="mb-4 rounded border border-amber-400/40 p-2 text-sm text-amber-300">Não consegui ler: {falhas.join(", ")}. Os demais quadros estão atualizados.</p>}
      {atual ? <Quadro q={atual} /> : <p className="text-stone-500">Nenhum negócio disponível para você.</p>}
    </main>
  );
}
