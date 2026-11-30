// Recorrência do mês: a visão de quem recebe (o que está previsto e se vai receber) e a validação do Diretor.
import type { ItemRecorrencia } from "@/lib/recorrencia-mes";
import type { StatusRecorrencia } from "@/lib/recorrencia-validacoes";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });

const SITUACAO: Record<StatusRecorrencia, { texto: string; classe: string }> = {
  pendente: { texto: "Aguardando validação", classe: "border-amber-400/50 text-amber-400" },
  confirmada: { texto: "Confirmada · você vai receber", classe: "border-success/50 text-success-bright" },
  nao_recebida: { texto: "Não recebida neste mês", classe: "border-imperium-line text-stone-500" },
  saiu: { texto: "Cliente saiu da base", classe: "border-wine/60 text-wine-bright" },
};

/** O que a pessoa tem de recorrência no mês, com a situação de cada cliente. */
export function MinhaRecorrencia({ itens, profileId, mesLabel, pagamento }: { itens: ItemRecorrencia[]; profileId: string; mesLabel: string; pagamento: string }) {
  const minhas = itens.flatMap((i) => {
    const parte = i.partes.find((p) => p.profileId === profileId);
    return parte ? [{ ...i, parte }] : [];
  });
  const soma = (s: StatusRecorrencia) => minhas.filter((m) => m.status === s).reduce((t, m) => t + m.parte.valor, 0);
  return (
    <section className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[10px] uppercase tracking-widest text-stone-500">Sua recorrência · {mesLabel}</p>
        {minhas.length > 0 && (
          <p className="text-xs text-stone-400">
            Confirmada <span className="font-semibold text-success-bright">{moeda(soma("confirmada"))}</span> · aguardando <span className="text-amber-400">{moeda(soma("pendente"))}</span>
          </p>
        )}
      </div>
      {minhas.length === 0 ? (
        <p className="mt-2 text-sm text-stone-500">Nenhuma recorrência prevista para você neste mês. Ela começa no mês seguinte ao da venda, quando o contrato gera recorrência.</p>
      ) : (
        <ul className="mt-2 divide-y divide-imperium-line/60 text-sm">
          {minhas.map((m) => (
            <li key={m.negocioId + m.chave} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
              <span className="min-w-0 flex-1 text-stone-200">
                {m.cliente}
                <span className="block text-[11px] text-stone-500">
                  {m.negocioNome} · {m.rotulo} · {m.parte.pct.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% de {moeda(m.base)}
                </span>
              </span>
              <span className={`rounded border px-2 py-0.5 text-[11px] ${SITUACAO[m.status].classe}`}>{SITUACAO[m.status].texto}</span>
              <span className={`w-28 text-right tabular-nums ${m.status === "confirmada" ? "text-stone-100" : "text-stone-500"}`}>{moeda(m.parte.valor)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[11px] text-stone-500">
        O Diretor confirma cliente por cliente no fechamento do mês. Só a recorrência confirmada entra no seu total, com pagamento em {pagamento}.
      </p>
    </section>
  );
}

const BOTAO = "rounded border px-3 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50";

/** Validação do Diretor: uma recorrência por vez. */
export function ValidacaoRecorrencias({ itens, mes, semTabela, mesFuturo, acao }: { itens: ItemRecorrencia[]; mes: string; semTabela: boolean; mesFuturo: boolean; acao: (formData: FormData) => Promise<void> }) {
  const pendentes = itens.filter((i) => i.status === "pendente").length;
  const confirmado = itens.filter((i) => i.status === "confirmada").reduce((t, i) => t + i.partes.reduce((s, p) => s + p.valor, 0), 0);
  const botao = (item: ItemRecorrencia, status: StatusRecorrencia, texto: string, classe: string) => (
    <form action={acao}>
      <input type="hidden" name="negocio_id" value={item.negocioId} />
      <input type="hidden" name="chave" value={item.chave} />
      <input type="hidden" name="mes" value={mes} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" disabled={semTabela || mesFuturo} className={`${BOTAO} ${classe}`}>
        {texto}
      </button>
    </form>
  );
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-display text-lg text-gold-bright">Recorrências do mês</h2>
        <p className="text-sm text-stone-400">
          Acrópole e Galácticos ·{" "}
          {itens.length === 0 ? "nenhuma recorrência prevista neste mês." : `${pendentes} para validar · ${moeda(confirmado)} liberado em comissões`}
        </p>
        {mesFuturo && itens.length > 0 && <p className="text-xs text-stone-500">Mês que ainda não começou: lista só como previsão.</p>}
      </div>
      {semTabela && (
        <p className="rounded border border-amber-400/40 bg-imperium-surface p-3 text-sm text-amber-300">Para validar, falta rodar a migration 0125 no banco.</p>
      )}
      {itens.map((i) => (
        <div key={i.negocioId + i.chave} className="rounded-lg border border-imperium-line bg-imperium-surface p-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="min-w-0 flex-1 text-sm font-semibold text-stone-100">
              {i.cliente}
              <span className="block text-[11px] font-normal text-stone-500">
                {i.negocioNome} · {i.rotulo} · base {moeda(i.base)}
              </span>
            </span>
            <span className={`rounded border px-2 py-0.5 text-[11px] ${SITUACAO[i.status].classe}`}>
              {i.status === "confirmada" ? "Confirmada" : SITUACAO[i.status].texto}
            </span>
          </div>
          <p className="mt-2 text-xs text-stone-400">{i.partes.map((p) => `${p.nome} ${moeda(p.valor)}`).join(" · ") || "Ninguém recebe"}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {i.status === "pendente" ? (
              <>
                {botao(i, "confirmada", "Na base e recebido · liberar", "border-success/50 text-success-bright hover:bg-success/10")}
                {botao(i, "nao_recebida", "Não recebido neste mês", "border-imperium-line text-stone-300 hover:text-stone-100")}
                {botao(i, "saiu", "Saiu da base", "border-wine/60 text-wine-bright hover:bg-wine/10")}
              </>
            ) : (
              botao(i, "pendente", "Desfazer", "border-imperium-line text-stone-400 hover:text-stone-100")
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
