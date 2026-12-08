import type { LinhaCanal, metasPorCanal } from "@/lib/metas-por-canal";

const reais = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Realizado, meta e % atingido em três células. */
function Trio({ real, meta }: { real: number; meta: number | null }) {
  return (
    <>
      <td className="border-l border-imperium-line/60 py-2 pl-3 text-right text-stone-100">{reais(real)}</td>
      <td className="py-2 pl-3 text-right text-stone-400">{meta === null ? "—" : reais(meta)}</td>
      <td className="py-2 pl-3 text-right text-xs text-stone-500">{meta ? `${Math.round((real / meta) * 100)}%` : ""}</td>
    </>
  );
}

export default function MetasPorCanal({
  quadro,
  nomes,
  mesLabel,
  extra,
}: {
  quadro: NonNullable<ReturnType<typeof metasPorCanal>>;
  nomes: Record<LinhaCanal["canal"], string>;
  mesLabel: string;
  /** Vorp Finance: recebido que aparece nos canais mas não conta para a meta. */
  extra?: number;
}) {
  const linha = (rotulo: string, l: Omit<LinhaCanal, "canal">, classe: string) => (
    <tr key={rotulo} className={classe}>
      <td className="py-2 pr-3 text-stone-200">{rotulo}</td>
      <td className="py-2 pr-3 text-right text-stone-100">
        {l.vendas}
        {l.metaVendas !== null && <span className="text-stone-500"> / {l.metaVendas.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</span>}
      </td>
      <Trio real={l.recebido} meta={l.metaRecebido} />
      {quadro.temMrr && <Trio real={l.mrr} meta={l.metaMrr} />}
    </tr>
  );
  const sub = (texto: string, borda = false) => <th className={`pb-1 pl-3 text-right font-normal ${borda ? "border-l border-imperium-line/60" : ""}`}>{texto}</th>;
  return (
    <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <p className="text-[10px] uppercase tracking-widest text-stone-500">Meta e realizado por canal · {mesLabel}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm tabular-nums">
          <thead className="text-[10px] uppercase tracking-wide text-stone-500">
            <tr>
              <th />
              <th />
              <th colSpan={3} className="border-l border-imperium-line/60 pb-1 text-center font-semibold">Recebido</th>
              {quadro.temMrr && <th colSpan={3} className="border-l border-imperium-line/60 pb-1 text-center font-semibold">MRR</th>}
            </tr>
            <tr>
              <th className="pb-1 text-left font-normal">Canal</th>
              <th className="pb-1 pr-3 text-right font-normal">Vendas / meta</th>
              {sub("Real.", true)}
              {sub("Meta")}
              {sub("%")}
              {quadro.temMrr && (
                <>
                  {sub("Real.", true)}
                  {sub("Meta")}
                  {sub("%")}
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-imperium-line/60">
            {quadro.linhas.map((l) => linha(nomes[l.canal], l, ""))}
            {linha("Total", quadro.total, "border-t-2 border-imperium-line font-semibold")}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-stone-500">
        A meta de cada canal é a meta do mês dividida pela fatia de vendas que o forecast espera dele.
        {extra ? ` O total inclui ${reais(extra)} do Extra, que não conta para a meta.` : ""}
      </p>
    </section>
  );
}
