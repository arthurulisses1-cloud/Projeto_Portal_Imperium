import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buscarNegociosVisiveis } from "@/lib/negocios";
import { VISAO_EXECUTIVA } from "@/lib/visao-executiva";
import { Table, Td, Th, Tr } from "@/components/ui/Table";
import { buscarLogDeVendas, filtrarLog, totaisDoLog, type VendaLog } from "@/lib/log-vendas";

export const dynamic = "force-dynamic";
// O Energy é lido na Sunne, que pode demorar quando não está em cache.
export const maxDuration = 60;

const MESES = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataCompleta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const nomeDoMes = (mes: string) => `${MESES[Number(mes.slice(5, 7))]} de ${mes.slice(0, 4)}`;
const campo = "mt-1 block rounded border border-imperium-line bg-imperium-surface px-2 py-1.5 text-sm text-stone-100";

function Linha({ v }: { v: VendaLog }) {
  return (
    <Tr className="align-top">
      <Td className="whitespace-nowrap pr-3 tabular-nums text-stone-400">{dataCompleta(v.data)}</Td>
      <Td className="pr-3">
        <p className="text-stone-100">{v.cliente}</p>
        {v.detalhes.length > 0 && <p className="mt-0.5 text-[11px] text-stone-500">{v.detalhes.join(" · ")}</p>}
        {v.alertas.map((a) => (
          <p key={a} className="mt-0.5 text-[11px] text-amber-400">
            {a}
          </p>
        ))}
        {v.nota && (
          <details className="mt-0.5 text-[11px] text-stone-400">
            <summary className="cursor-pointer select-none text-stone-500 hover:text-stone-300">ver anotação</summary>
            <p className="mt-0.5 max-w-sm">{v.nota}</p>
          </details>
        )}
      </Td>
      <Td className="pr-3 text-stone-300">{v.empresa}</Td>
      <Td className="pr-3 text-stone-300">{v.sdr ?? <span className="text-stone-600">—</span>}</Td>
      <Td className="pr-3 text-stone-300">
        {v.closers.length > 0 ? v.closers.map((c) => <p key={c}>{c}</p>) : <span className="text-stone-600">—</span>}
        {v.closers.length > 1 && <p className="text-[11px] text-stone-500">dupla</p>}
      </Td>
      <Td align="right" className="whitespace-nowrap pl-3 tabular-nums">
        <p className={v.base === "recebido" ? "font-semibold text-stone-100" : "text-stone-300"}>{moeda(v.valor)}</p>
        {v.base !== "recebido" && <p className="text-[11px] text-stone-500">{v.base === "estimado" ? "estimado" : "valor da operação"}</p>}
      </Td>
      <Td align="right" className="whitespace-nowrap pl-3 tabular-nums text-stone-300">
        {v.mrr === null ? <span className="text-stone-600">—</span> : moeda(v.mrr)}
      </Td>
    </Tr>
  );
}

