import type { Contagem, ResumoPerdidos } from "@/lib/perdidos";

const num = (v: number) => v.toLocaleString("pt-BR");
const pct = (parte: number, todo: number) => (todo > 0 ? `${Math.round((parte / todo) * 100)}%` : "—");
const dataCurta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const rotuloSecao = "text-[10px] uppercase tracking-widest text-stone-500";

function Barras({ itens, total, cor }: { itens: Contagem[]; total: number; cor: string }) {
  const maior = itens[0]?.qtd || 1;
  return (
    <ul className="mt-2 space-y-1.5">
      {itens.map((i) => (
        <li key={i.rotulo} className="text-sm">
          <div className="flex items-baseline gap-2">
            <span className="min-w-0 flex-1 text-stone-200">{i.rotulo}</span>
            <span className="tabular-nums text-stone-100">{num(i.qtd)}</span>
            <span className="w-10 text-right text-xs tabular-nums text-stone-500">{pct(i.qtd, total)}</span>
          </div>
          <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-imperium-raised">
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, (i.qtd / maior) * 100)}%`, backgroundColor: `rgb(${cor} / 0.7)` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Estudo dos leads perdidos no mês: motivos primeiro; etapa, responsável e a lista ficam recolhidos. */
export default function PerdidosEstudo({
  resumo,
  titulo,
  mesLabel,
  atualizadoEm,
  cor,
}: {
  resumo: ResumoPerdidos | null;
  titulo: string;
  mesLabel: string;
  atualizadoEm: string | null;
  cor: string;
}) {
  const principais = resumo?.motivos.slice(0, 10) ?? [];
  const demais = resumo?.motivos.slice(10) ?? [];
  const recolhivel = "mt-3 border-t border-imperium-line pt-3";
  const chamada = "cursor-pointer select-none text-sm text-stone-300 hover:text-stone-100";
  return (
    <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className={rotuloSecao}>
          Perdidos no {titulo} · {mesLabel}
        </p>
        {resumo && atualizadoEm && (
          <p className="text-[11px] text-stone-500">
            Pipefácil · atualizado {new Date(atualizadoEm).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
      </div>

      {!resumo ? (
        <p className="mt-2 text-sm text-stone-500">Os motivos aparecem depois da próxima sincronização do Pipefácil.</p>
      ) : resumo.total === 0 ? (
        <p className="mt-2 text-sm text-stone-500">Nenhum lead perdido no mês.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-stone-400">
            <span className="text-lg font-semibold tabular-nums text-stone-100">{num(resumo.total)}</span> perdidos · motivo preenchido em {pct(resumo.comMotivo, resumo.total)}
          </p>
          <Barras itens={principais} total={resumo.total} cor={cor} />
          {demais.length > 0 && (
            <details className="mt-2">
              <summary className="cursor-pointer select-none text-xs text-stone-500 hover:text-stone-300">Outros {demais.length} motivos</summary>
              <Barras itens={demais} total={resumo.total} cor={cor} />
            </details>
          )}

          <details className={recolhivel}>
            <summary className={chamada}>Em que etapa se perde</summary>
            <ul className="mt-2 space-y-2 text-sm">
              {resumo.etapas.map((e) => (
                <li key={e.rotulo}>
                  <p className="text-stone-100">
                    {e.rotulo} · <span className="tabular-nums">{num(e.qtd)}</span> <span className="text-xs text-stone-500">({pct(e.qtd, resumo.total)})</span>
                  </p>
                  <p className="text-xs text-stone-400">{e.motivos.slice(0, 3).map((m) => `${m.rotulo} ${num(m.qtd)}`).join(" · ")}</p>
                </li>
              ))}
            </ul>
          </details>

          <details className={recolhivel}>
            <summary className={chamada}>Por responsável</summary>
            <ul className="mt-2 space-y-2 text-sm">
              {resumo.pessoas.map((p) => (
                <li key={p.rotulo}>
                  <p className="text-stone-100">
                    {p.rotulo} · <span className="tabular-nums">{num(p.qtd)}</span>
                    {p.semMotivo > 0 && <span className="ml-2 text-xs text-amber-400">{num(p.semMotivo)} sem motivo</span>}
                  </p>
                  <p className="text-xs text-stone-400">{p.motivos.slice(0, 3).map((m) => `${m.rotulo} ${num(m.qtd)}`).join(" · ")}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-stone-500">Responsável é quem estava com o lead na leitura, não necessariamente quem marcou a perda.</p>
          </details>

          <details className={recolhivel}>
            <summary className={chamada}>Lista dos leads</summary>
            <div className="mt-2 max-h-96 overflow-auto">
              <table className="w-full min-w-[640px] text-xs">
                <thead>
                  <tr className="text-left text-stone-500">
                    <th className="pb-1 pr-3 font-normal">Data</th>
                    <th className="pb-1 pr-3 font-normal">Lead</th>
                    <th className="pb-1 pr-3 font-normal">Motivo</th>
                    <th className="pb-1 pr-3 font-normal">Etapa antes</th>
                    <th className="pb-1 font-normal">Responsável</th>
                  </tr>
                </thead>
                <tbody>
                  {resumo.leads.map((l) => (
                    <tr key={l.id} className="border-t border-imperium-line/60 align-top text-stone-300">
                      <td className="whitespace-nowrap py-1 pr-3 tabular-nums text-stone-500">{dataCurta(l.perdidoEm)}</td>
                      <td className="py-1 pr-3 text-stone-100">{l.nome}</td>
                      <td className="py-1 pr-3">{l.motivo ?? <span className="text-stone-600">—</span>}</td>
                      <td className="py-1 pr-3">{l.etapaAntes ?? "—"}</td>
                      <td className="py-1">{l.responsavel ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </section>
  );
}
