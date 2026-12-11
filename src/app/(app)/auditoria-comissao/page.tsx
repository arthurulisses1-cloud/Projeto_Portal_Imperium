import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hojeBR } from "@/lib/data-br";
import { buscarAuditoria, valoresEsperados, type CasoAuditoria } from "@/lib/auditoria-comissao";
import { buscarComissoesNegocios } from "@/lib/comissao-negocio";
import { recorrenciaDaVenda, somaMesesData } from "@/lib/sdr-negocio";
import { buscarRecorrenciasDoMes } from "@/lib/recorrencia-mes";
import { ValidacaoRecorrencias } from "@/components/negocio/Recorrencia";
import { buscarAReceber, type AReceber } from "@/lib/comissao-a-receber";
import { buscarItensAReceber } from "@/lib/a-receber-mes";
import { LiberacaoAReceber } from "@/components/negocio/AReceber";
import { liberarRestante, salvarRevisao } from "./actions";
import { validarRecorrencia } from "./recorrencia-actions";

export const dynamic = "force-dynamic";

const MESES = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const pad = (n: number) => String(n).padStart(2, "0");
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataCurta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const campo = "mt-1 w-full rounded border border-imperium-line bg-transparent px-2 py-1.5 text-sm text-stone-100";

type Parte = { profileId: string; nome: string; papel: string; total: number; ajustado: boolean; pago: boolean };

