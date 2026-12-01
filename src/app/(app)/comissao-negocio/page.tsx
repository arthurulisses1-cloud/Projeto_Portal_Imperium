import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ExplicacaoComissaoFinance from "@/components/negocio/ExplicacaoComissaoFinance";
import { getViewerContext } from "@/lib/preview";
import { hojeBR } from "@/lib/data-br";
import { COOKIE_NEGOCIO, NEGOCIO_COR, buscarNegociosVisiveis, negocioEmFoco, nomeEquipe, veConsolidado } from "@/lib/negocios";
import { buscarComissoesNegocios, semComissaoDoDiretor, MATCH_COMISSAO_10_SEMPRE, percentuais, type ComissaoNegocio, type PapelComissao } from "@/lib/comissao-negocio";
import { buscarCarteira, buscarCarteiraGestao, buscarPainelSdr, temRqa, vinculoPreVendas } from "@/lib/sdr-negocio";
import { ExplicacaoComissaoCloserVorp, ExplicacaoComissaoMatch, ExplicacaoComissaoVorp, CarteiraRecorrencia, PainelComissaoSdr, pctNegocio } from "@/components/negocio/ComissaoSdr";
import { vinculoCloser } from "@/lib/closer-negocio";
import { buscarComissaoEnergia, vinculoEnergia } from "@/lib/energy-time";
import { ComissaoEnergiaDiretor, ComissaoEnergiaExecutivo, ComissaoEnergiaHead } from "@/components/negocio/ComissaoEnergia";
import { createAdminClient } from "@/lib/supabase/admin";
import { buscarMeuFixo } from "@/lib/dre-negocios";
import { buscarAuditoria } from "@/lib/auditoria-comissao";
import { buscarRecorrenciasDoMes, NEGOCIOS_COM_RECORRENCIA, type ItemRecorrencia } from "@/lib/recorrencia-mes";
import { MinhaRecorrencia } from "@/components/negocio/Recorrencia";
import { buscarItensAReceber, type ItemAReceber } from "@/lib/a-receber-mes";
import { MinhaParteAReceber } from "@/components/negocio/AReceber";
import ResumoMesPessoal from "@/components/negocio/ResumoMesPessoal";
import { contasFinance, origemFinance } from "@/lib/composicao-finance";

export const dynamic = "force-dynamic";

