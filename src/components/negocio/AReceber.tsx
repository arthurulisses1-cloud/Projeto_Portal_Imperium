// Valor que falta receber de uma venda: a liberação do Diretor e a visão de quem vai receber a comissão.
import type { ItemAReceber } from "@/lib/a-receber-mes";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
const mesAno = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const BOTAO = "rounded border px-3 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50";

export function LiberacaoAReceber({ itens, mes, mesLabel, mesFuturo, acao }: { itens: ItemAReceber[]; mes: string; mesLabel: string; mesFuturo: boolean; acao: (formData: FormData) => Promise<void> }) {
  if (itens.length === 0) return null;
  const aguardando = itens.filter((i) => !i.liberado_mes).length;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-display text-lg text-gold-bright">Falta receber de vendas anteriores</h2>
        <p className="text-sm text-stone-400">{aguardando} aguardando o pagamento do cliente · a comissão só entra quando você confirmar o recebimento.</p>
        {mesFuturo && <p className="text-xs text-stone-500">Mês que ainda não começou: lista só como previsão.</p>}
      </div>
      {itens.map((i) => {
        const total = i.valor_na_venda + i.valor;
        return (
          <div key={i.venda_id} className="rounded-lg border border-imperium-line bg-imperium-surface p-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="min-w-0 flex-1 text-sm font-semibold text-stone-100">
                {i.cliente ?? "—"}
                <span className="block text-[11px] font-normal text-stone-500">
                  {i.negocioNome} · venda de {mesAno(i.dataVenda)} · já entrou {moeda(i.valor_na_venda)} · faltam {moeda(i.valor)} (previsto {mesAno(i.mes_previsto)})
                </span>
              </span>
              <span className={`rounded border px-2 py-0.5 text-[11px] ${i.liberado_mes ? "border-success/50 text-success-bright" : "border-amber-400/50 text-amber-400"}`}>
                {i.liberado_mes ? "Recebido e liberado" : "Aguardando o cliente pagar"}
              </span>
            </div>
            <p className="mt-2 text-xs text-stone-400">{i.partes.map((p) => `${p.nome} ${moeda(p.valor)}`).join(" · ") || "Ninguém recebe"}</p>
            <p className={`mt-1 text-xs ${i.crmAtualizado ? "text-success-bright" : "text-amber-400"}`}>
              {i.crmAtualizado ? `Pipefácil já mostra ${moeda(i.valorNoCrm)}.` : `Depois de receber, registre no Pipefácil: mude o valor do negócio para ${moeda(total)} (hoje ${moeda(i.valorNoCrm)}).`}
            </p>
            <form action={acao} className="mt-2">
              <input type="hidden" name="venda_id" value={i.venda_id} />
              <input type="hidden" name="mes" value={mes} />
              <input type="hidden" name="operacao" value={i.liberado_mes ? "desfazer" : "liberar"} />
              <button
                type="submit"
                disabled={mesFuturo}
                className={`${BOTAO} ${i.liberado_mes ? "border-imperium-line text-stone-400 hover:text-stone-100" : "border-success/50 text-success-bright hover:bg-success/10"}`}
              >
                {i.liberado_mes ? "Desfazer" : `Recebi · liberar comissão em ${mesLabel}`}
              </button>
            </form>
          </div>
        );
      })}
    </section>
  );
}

/** O que a pessoa tem a receber, no mês, de vendas pagas em partes. */
export function MinhaParteAReceber({ itens, profileId }: { itens: ItemAReceber[]; profileId: string }) {
  const minhas = itens.flatMap((i) => {
    const partes = i.partes.filter((p) => p.profileId === profileId);
    return partes.length ? [{ ...i, minha: partes.reduce((s, p) => s + p.valor, 0) }] : [];
  });
  if (minhas.length === 0) return null;
  return (
    <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <p className="text-[10px] uppercase tracking-widest text-stone-500">Restante de vendas pagas em partes</p>
      <ul className="mt-2 divide-y divide-imperium-line/60 text-sm">
        {minhas.map((m) => (
          <li key={m.venda_id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <span className="min-w-0 flex-1 text-stone-200">
              {m.cliente ?? "—"}
              <span className="block text-[11px] text-stone-500">
                {m.negocioNome} · faltavam {moeda(m.valor)} · previsto {mesAno(m.mes_previsto)}
              </span>
            </span>
            <span className={`rounded border px-2 py-0.5 text-[11px] ${m.liberado_mes ? "border-success/50 text-success-bright" : "border-amber-400/50 text-amber-400"}`}>
              {m.liberado_mes ? "Liberada · você vai receber" : "Aguardando o cliente pagar"}
            </span>
            <span className={`w-28 text-right tabular-nums ${m.liberado_mes ? "text-stone-100" : "text-stone-500"}`}>{moeda(m.minha)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-stone-500">Só entra no seu total depois que o Diretor confirma que o cliente pagou.</p>
    </section>
  );
}
