"use client";

import { useState } from "react";
import type { TempoDoDia, TempoPorPessoaDia } from "@/lib/esforco-3c";

// Tempo logado no discador por dia (Esforço 3C): barras empilhadas com o tempo esperando o discador
// entregar ligação e o tempo falando. O pós-ligação (tela de qualificação) não entra. No topo, os
// agendamentos do Outbound do dia (contagem, em altura fixa).

const curta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const diaSemana = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
function tempo(s: number) {
  if (s <= 0) return "0min";
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${m}min`;
}

/** Rótulo curto nas barras: "2h31", "45m". */
function curto(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${m}m`;
}
/** Altura mínima (px do gráfico) de um trecho para caber o rótulo dentro. */
const CABE_ROTULO = 13;
/** Camada de agendamentos: altura fixa no topo da barra (é uma contagem, não segue a escala de horas). */
const CAPA = 16;
const COR_AGENDAMENTO = "#16A085";

const TODOS = "";

export function TempoLogadoDiario({ porPessoa, dias: todos, cor }: { porPessoa: TempoPorPessoaDia; dias: string[]; cor: string }) {
  const nomes = Object.keys(porPessoa).sort((a, b) => a.localeCompare(b, "pt-BR"));
  const [quem, setQuem] = useState(TODOS);
  const [foco, setFoco] = useState<string | null>(null);
  const escolhidos = quem && porPessoa[quem] ? [quem] : nomes;

  const doDia = (d: string): TempoDoDia & { pessoas: number } => {
    const t = { esperando: 0, falando: 0, agendamentos: 0, pessoas: 0 };
    for (const n of escolhidos) {
      const x = porPessoa[n]?.[d];
      if (!x) continue;
      t.esperando += x.esperando;
      t.falando += x.falando;
      t.agendamentos += x.agendamentos;
      if (x.esperando + x.falando > 0) t.pessoas++;
    }
    return t;
  };
  // Dias úteis, mais o sábado ou domingo com tempo logado ou agendamento.
  const dias = todos.filter((d) => ![0, 6].includes(diaSemana(d)) || nomes.some((n) => porPessoa[n][d]));
  const valores = dias.map((d) => ({ dia: d, ...doDia(d) }));
  const comTempo = valores.filter((v) => v.esperando + v.falando > 0);
  const total = comTempo.reduce((s, v) => ({ esperando: s.esperando + v.esperando, falando: s.falando + v.falando }), { esperando: 0, falando: 0 });
  // Média por pessoa por dia logado (cada pessoa em cada dia em que ficou no discador conta uma vez).
  const pessoasDia = comTempo.reduce((s, v) => s + v.pessoas, 0);
  const agendamentos = valores.reduce((s, v) => s + v.agendamentos, 0);
  const max = Math.max(1, ...valores.map((v) => v.esperando + v.falando));
  // Linhas de grade em horas inteiras.
  const passoH = Math.max(1, Math.ceil(max / 3600 / 4));
  const grade = Array.from({ length: Math.floor(max / 3600 / passoH) + 1 }, (_, i) => i * passoH * 3600).filter((s) => s <= max);
  const W = 900;
  const H = 260;
  const P = { e: 38, d: 6, t: 16, b: 30 };
  const largura = (W - P.e - P.d) / Math.max(1, valores.length);
  // As horas ocupam a altura menos a camada de agendamentos, que fica sempre acima.
  const y = (s: number) => P.t + CAPA + (1 - s / max) * (H - P.t - P.b - CAPA);
  const passoRotulo = Math.ceil(valores.length / 22);
  // Barras estreitas: rótulos menores, e os de dentro em pé.
  const fonte = largura >= 30 ? 10 : largura >= 22 ? 9 : 8;
  const emPe = largura < 22;
  const focado = foco ? valores.find((v) => v.dia === foco) : null;
  const corFalando = `rgb(${cor})`;
  const corEsperando = `rgb(${cor} / 0.35)`;

  return (
    <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-widest" style={{ color: `rgb(${cor})` }}>
            Tempo logado · histórico
          </p>
          <h2 className="font-display text-lg text-stone-100">Tempo logado no discador por dia</h2>
          <p className="mt-0.5 max-w-3xl text-[12px] text-stone-400">
            Cada barra é um dia: o tempo esperando o discador entregar uma ligação mais o tempo falando com o lead. Não conta o pós-ligação na tela de qualificação, a
            pausa nem o modo manual. No topo, em verde, as reuniões agendadas no dia pelos leads do Outbound do pré-vendas. {nomes.length > 1 && !quem ? "Com o time todo, a barra soma o tempo de todos os pré-vendas." : ""} Desde 01/11, sem o filtro de período.
          </p>
        </div>
        {nomes.length > 1 && (
          <label className="text-[11px] text-stone-400">
            Pré-vendas
            <select
              value={quem}
              onChange={(e) => setQuem(e.target.value)}
              className="ml-2 rounded border border-imperium-line bg-imperium-raised px-2 py-1 text-sm text-stone-100"
            >
              <option value={TODOS}>Time todo</option>
              {nomes.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {comTempo.length === 0 ? (
        <p className="mt-3 text-sm text-stone-500">Nenhum tempo logado no discador desde 01/11.</p>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-stone-300">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: corEsperando }} /> Esperando ligação
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: corFalando }} /> Falando
            </span>
            <span className="flex items-center gap-1.5" title="Reuniões agendadas no dia pelos leads do Outbound do pré-vendas (o mesmo realizado do Dashboard). A camada tem altura fixa: é uma contagem, não tempo.">
              <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: COR_AGENDAMENTO }} /> Agendamentos do Outbound{" "}
              <span className="text-stone-500">· {agendamentos} no total</span>
            </span>
            <span className="text-stone-500">
              Média por pré-vendas por dia logado: <span className="text-stone-200">{tempo(Math.round((total.esperando + total.falando) / Math.max(1, pessoasDia)))}</span> (esperando{" "}
              {tempo(Math.round(total.esperando / Math.max(1, pessoasDia)))} · falando {tempo(Math.round(total.falando / Math.max(1, pessoasDia)))})
            </span>
          </div>
          <p className="mt-1 h-4 text-[12px] tabular-nums text-stone-300">
            {focado ? (
              <>
                <span className="text-stone-100">
                  {curta(focado.dia)} ({SEMANA[diaSemana(focado.dia)]})
                </span>{" "}
                · logado {tempo(focado.esperando + focado.falando)} · esperando {tempo(focado.esperando)} · falando {tempo(focado.falando)} ·{" "}
                {focado.agendamentos === 1 ? "1 agendamento" : `${focado.agendamentos} agendamentos`}
                {escolhidos.length > 1 && focado.pessoas > 0 ? ` · ${focado.pessoas} pré-vendas` : ""}
              </>
            ) : (
              <span className="text-stone-500">Acima de cada barra, o tempo logado do dia; dentro, o tempo esperando, o tempo falando e, no topo, os agendamentos.</span>
            )}
          </p>
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 w-full" role="img" aria-label="Tempo logado no discador por dia, esperando e falando, e agendamentos do Outbound" onMouseLeave={() => setFoco(null)}>
            {grade.map((s) => (
              <g key={s}>
                <line x1={P.e} x2={W - P.d} y1={y(s)} y2={y(s)} stroke="currentColor" className="text-imperium-line" strokeWidth={1} />
                <text x={P.e - 6} y={y(s) + 3} textAnchor="end" className="fill-stone-500 text-[10px]">
                  {s / 3600}h
                </text>
              </g>
            ))}
            {valores.map((v, i) => {
              const x = P.e + i * largura;
              const b = Math.max(1, largura * 0.72);
              const xb = x + (largura - b) / 2;
              const yEsp = y(v.esperando);
              const yTot = y(v.esperando + v.falando);
              const yCapa = v.agendamentos > 0 ? yTot - CAPA : yTot;
              const ativo = foco === v.dia;
              return (
                <g key={v.dia} onMouseEnter={() => setFoco(v.dia)} opacity={foco && !ativo ? 0.55 : 1}>
                  <rect x={x} y={P.t} width={largura} height={H - P.t - P.b} fill="transparent" />
                  <rect x={xb} y={yEsp} width={b} height={y(0) - yEsp} fill={corEsperando} />
                  <rect x={xb} y={yTot} width={b} height={yEsp - yTot} fill={corFalando} />
                  {v.agendamentos > 0 && (
                    <>
                      <rect x={xb} y={yCapa} width={b} height={CAPA - 1} rx={2} fill={COR_AGENDAMENTO} />
                      <text x={x + largura / 2} y={yCapa + (CAPA - 1) / 2} textAnchor="middle" dominantBaseline="central" className="fill-white font-semibold" style={{ fontSize: fonte }}>
                        {v.agendamentos}
                      </text>
                    </>
                  )}
                  {v.esperando + v.falando > 0 && (
                    <text x={x + largura / 2} y={yCapa - 4} textAnchor="middle" className="fill-stone-200 font-semibold" style={{ fontSize: fonte }}>
                      {curto(v.esperando + v.falando)}
                    </text>
                  )}
                  {[
                    { s: v.esperando, topo: yEsp, base: y(0), claro: false },
                    { s: v.falando, topo: yTot, base: yEsp, claro: true },
                  ].map((t, k) =>
                    t.s > 0 && t.base - t.topo >= (emPe ? fonte * 3 : CABE_ROTULO) ? (
                      <text
                        key={k}
                        x={x + largura / 2}
                        y={(t.topo + t.base) / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                        transform={emPe ? `rotate(-90 ${x + largura / 2} ${(t.topo + t.base) / 2})` : undefined}
                        className={t.claro ? "fill-white" : "fill-stone-100"}
                        style={{ fontSize: fonte - 1 }}
                      >
                        {curto(t.s)}
                      </text>
                    ) : null,
                  )}
                  <title>{`${curta(v.dia)}: logado ${tempo(v.esperando + v.falando)} (esperando ${tempo(v.esperando)} · falando ${tempo(v.falando)}) · ${v.agendamentos} agendamento${v.agendamentos === 1 ? "" : "s"}`}</title>
                  {i % passoRotulo === 0 && (
                    <text x={x + largura / 2} y={H - 16} textAnchor="middle" className="fill-stone-500 text-[10px]">
                      {curta(v.dia)}
                    </text>
                  )}
                  {i % passoRotulo === 0 && (
                    <text x={x + largura / 2} y={H - 4} textAnchor="middle" className="fill-stone-600 text-[9px]">
                      {SEMANA[diaSemana(v.dia)]}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </>
      )}
    </section>
  );
}