/** Log de Vendas: venda a venda, de qualquer época. Diretor e analistas (cada um nos negócios que pode ver). */
export default async function LogVendasPage({ searchParams }: { searchParams: { empresa?: string; mes?: string; busca?: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: eu } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const diretor = eu?.role === "diretor";
  // A visão executiva também é conta de analista, mas fica de fora (o middleware já a bloqueia).
  if (!diretor && (eu?.role !== "analista" || VISAO_EXECUTIVA.has(user.id))) redirect("/");

  // Analista com vínculo vê só os negócios dele, como no restante do portal.
  const somente = diretor ? null : new Set((await buscarNegociosVisiveis(supabase, user.id, eu.role)).map((n) => n.slug));
  const { vendas, empresas, avisos } = await buscarLogDeVendas(createAdminClient(), { notasDaAuditoria: diretor, somente });
  const filtro = { negocio: searchParams.empresa || undefined, mes: searchParams.mes || undefined, busca: searchParams.busca || undefined };
  const filtradas = filtrarLog(vendas, filtro);
  const total = totaisDoLog(filtradas);
  const mesesComVenda = Array.from(new Set(vendas.map((v) => v.data.slice(0, 7)))).sort().reverse();
  const meses = Array.from(new Set(filtradas.map((v) => v.data.slice(0, 7))));
  const filtrando = !!(filtro.negocio || filtro.mes || filtro.busca);

  const resumo = (rotulo: string, valor: string) => (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-stone-500">{rotulo}</p>
      <p className="text-lg tabular-nums text-stone-100">{valor}</p>
    </div>
  );

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-6 py-8">
      <div>
        <h1 className="font-display text-2xl text-gold-bright">Log de Vendas</h1>
        <p className="mt-1 text-sm text-stone-400">Venda a venda, da mais recente para a mais antiga.</p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-stone-400">
          Empresa
          <select name="empresa" defaultValue={filtro.negocio ?? ""} className={campo}>
            <option value="">Todas</option>
            {empresas.map((e) => (
              <option key={e.slug} value={e.slug}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-400">
          Mês
          <select name="mes" defaultValue={filtro.mes ?? ""} className={campo}>
            <option value="">Todo o período</option>
            {mesesComVenda.map((m) => (
              <option key={m} value={m}>
                {nomeDoMes(m)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-stone-400">
          Cliente, pessoa ou produto
          <input name="busca" defaultValue={filtro.busca ?? ""} className={campo + " w-56"} />
        </label>
        <button type="submit" className="rounded border border-gold px-4 py-1.5 text-sm text-gold-bright hover:bg-gold/10">
          Filtrar
        </button>
        {filtrando && (
          <Link href="/log-vendas" className="py-1.5 text-sm text-stone-400 hover:text-stone-100">
            Limpar
          </Link>
        )}
      </form>

      {avisos.map((a) => (
        <p key={a} className="rounded border border-amber-400/40 bg-imperium-surface p-3 text-sm text-amber-300">
          {a}
        </p>
      ))}

      <div className="flex flex-wrap gap-x-10 gap-y-3 rounded-lg border border-imperium-line bg-imperium-surface p-4">
        {resumo("Vendas", String(total.quantidade))}
        {resumo("Recebido", moeda(total.recebido))}
        {total.estimado > 0 && resumo("Energy (estimado)", moeda(total.estimado))}
        {total.operacao > 0 && resumo("Matri (valor das operações)", moeda(total.operacao))}
        {resumo("MRR", moeda(total.mrr))}
      </div>

      {filtradas.length === 0 && <p className="text-sm text-stone-400">Nenhuma venda com esses filtros.</p>}

      {meses.map((mes) => {
        const doMes = filtradas.filter((v) => v.data.startsWith(mes));
        const t = totaisDoLog(doMes);
        return (
          <section key={mes} className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-lg text-gold-bright">{nomeDoMes(mes)}</h2>
              <p className="text-xs tabular-nums text-stone-400">
                {t.quantidade} {t.quantidade === 1 ? "venda" : "vendas"}
                {t.recebido > 0 && ` · recebido ${moeda(t.recebido)}`}
                {t.estimado > 0 && ` · Energy estimado ${moeda(t.estimado)}`}
                {t.operacao > 0 && ` · operações Matri ${moeda(t.operacao)}`}
              </p>
            </div>
            <Table minWidth="min-w-[760px]">
              <thead>
                <tr>
                  <Th>Data</Th>
                  <Th>Venda</Th>
                  <Th>Empresa</Th>
                  <Th>SDR</Th>
                  <Th>Closer</Th>
                  <Th align="right">Recebido</Th>
                  <Th align="right">MRR</Th>
                </tr>
              </thead>
              <tbody>
                {doMes.map((v) => (
                  <Linha key={`${v.negocio}-${v.id}`} v={v} />
                ))}
              </tbody>
            </Table>
          </section>
        );
      })}

      <p className="text-[11px] text-stone-500">
        O log mostra as vendas como estão hoje: correção no CRM altera a linha, e Ganho desfeito sai da lista na próxima sincronização. No Energy, o valor é a estimativa da parte da Vorp na primeira fatura. Na Matri, o valor é o do crédito da operação (a receita era só uma parte dele), por isso não entra no total recebido.
      </p>
    </main>
  );
}