function Caso({ caso, partes, ajustes, hoje, semTabela, registro, semRestante }: { caso: CasoAuditoria; partes: Parte[]; ajustes: Map<string, number>; hoje: string; semTabela: boolean; registro: AReceber | undefined; semRestante: boolean }) {
  const proximoMes = somaMesesData(caso.data.slice(0, 7) + "-01", 1).slice(0, 7);
  const esperado = valoresEsperados(caso);
  const decisao = caso.revisao?.recorrencia ? { recorrencia: caso.revisao.recorrencia, inicio: caso.revisao.recorrencia_inicio } : null;
  const recorrencia = recorrenciaDaVenda({ ...caso, recebido: caso.valor, decisaoRecorrencia: decisao }, hoje, true);
  const dado = (rotulo: string, valor: string) => (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-stone-500">{rotulo}</p>
      <p className="text-sm tabular-nums text-stone-100">{valor}</p>
    </div>
  );
  return (
    <details open={!caso.resolvido} className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
      <summary className="flex cursor-pointer select-none flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm font-semibold text-stone-100">{caso.cliente}</span>
        <span className="text-xs text-stone-500">{dataCurta(caso.data)}</span>
        <span className="min-w-0 flex-1 text-xs text-amber-400">{caso.motivos.map((m) => m.titulo).join(" · ") || "Segue a regra hoje"}</span>
        <span className={`rounded border px-2 py-0.5 text-[11px] ${caso.resolvido ? "border-success/50 text-success-bright" : "border-amber-400/50 text-amber-400"}`}>
          {caso.resolvido ? "Resolvido" : "Pendente"}
        </span>
      </summary>

      {caso.mudou && (
        <p className="mt-3 rounded border border-amber-400/40 p-2 text-xs text-amber-300">
          Os dados mudaram no CRM depois da sua revisão. Confira de novo, inclusive os valores de comissão que você ajustou.
        </p>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {dado("Recebido", moeda(caso.valor))}
        {dado("Implantação", caso.implantacao === null ? "sem cobrança" : moeda(caso.implantacao))}
        {dado("MRR", caso.mrr === null ? "em branco" : moeda(caso.mrr))}
        {dado("Contrato", caso.tipoContrato ?? "em branco")}
        {esperado ? dado("Entrada / inteiro", `${moeda(esperado.entrada)} / ${moeda(esperado.inteiro)}`) : dado("Entrada / inteiro", "—")}
      </div>

      <ul className="mt-3 space-y-1 text-xs text-stone-400">
        {caso.motivos.map((m) => (
          <li key={m.codigo}>
            <strong className="text-stone-200">{m.titulo}.</strong> {m.detalhe}
          </li>
        ))}
        <li>
          Recorrência hoje: <span className="text-stone-200">{recorrencia.texto}</span>
        </li>
      </ul>

      <form action={salvarRevisao} className="mt-4 space-y-3 border-t border-imperium-line pt-3">
        <input type="hidden" name="venda_id" value={caso.vendaId} />
        <label className="block text-xs text-stone-400">
          O que aconteceu neste caso
          <textarea name="nota" rows={2} defaultValue={caso.revisao?.nota ?? ""} className={campo} />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-xs text-stone-400">
            Recorrência
            <select name="recorrencia" defaultValue={caso.revisao?.recorrencia ?? ""} className={campo + " bg-imperium-surface"}>
              <option value="">Seguir a regra do portal</option>
              <option value="gera">Gera recorrência</option>
              <option value="nao_gera">Não gera recorrência</option>
            </select>
          </label>
          <label className="block text-xs text-stone-400">
            Se gerar, a partir de
            <input type="month" name="recorrencia_inicio" defaultValue={caso.revisao?.recorrencia_inicio?.slice(0, 7) ?? ""} className={campo} />
          </label>
          <label className="block text-xs text-stone-400">
            Situação
            <select name="situacao" defaultValue={caso.resolvido ? "resolvido" : "pendente"} className={campo + " bg-imperium-surface"}>
              <option value="pendente">Pendente</option>
              <option value="resolvido">Resolvido</option>
            </select>
          </label>
        </div>

        {registro?.liberado_mes ? (
          <p className="text-xs text-success-bright">
            Restante de {moeda(registro.valor)} recebido e liberado em {registro.liberado_mes.slice(5, 7)}/{registro.liberado_mes.slice(0, 4)}. Para corrigir, desfaça a liberação nesse mês.
          </p>
        ) : (
          !semRestante && (
            <fieldset className="rounded border border-imperium-line/60 p-3">
              <legend className="px-1 text-xs text-stone-300">Ainda falta receber desta venda?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs text-stone-400">
                  Quanto ainda vai entrar (R$)
                  <input name="falta_valor" inputMode="decimal" placeholder="em branco = nada" defaultValue={registro ? registro.valor.toFixed(2).replace(".", ",") : ""} className={campo} />
                </label>
                <label className="block text-xs text-stone-400">
                  Previsto para
                  <input type="month" name="falta_mes" min={proximoMes} defaultValue={registro?.mes_previsto.slice(0, 7) ?? proximoMes} className={campo} />
                </label>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                A comissão deste mês fica sobre {moeda(registro?.valor_na_venda ?? caso.valor)}, mesmo que o valor mude no CRM. Salve aqui <strong>antes</strong> de somar o restante no Pipefácil. No mês
                previsto, confirme o recebimento para liberar a comissão do restante.
              </p>
            </fieldset>
          )
        )}

        {partes.length > 0 && (
          <div>
            <p className="text-xs text-stone-400">Comissão desta venda. Preencha só para trocar o valor de alguém; em branco, vale o cálculo do portal.</p>
            <ul className="mt-1 divide-y divide-imperium-line/60">
              {partes.map((p) => (
                <li key={p.profileId} className="flex flex-wrap items-center gap-3 py-1.5 text-sm">
                  <span className="min-w-0 flex-1 text-stone-200">
                    {p.nome}
                    {p.pago && <span className="ml-2 text-[11px] text-success-bright">já pago</span>}
                  </span>
                  <span className="tabular-nums text-stone-300">
                    {moeda(p.total)}
                    {p.ajustado && <span className="ml-1 text-[11px] text-amber-400">ajustado</span>}
                  </span>
                  <input type="hidden" name="pessoa" value={p.profileId} />
                  <input type="hidden" name={"papel_" + p.profileId} value={p.papel} />
                  <input
                    name={"ajuste_" + p.profileId}
                    inputMode="decimal"
                    placeholder="novo valor"
                    aria-label={"Novo valor de comissão de " + p.nome}
                    defaultValue={ajustes.has(p.profileId) ? ajustes.get(p.profileId)!.toFixed(2).replace(".", ",") : ""}
                    className="w-32 rounded border border-imperium-line bg-transparent px-2 py-1 text-right text-sm text-stone-100"
                  />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={semTabela} className="rounded border border-gold px-4 py-1.5 text-sm text-gold-bright hover:bg-gold/10 disabled:cursor-not-allowed disabled:opacity-50">
            Salvar revisão
          </button>
          <span className="text-[11px] text-stone-500">Erro em implantação, MRR, contrato ou valor recebido se corrige no CRM: a sincronização substitui esses campos.</span>
        </div>
      </form>
    </details>
  );
}

/** Auditoria de comissão do Match Sales: as vendas do mês que fogem da regra básica, para explicar e corrigir. Só o Diretor. */
export default async function AuditoriaComissaoPage(props: { searchParams: Promise<{ mes?: string }> }) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: eu } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (eu?.role !== "diretor") redirect("/");

  const hoje = hojeBR();
  const m = /^(\d{4})-(\d{2})$/.exec(searchParams.mes ?? "");
  const ano = m ? Number(m[1]) : Number(hoje.slice(0, 4));
  const mes = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? Number(m[2]) : Number(hoje.slice(5, 7));
  const ant = mes === 1 ? { ano: ano - 1, mes: 12 } : { ano, mes: mes - 1 };
  const seg = mes === 12 ? { ano: ano + 1, mes: 1 } : { ano, mes: mes + 1 };

  const admin = createAdminClient();
  const { data: match } = await admin.from("negocios").select("id").eq("slug", "matchsales").single();
  const [{ casos, semTabela }, comissoes, recorrencias, restantes, itensRestantes] = await Promise.all([
    buscarAuditoria(admin, match!.id as string, ano, mes),
    buscarComissoesNegocios(supabase, ano, mes, ["matchsales"]),
    buscarRecorrenciasDoMes(admin, ano, mes),
    buscarAReceber(admin),
    buscarItensAReceber(admin, `${ano}-${pad(mes)}`),
  ]);

  const idsCasos = casos.map((c) => c.vendaId);
  const { data: ajustesBrutos } = idsCasos.length
    ? await supabase.from("comissao_ajustes").select("venda_id, profile_id, valor").in("venda_id", idsCasos).not("valor", "is", null)
    : { data: [] };
  const ajustesPor = new Map<string, Map<string, number>>();
  for (const a of ajustesBrutos ?? []) {
    const daVenda = ajustesPor.get(a.venda_id as string) ?? new Map<string, number>();
    daVenda.set(a.profile_id as string, Number(a.valor));
    ajustesPor.set(a.venda_id as string, daVenda);
  }

  const partesDa = (vendaId: string): Parte[] =>
    (comissoes[0]?.pessoas ?? [])
      .map((p) => {
        const itens = p.itens.filter((i) => i.vendaId === vendaId);
        return {
          profileId: p.id,
          nome: p.nome,
          papel: itens[0]?.papel ?? "",
          total: itens.reduce((s, i) => s + i.valor, 0),
          ajustado: itens.some((i) => i.ajustado),
          pago: itens.some((i) => !!i.pagoEm),
          itens: itens.length,
        };
      })
      .filter((p) => p.itens > 0)
      .sort((a, b) => b.total - a.total);

  const pendentes = casos.filter((c) => !c.resolvido).length;

  return (
    <main className="mx-auto max-w-4xl space-y-4 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Auditoria de comissão</h1>
          <p className="mt-1 text-sm text-stone-400">
            {MESES[mes]} de {ano} · recorrências do mês (Acrópole e Galácticos) e vendas dos Galácticos que não são a implantação + 1ª mensalidade nem o contrato inteiro, ou têm informação em aberto.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/auditoria-comissao?mes=${ant.ano}-${pad(ant.mes)}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            ← {MESES[ant.mes]}
          </Link>
          <Link href={`/auditoria-comissao?mes=${seg.ano}-${pad(seg.mes)}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            {MESES[seg.mes]} →
          </Link>
        </div>
      </div>

      {semTabela && (
        <p className="rounded border border-amber-400/40 bg-imperium-surface p-3 text-sm text-amber-300">
          Os casos já aparecem, mas ainda não dá para salvar a revisão: falta rodar a migration 0124 no banco.
        </p>
      )}

      {restantes.semTabela && (
        <p className="rounded border border-amber-400/40 bg-imperium-surface p-3 text-sm text-amber-300">Para registrar o que ainda falta receber de uma venda, falta rodar a migration 0126 no banco.</p>
      )}

      <LiberacaoAReceber itens={itensRestantes.itens} mes={`${ano}-${pad(mes)}`} mesLabel={MESES[mes]} mesFuturo={`${ano}-${pad(mes)}` > hoje.slice(0, 7)} acao={liberarRestante} />

      <ValidacaoRecorrencias itens={recorrencias.itens} mes={`${ano}-${pad(mes)}`} semTabela={recorrencias.semTabela} mesFuturo={`${ano}-${pad(mes)}` > hoje.slice(0, 7)} acao={validarRecorrencia} />

      <h2 className="font-display text-lg text-gold-bright">Vendas fora da regra · Galácticos</h2>
      <p className="text-sm text-stone-300">
        {casos.length === 0 ? "Nenhum caso para revisar neste mês." : `${pendentes} ${pendentes === 1 ? "pendente" : "pendentes"} · ${casos.length - pendentes} resolvidos`}
      </p>

      {casos.map((c) => (
        <Caso key={c.vendaId} caso={c} partes={partesDa(c.vendaId)} ajustes={ajustesPor.get(c.vendaId) ?? new Map()} hoje={hoje} semTabela={semTabela} registro={restantes.lista.find((r) => r.venda_id === c.vendaId)} semRestante={restantes.semTabela} />
      ))}
    </main>
  );
}