const MESES = ["", "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const PAPEL: Record<PapelComissao, string> = { closer: "Fechamento", sdr: "SDR", bdr: "BDR", head: "Gestão (Head)", diretor: "Gestão (Diretor)" };

function moeda(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 2 });
}
function dataCurta(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}
function dataBR(iso: string) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export default async function ComissaoNegocioPage({ searchParams }: { searchParams: { negocio?: string; mes?: string } }) {
  const supabase = await createClient();
  // Pessoa "vista": respeita o "Ver como" do Diretor; só vê os negócios em que a pessoa está.
  const viewer = await getViewerContext(supabase);
  if (!viewer) redirect("/login");
  const user = { id: viewer.effectiveId };
  const eu = { role: viewer.effectiveRole };

  const visiveis = (await buscarNegociosVisiveis(supabase, user.id, eu.role)).filter((n) => n.status === "ativo");
  if (visiveis.length === 0) {
    return (
      <main className="mx-auto max-w-lg px-6 py-16 text-center">
        <h1 className="font-display text-xl text-gold-bright">Sem negócio vinculado</h1>
        <p className="mt-2 text-sm text-stone-400">Você ainda não está em nenhum negócio ativo.</p>
      </main>
    );
  }

  const hoje = hojeBR();
  const m = /^(\d{4})-(\d{2})$/.exec(searchParams.mes ?? "");
  const ano = m ? Number(m[1]) : Number(hoje.slice(0, 4));
  const mes = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 ? Number(m[2]) : Number(hoje.slice(5, 7));

  // Fechamentos até outubro/2026 (inclusive) seguem o modelo antigo de comissão.
  if (ano * 100 + mes < 202611) redirect(`/comissao?ano=${ano}&mes=${mes}`);

  const foco = negocioEmFoco(searchParams.negocio ?? cookies().get(COOKIE_NEGOCIO)?.value, visiveis);
  const escolhidos = foco ? [foco] : visiveis;
  const dadosProprios = await buscarComissoesNegocios(supabase, ano, mes, escolhidos.map((n) => n.slug));

  // Venda de outra BU em que a pessoa participou (ex.: consultor de outro negócio que fechou ou indicou
  // uma venda do Vorp Finance): aparece como valor a receber daquela equipe, só as linhas dela.
  let dadosExternos: ComissaoNegocio[] = [];
  if (!veConsolidado(eu.role)) {
    const visiveisSlugs = new Set(visiveis.map((n) => n.slug));
    const { data: outros } = await supabase.from("negocios").select("slug").eq("status", "ativo");
    const slugsOutros = (outros ?? []).map((o) => o.slug as string).filter((s) => !visiveisSlugs.has(s));
    if (slugsOutros.length > 0) {
      dadosExternos = (await buscarComissoesNegocios(supabase, ano, mes, slugsOutros)).filter((d) => d.pessoas.some((p) => p.id === user.id));
    }
  }
  // Diretor vê tudo; Head vê o negócio que chefia; os demais só as próprias linhas. Fora o Diretor, ninguém recebe a
  // comissão dele, nem somada nos totais.
  const ehDiretor = eu.role === "diretor";
  const todos = [...dadosProprios, ...dadosExternos];
  const dados = ehDiretor ? todos : semComissaoDoDiretor(todos);
  const headDe = new Set(visiveis.filter((n) => n.cargo === "head" && !ehDiretor).map((n) => n.slug));
  // O Diretor vê só o que ele recebe e de onde vem (não as comissões dos outros).
  const veTudo = (d: ComissaoNegocio) => headDe.has(d.slug);

  const ant = mes === 1 ? `${ano - 1}-12` : `${ano}-${String(mes - 1).padStart(2, "0")}`;
  const seg = mes === 12 ? `${ano + 1}-01` : `${ano}-${String(mes + 1).padStart(2, "0")}`;
  const sufixo = foco ? `&negocio=${foco.slug}` : "";
  const totalGeral = dados.filter(veTudo).reduce((s, d) => s + d.totalComissao, 0);

  // A explicação do Finance só aparece para quem tem comissão do Finance na tela (ou vê o Finance inteiro).
  // Quem é de outra equipe (ex.: SDR/closer da Acrópole que participou de uma venda do Finance) vê só o valor a receber.
  const doFinance = visiveis.some((n) => n.slug === "vorp-finance");
  const mostraFinance =
    (ehDiretor || doFinance) && dados.some((d) => d.slug === "vorp-finance" && (veTudo(d) || d.pessoas.some((p) => p.id === user.id)));

  let energiaExecutivoTotal: number | null = null;

  // Recorrência do mês: a prevista aparece com a situação; só a confirmada pelo Diretor entra nos totais.
  let recorrencias: ItemRecorrencia[] = [];
  try {
    recorrencias = await buscarRecorrenciasDoMes(createAdminClient(), ano, mes).then((r) => r.itens);
  } catch (e) {
    console.error("Recorrências do mês indisponíveis", e);
  }
  let restantes: ItemAReceber[] = [];
  try {
    restantes = (await buscarItensAReceber(createAdminClient(), `${ano}-${String(mes).padStart(2, "0")}`)).itens;
  } catch (e) {
    console.error("Valores a receber indisponíveis", e);
  }
  const restantesPendentes = restantes.filter((i) => !i.liberado_mes).length;
  const minhaParte = (slugs: string[], status: "confirmada" | "pendente") =>
    recorrencias.filter((i) => slugs.includes(i.slug) && i.status === status).reduce((s, i) => s + (i.partes.find((p) => p.profileId === user.id)?.valor ?? 0), 0);
  // Confirmada vem do mesmo cálculo da comissão; aguardando, da lista do mês.
  const confirmadaEm = (slugs: string[]) =>
    dados.filter((d) => slugs.includes(d.slug)).reduce((s, d) => s + (d.pessoas.find((p) => p.id === user.id)?.itens.filter((i) => i.tipo === "recorrencia").reduce((t, i) => t + i.valor, 0) ?? 0), 0);
  const slugsNaTela = dados.map((d) => d.slug);
  const comRecorrencia = slugsNaTela.filter((s) => NEGOCIOS_COM_RECORRENCIA.includes(s));
  const recorrenciaConfirmada = confirmadaEm(slugsNaTela);
  const recorrenciaAguardando = minhaParte(slugsNaTela, "pendente");
  const resumoRecorrencia = (slug: string) => ({ confirmada: confirmadaEm([slug]), aguardando: minhaParte([slug], "pendente") });

  // SDR da Acrópole: regras da Acrópole, RQA do mês, comissão de venda padrão e carteira de recorrência.
  const preVendas = ehDiretor ? null : await vinculoPreVendas(supabase, user.id);
  let blocoSdr: React.ReactNode = null;
  if (preVendas && (!foco || foco.slug === preVendas.slug)) {
    const admin = createAdminClient();
    const [painel, carteira] = await Promise.all([
      buscarPainelSdr(admin, preVendas, { id: user.id, nome: viewer.effectiveNome }, { ano, mes, hoje }),
      buscarCarteira(admin, preVendas.id, user.id, hoje, pctNegocio(preVendas.slug), preVendas.slug === "vorp" ? "vorp" : preVendas.slug === "matchsales", MATCH_COMISSAO_10_SEMPRE.includes(viewer.effectiveNome)),
    ]);
    const comissaoVendas = dados.find((d) => d.slug === preVendas.slug)?.pessoas.find((p) => p.id === user.id)?.total ?? 0;
    blocoSdr = (
      <>
        {preVendas.slug === "vorp" ? <ExplicacaoComissaoVorp /> : <ExplicacaoComissaoMatch papel="bdr" />}
        <PainelComissaoSdr
          reunioes={painel.reunioes}
          comissaoVendas={comissaoVendas - confirmadaEm([preVendas.slug])}
          recorrencia={resumoRecorrencia(preVendas.slug)}
          carteira={carteira}
          atualizadoEm={painel.atualizadoEm}
          temRqa={temRqa(preVendas.slug)}
          itens={dados.find((d) => d.slug === preVendas.slug)?.pessoas.find((p) => p.id === user.id)?.itens ?? []}
          hoje={hoje}
          detectarPrepago={preVendas.slug === "vorp" ? "vorp" : preVendas.slug === "matchsales"}
        />
      </>
    );
  }

  // Closer da Acrópole: regras de closer da Acrópole, comissão de venda padrão e carteira de recorrência.
  const closerVorp = ehDiretor ? null : await vinculoCloser(supabase, user.id);
  if (!blocoSdr && closerVorp && (!foco || foco.slug === closerVorp.slug)) {
    const carteira = await buscarCarteira(createAdminClient(), closerVorp.id, user.id, hoje, pctNegocio(closerVorp.slug), closerVorp.slug === "vorp" ? "vorp" : closerVorp.slug === "matchsales", closerVorp.slug === "matchsales" && MATCH_COMISSAO_10_SEMPRE.includes(viewer.effectiveNome));
    const comissaoVendas = dados.find((d) => d.slug === closerVorp.slug)?.pessoas.find((p) => p.id === user.id)?.total ?? 0;
    blocoSdr = (
      <>
        {closerVorp.slug === "vorp" ? <ExplicacaoComissaoCloserVorp /> : <ExplicacaoComissaoMatch papel="executivo" />}
        <PainelComissaoSdr
          papel="closer"
          reunioes={null}
          comissaoVendas={comissaoVendas - confirmadaEm([closerVorp.slug])}
          recorrencia={resumoRecorrencia(closerVorp.slug)}
          carteira={carteira}
          atualizadoEm={null}
          itens={dados.find((d) => d.slug === closerVorp.slug)?.pessoas.find((p) => p.id === user.id)?.itens ?? []}
          hoje={hoje}
          detectarPrepago={closerVorp.slug === "vorp" ? "vorp" : closerVorp.slug === "matchsales"}
        />
      </>
    );
  }

  // Head do Match Sales: carteira de recorrência do time (gestão) e, onde ele é da dupla, o fechamento também.
  let blocoGestaoMatch: React.ReactNode = null;
  const headMatch = ehDiretor ? null : visiveis.find((n) => n.cargo === "head" && n.slug === "matchsales");
  const matchDoDiretor = ehDiretor ? visiveis.find((n) => n.slug === "matchsales") : undefined;
  if (matchDoDiretor && (!foco || foco.slug === "matchsales")) {
    // Diretor: a parte dele na recorrência do Match (gestão de 2% nos contratos em que o Davi fechou sozinho, 1% nos de dupla com ele).
    const admin = createAdminClient();
    const { data: chefe } = await admin.from("profile_negocios").select("profile_id").eq("negocio_id", matchDoDiretor.id).eq("cargo", "head").limit(1).maybeSingle();
    if (chefe?.profile_id) {
      const gestaoPct = percentuais("matchsales", { id: "", valor: 0, canal: "outbound", closerId: "x", closerCargo: "executivo", indicadorId: null })?.head ?? 2;
      const carteiraDiretor = await buscarCarteiraGestao(admin, matchDoDiretor.id, chefe.profile_id as string, hoje, pctNegocio("matchsales"), gestaoPct, true, true);
      blocoGestaoMatch = <CarteiraRecorrencia carteira={carteiraDiretor} titulo="Minha carteira · recorrência · Galácticos (gestão)" />;
    }
  }
  if (headMatch && (!foco || foco.slug === "matchsales")) {
    const gestaoPct = percentuais("matchsales", { id: "", valor: 0, canal: "outbound", closerId: "x", closerCargo: "executivo", indicadorId: null })?.head ?? 2;
    const carteiraGestao = await buscarCarteiraGestao(createAdminClient(), headMatch.id, user.id, hoje, pctNegocio("matchsales"), gestaoPct, true);
    blocoGestaoMatch = <CarteiraRecorrencia carteira={carteiraGestao} titulo="Carteira do time · recorrência" />;
  }

  // Diretor: aviso dos casos do Match que esperam revisão neste mês.
  let casosPendentes = 0;
  if (matchDoDiretor && (!foco || foco.slug === "matchsales")) {
    try {
      casosPendentes = (await buscarAuditoria(createAdminClient(), matchDoDiretor.id, ano, mes)).casos.filter((c) => !c.resolvido).length;
    } catch (e) {
      console.error("Auditoria de comissão indisponível", e);
    }
  }

  // Maximus Energy: comissão da primeira fatura de cada conta ganha na Sunne (o executivo vê só as dele; Head e Diretor, o time).
  let blocoEnergia: React.ReactNode = null;
  let energiaDoHead: number | null = null; // comissão do Head do Energy (individual + time), para o total do mês
  const vEnergia = ehDiretor ? null : await vinculoEnergia(supabase, user.id);
  if ((vEnergia || ehDiretor) && (!foco || foco.slug === "vorp-energy")) {
    try {
      const ce = await buscarComissaoEnergia(createAdminClient(), { ano, mes });
      if (ehDiretor) {
        blocoEnergia = <ComissaoEnergiaDiretor dados={ce} />;
        energiaDoHead = ce.diretorTotal + (ce.pessoas.find((p) => p.id === user.id)?.total ?? 0);
      } else if (vEnergia?.cargo === "head") {
        // O Head não vê o que cada executivo ganha: só as vendas individuais dele e a comissão sobre o time.
        blocoEnergia = <ComissaoEnergiaHead dados={ce} headId={user.id} />;
        energiaDoHead = (ce.pessoas.find((p) => p.id === user.id)?.total ?? 0) + ce.headTotal;
      } else {
        energiaExecutivoTotal = ce.pessoas.find((p) => p.id === user.id)?.total ?? 0;
        blocoEnergia = <ComissaoEnergiaExecutivo pessoa={ce.pessoas.find((p) => p.id === user.id) ?? null} pct={ce.pct.executivo} />;
      }
    } catch (e) {
      console.error("Comissão do Energy falhou", e);
    }
  }

  // Total pessoal do Head do Energy: Sunne (individual + time) somado ao que ele tem em outros negócios.
  const outrasComissoes = dados
    .filter((d) => d.slug !== "vorp-energy")
    .map((d) => ({ slug: d.slug, nome: d.equipeNome || d.nome, total: d.pessoas.find((p) => p.id === user.id)?.total ?? 0 }))
    .filter((o) => o.total > 0);
  const totalPessoal = (energiaDoHead ?? 0) + outrasComissoes.reduce((s, o) => s + o.total, 0);
  const jaPago = dados.reduce((s, d) => s + (d.pessoas.find((p) => p.id === user.id)?.pago ?? 0), 0);
  // "Seu mês" (fixo + variável) para quem não é o Diretor.
  const meuFixo = ehDiretor ? null : await buscarMeuFixo(createAdminClient(), user.id, ano, mes);
  const vendasMesPessoal = (energiaDoHead ?? energiaExecutivoTotal ?? 0) + outrasComissoes.reduce((s, o) => s + o.total, 0);

  return (
    <main className="mx-auto max-w-4xl space-y-5 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl text-gold-bright">Comissão do mês</h1>
          <p className="mt-1 text-sm text-stone-400">
            {MESES[mes]} de {ano} · calculada sobre o valor recebido de cada venda · pagamento no dia 15 do mês seguinte.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/comissao-negocio?mes=${ant}${sufixo}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            ← {MESES[mes === 1 ? 12 : mes - 1]}
          </Link>
          <Link href={`/comissao-negocio?mes=${seg}${sufixo}`} className="rounded border border-imperium-line px-3 py-1 text-stone-300 hover:text-stone-100">
            {MESES[mes === 12 ? 1 : mes + 1]} →
          </Link>
        </div>
      </div>

      {meuFixo && (
        <ResumoMesPessoal mesLabel={MESES[mes] + " de " + ano} fixo={meuFixo} vendas={vendasMesPessoal - recorrenciaConfirmada} recorrencia={recorrenciaConfirmada} recorrenciaAguardando={recorrenciaAguardando} jaPago={jaPago} />
      )}

      {ehDiretor && (
        <div className="rounded-lg border border-gold/40 bg-imperium-surface p-4">
          <p className="text-[10px] uppercase tracking-widest text-stone-500">Sua comissão total em {MESES[mes]} · a pagar em {dataBR(dados[0]?.pagamento ?? seg + "-15")}</p>
          <p className="mt-1 text-2xl font-semibold text-gold-bright">{moeda(totalPessoal)}</p>
          {jaPago > 0 && (
            <p className="text-xs text-stone-500">
              Já recebido antecipadamente: {moeda(jaPago)} · a receber: <span className="text-stone-300">{moeda(totalPessoal - jaPago)}</span>
            </p>
          )}
          {(recorrenciaConfirmada > 0 || recorrenciaAguardando > 0) && (
            <p className="text-xs text-stone-500">
              Vendas {moeda(totalPessoal - recorrenciaConfirmada)} · recorrência confirmada {moeda(recorrenciaConfirmada)}
              {recorrenciaAguardando > 0 && <span className="text-amber-400"> · {moeda(recorrenciaAguardando)} aguardando validação (fora do total)</span>}
            </p>
          )}
          <ul className="mt-2 divide-y divide-imperium-line text-sm">
            {energiaDoHead !== null && (
              <li className="flex justify-between py-1">
                <span className="text-stone-300">Maximus Energy (Sunne)</span>
                <span className="text-stone-100">{moeda(energiaDoHead)}</span>
              </li>
            )}
            {outrasComissoes.map((o) => (
              <li key={o.slug} className="flex justify-between py-1">
                <span className="text-stone-300">{o.nome}</span>
                <span className="text-stone-100">{moeda(o.total)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {ehDiretor && recorrencias.some((i) => i.status === "pendente") && (!foco || NEGOCIOS_COM_RECORRENCIA.includes(foco.slug)) && (
        <Link href={`/auditoria-comissao?mes=${ano}-${String(mes).padStart(2, "0")}`} className="block rounded-lg border border-amber-400/50 bg-imperium-surface p-3 text-sm text-amber-300 hover:border-amber-400">
          {recorrencias.filter((i) => i.status === "pendente").length} recorrências esperam sua validação neste mês →
        </Link>
      )}

      {ehDiretor && restantesPendentes > 0 && (
        <Link href={`/auditoria-comissao?mes=${ano}-${String(mes).padStart(2, "0")}`} className="block rounded-lg border border-amber-400/50 bg-imperium-surface p-3 text-sm text-amber-300 hover:border-amber-400">
          {restantesPendentes} {restantesPendentes === 1 ? "valor a receber aguarda" : "valores a receber aguardam"} sua confirmação de pagamento →
        </Link>
      )}

      {casosPendentes > 0 && (
        <Link href={`/auditoria-comissao?mes=${ano}-${String(mes).padStart(2, "0")}`} className="block rounded-lg border border-amber-400/50 bg-imperium-surface p-3 text-sm text-amber-300 hover:border-amber-400">
          {casosPendentes} {casosPendentes === 1 ? "venda dos Galácticos espera" : "vendas dos Galácticos esperam"} sua auditoria antes do fechamento →
        </Link>
      )}

      <p className="text-xs text-stone-500">
        Fechamentos até outubro/2026 seguem o modelo antigo: <Link href="/comissao?ano=2026&mes=10" className="text-gold hover:underline">ver outubro</Link>.
      </p>

      {mostraFinance && <ExplicacaoComissaoFinance completo={ehDiretor || headDe.has("vorp-finance")} mostrarDiretor={ehDiretor} />}

      {comRecorrencia.length > 0 && (
        <MinhaRecorrencia
          itens={recorrencias.filter((i) => comRecorrencia.includes(i.slug))}
          profileId={user.id}
          mesLabel={MESES[mes] + " de " + ano}
          pagamento={dataBR(dados[0]?.pagamento ?? seg + "-15")}
        />
      )}

      <MinhaParteAReceber itens={restantes} profileId={user.id} />

      {blocoSdr}

      {blocoGestaoMatch}

      {blocoEnergia}

      {visiveis.length > 1 && (
        <div className="flex flex-wrap gap-2 text-sm">
          <Link
            href={`/comissao-negocio?mes=${ano}-${String(mes).padStart(2, "0")}&negocio=todos`}
            className={`rounded border px-3 py-1 ${!foco ? "border-gold text-stone-100" : "border-imperium-line text-stone-400 hover:text-stone-100"}`}
          >
            Todos
          </Link>
          {visiveis.map((n) => (
            <Link
              key={n.id}
              href={`/comissao-negocio?mes=${ano}-${String(mes).padStart(2, "0")}&negocio=${n.slug}`}
              className={`rounded border px-3 py-1 ${foco?.id === n.id ? "border-gold text-stone-100" : "border-imperium-line text-stone-400 hover:text-stone-100"}`}
            >
              {nomeEquipe(n)}
            </Link>
          ))}
        </div>
      )}

      {energiaDoHead === null && dados.length > 1 && totalGeral > 0 && (
        <div className="rounded-lg border border-imperium-line bg-imperium-surface p-4">
          <p className="text-[10px] uppercase tracking-widest text-stone-500">Total de comissões a pagar em {dataBR(dados[0].pagamento)}</p>
          <p className="mt-1 text-2xl font-semibold text-gold-bright">{moeda(totalGeral)}</p>
        </div>
      )}

      {dados.map((d) => {
        if (d.slug === "vorp-energy" && blocoEnergia) return null; // o Energy aparece no bloco próprio, acima
        // Executivo/BDR com tabela própria ("o que gera a sua comissão") não repete as linhas aqui.
        if (blocoSdr && !veTudo(d) && (d.slug === closerVorp?.slug || d.slug === preVendas?.slug)) return null;
        const cor = NEGOCIO_COR[d.slug] ?? "201 162 74";
        const completo = veTudo(d);
        const pessoas = completo ? d.pessoas : d.pessoas.filter((p) => p.id === user.id);
        if (ehDiretor && pessoas.length === 0) return null; // Diretor: só os negócios de onde vem comissão dele
        const nome = d.equipeNome || d.nome;
        const externo = dadosExternos.some((x) => x.slug === d.slug);
        return (
          <section key={d.slug} className="rounded-lg border bg-imperium-surface p-4" style={{ borderColor: `rgb(${cor} / 0.55)` }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-base font-semibold" style={{ color: `rgb(${cor})` }}>
                {nome}
              </p>
              {externo && <p className="text-xs text-stone-400">Venda de outra equipe · a receber de {nome}</p>}
              {completo && (
                <p className="text-sm text-stone-400">
                  Recebido {moeda(d.recebido)} · comissões <span className="text-stone-100">{moeda(d.totalComissao)}</span>
                </p>
              )}
            </div>

            {!d.temRegra ? (
              <p className="mt-3 text-sm text-stone-400">As regras de comissão deste negócio ainda não foram definidas.</p>
            ) : pessoas.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">{completo ? "Nenhuma venda lançada neste mês." : "Você não tem comissão neste mês."}</p>
            ) : (
              <ul className="mt-3 divide-y divide-imperium-line">
                {pessoas.map((p) => (
                  <li key={p.id} className="py-2">
                    <details open={d.slug === "vorp-finance" && (!completo || (!ehDiretor && p.id === user.id))}>
                      <summary className="flex cursor-pointer select-none items-center gap-3 text-sm">
                        <span className="min-w-0 flex-1 truncate text-stone-100">{p.nome}</span>
                        <span className="hidden text-xs text-stone-500 sm:inline">
                          {(Object.entries(p.porPapel) as [PapelComissao, number][]).map(([k, v]) => `${PAPEL[k]} ${moeda(v)}`).join(" · ")}
                        </span>
                        {(() => {
                          const desagio = p.itens.filter((i) => i.tipo === "desagio").reduce((s, i) => s + i.valor, 0);
                          return desagio > 0 ? (
                            <span className="shrink-0 text-xs text-stone-500">
                              base {moeda(p.total - desagio)} · deságio {moeda(desagio)}
                            </span>
                          ) : null;
                        })()}
                        <span className="shrink-0 font-semibold text-gold-bright">{moeda(p.total)}</span>
                      </summary>
                      {d.slug === "vorp-finance" ? (
                        (() => {
                          // Uma linha por venda: comissão da margem (base), comissão do deságio e total.
                          const porVenda = new Map<string, { data: string; cliente: string | null; base: number; desagio: number; pagoEm: string | null; itens: typeof p.itens }>();
                          for (const i of p.itens) {
                            const r = porVenda.get(i.vendaId) ?? { data: i.data, cliente: i.cliente, base: 0, desagio: 0, pagoEm: i.pagoEm ?? null, itens: [] };
                            if (i.tipo === "desagio") r.desagio += i.valor;
                            else r.base += i.valor;
                            r.itens.push(i);
                            porVenda.set(i.vendaId, r);
                          }
                          const linhas = Array.from(porVenda.values()).sort((a, b) => (a.data < b.data ? 1 : -1));
                          const totBase = linhas.reduce((s, l) => s + l.base, 0);
                          const totDesagio = linhas.reduce((s, l) => s + l.desagio, 0);
                          return (
                            <div className="mt-2 overflow-x-auto">
                              <table className="w-full text-xs text-stone-400">
                                <thead>
                                  <tr className="text-[10px] uppercase tracking-wide text-stone-500">
                                    <th className="py-1 text-left font-normal">Cliente</th>
                                    <th className="py-1 text-right font-normal">Comissão da margem</th>
                                    <th className="py-1 text-right font-normal">Comissão do deságio</th>
                                    <th className="py-1 text-right font-normal">Comissão total</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {linhas.map((l, idx) => (
                                    <tr key={idx} className="border-t border-imperium-line/60 align-top">
                                      <td className="py-1.5 pr-3">
                                        {l.cliente ?? "—"} <span className="text-stone-600">· {dataCurta(l.data)}</span>
                                        {l.pagoEm && <span className="ml-2 rounded bg-success/15 px-1.5 py-0.5 text-[10px] text-success-bright">pago em {dataCurta(l.pagoEm)}</span>}
                                        <span className="block text-[11px] text-stone-500">{origemFinance(l.itens[0], moeda)}</span>
                                      </td>
                                      <td className="py-1.5 pl-2 text-right">
                                        {moeda(l.base)}
                                        {contasFinance(l.itens, "base", moeda).map((c) => (
                                          <span key={c} className="block text-[11px] text-stone-500">{c}</span>
                                        ))}
                                      </td>
                                      <td className="py-1.5 pl-2 text-right">
                                        {moeda(l.desagio)}
                                        {contasFinance(l.itens, "desagio", moeda).map((c) => (
                                          <span key={c} className="block text-[11px] text-stone-500">{c}</span>
                                        ))}
                                      </td>
                                      <td className="py-1.5 text-right text-stone-100">{moeda(l.base + l.desagio)}</td>
                                    </tr>
                                  ))}
                                </tbody>
                                <tfoot>
                                  <tr className="border-t border-imperium-line font-semibold text-stone-200">
                                    <td className="py-1.5">Total</td>
                                    <td className="py-1.5 text-right">{moeda(totBase)}</td>
                                    <td className="py-1.5 text-right">{moeda(totDesagio)}</td>
                                    <td className="py-1.5 text-right text-gold-bright">{moeda(totBase + totDesagio)}</td>
                                  </tr>
                                </tfoot>
                              </table>
                            </div>
                          );
                        })()
                      ) : (
                      <table className="mt-2 w-full text-xs text-stone-400">
                        <tbody>
                          {p.itens
                            .slice()
                            .sort((a, b) => (a.data < b.data ? 1 : -1))
                            .map((i, idx) => (
                              <tr key={idx} className="border-t border-imperium-line/60">
                                <td className="w-12 py-1">{dataCurta(i.data)}</td>
                                <td className="py-1">
                                  {i.cliente ?? "—"}
                                  {i.pagoEm && <span className="ml-2 rounded bg-success/15 px-1.5 py-0.5 text-[10px] text-success-bright">pago em {dataCurta(i.pagoEm)}</span>}
                                </td>
                                <td className="py-1">
                                  {PAPEL[i.papel]}
                                  {i.crm && " · CRM"}
                                  {i.tipo === "desagio" && " · deságio"}
                                  {i.tipo === "implantacao" && " · implantação acima de R$ 2.500"}
                                  {i.tipo === "recorrencia" && " · recorrência confirmada"}
                                  {i.tipo === "restante" && " · restante de venda anterior"}
                                </td>
                                <td className="py-1 text-right">
                                  {i.ajustado ? "valor definido" : `${i.pct.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}% de ${moeda(i.base)}`}
                                </td>
                                <td className="py-1 text-right text-stone-200">{moeda(i.valor)}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </main>
  );
}
