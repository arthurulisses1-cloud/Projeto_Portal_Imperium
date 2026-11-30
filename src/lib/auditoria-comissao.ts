// Auditoria de comissão: separa as vendas do Match Sales que não seguem à risca a regra básica (o recebido é a
// implantação + 1ª mensalidade, ou o contrato inteiro) para o Diretor explicar e, se preciso, corrigir no fechamento do mês.
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarAReceber, crmComRestante } from "@/lib/comissao-a-receber";

/** Diferença aceita como arredondamento do CRM. */
const FOLGA = 1;

export type DadosDaVenda = { valor: number; mrr: number | null; implantacao: number | null; tipoContrato: string | null };

export type MotivoAuditoria = { codigo: string; titulo: string; detalhe: string };

const brl = (v: number) => "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Meses de contrato pelo Tipo de Contrato do CRM; null = vazio ou não reconhecido (pura). */
export function mesesDoTipo(tipo: string | null | undefined): number | null {
  const t = tipo ?? "";
  if (/semestral/i.test(t)) return 6;
  if (/trimestral/i.test(t)) return 3;
  if (/anual/i.test(t)) return 12;
  if (/mensal/i.test(t)) return 1;
  return null;
}

/** Os dois recebidos que seguem a regra: a entrada (implantação + 1ª mensalidade) e o contrato inteiro (pura). */
export function valoresEsperados(v: DadosDaVenda): { entrada: number; inteiro: number; meses: number } | null {
  const meses = mesesDoTipo(v.tipoContrato);
  const mrr = Number(v.mrr ?? 0);
  if (meses === null || !(mrr > 0)) return null;
  const implantacao = Number(v.implantacao ?? 0);
  return { entrada: implantacao + mrr, inteiro: implantacao + mrr * meses, meses };
}

/** Por que a venda precisa de revisão; lista vazia = segue a regra básica (pura). */
export function motivosAuditoria(
  v: DadosDaVenda & {
    primeiroContrato: boolean;
    temVendedor: boolean;
    /** Outras vendas lançadas para o mesmo cliente no negócio. */
    outrosLancamentos: { data: string; valor: number }[];
  },
): MotivoAuditoria[] {
  const motivos: MotivoAuditoria[] = [];
  const add = (codigo: string, titulo: string, detalhe: string) => motivos.push({ codigo, titulo, detalhe });
  const valor = Number(v.valor);
  const mrr = Number(v.mrr ?? 0);
  const implantacao = Number(v.implantacao ?? 0);
  const igual = (a: number) => Math.abs(valor - a) <= FOLGA;
  const esperado = valoresEsperados(v);

  if (!(mrr > 0)) {
    add("sem_mrr", "Sem mensalidade informada", "Sem o MRR não dá para saber se a venda gera recorrência.");
  } else if (!esperado) {
    add("sem_tipo", "Sem tipo de contrato", "Preencha no CRM se o contrato é mensal, trimestral, semestral ou anual.");
  } else if (!v.primeiroContrato) {
    if (!igual(mrr)) add("recorrencia_diferente", "Recorrência com valor diferente", `Recebido ${brl(valor)} e a mensalidade é ${brl(mrr)}.`);
  } else if (!igual(esperado.entrada) && !igual(esperado.inteiro)) {
    const { entrada, inteiro, meses } = esperado;
    const comparacao = `Recebido ${brl(valor)}. Entrada seria ${brl(entrada)}${meses > 1 ? ` e o contrato inteiro ${brl(inteiro)}` : ""}.`;
    if (valor > inteiro) add("acima", "Recebido acima do contrato inteiro", comparacao);
    else if (meses > 1 && (valor - implantacao) / mrr >= meses * 0.9) add("pago_com_diferenca", "Contrato pago com diferença", comparacao);
    else if (implantacao > 0 && igual(implantacao)) add("so_implantacao", "Recebida só a implantação", comparacao);
    else if (valor < entrada) add("abaixo_da_entrada", "Menos que a implantação + 1ª mensalidade", comparacao);
    else add("parcial", "Pagamento parcial", comparacao);
  }

  if (v.outrosLancamentos.length > 0) {
    const lista = v.outrosLancamentos.map((o) => `${brl(o.valor)} em ${o.data.slice(8)}/${o.data.slice(5, 7)}/${o.data.slice(0, 4)}`).join(", ");
    add("mais_de_um_lancamento", "Cliente com mais de um lançamento", `Outro lançamento: ${lista}. Confira a implantação acima de R$ 2.500 e a recorrência.`);
  }
  if (!v.temVendedor) add("sem_vendedor", "Venda sem vendedor no portal", "O responsável no CRM não tem login: a venda não gera comissão de fechamento.");
  return motivos;
}

/** A venda mudou desde a revisão? (pura) */
export function dadosMudaram(revisados: Partial<DadosDaVenda> | null | undefined, atuais: DadosDaVenda): boolean {
  if (!revisados) return false;
  return (
    Number(revisados.valor ?? 0) !== Number(atuais.valor ?? 0) ||
    Number(revisados.mrr ?? 0) !== Number(atuais.mrr ?? 0) ||
    Number(revisados.implantacao ?? 0) !== Number(atuais.implantacao ?? 0) ||
    (revisados.tipoContrato ?? "") !== (atuais.tipoContrato ?? "")
  );
}

export type DecisaoRecorrencia = { recorrencia: "gera" | "nao_gera"; inicio: string | null };

/** Decisões do Diretor sobre a recorrência, por venda. Sem a tabela (migration 0124), volta vazio. Use o cliente de serviço. */
export async function buscarDecisoesRecorrencia(admin: SupabaseClient): Promise<Map<string, DecisaoRecorrencia>> {
  const { data, error } = await admin.from("auditoria_vendas").select("venda_id, recorrencia, recorrencia_inicio").not("recorrencia", "is", null);
  if (error) return new Map();
  return new Map(
    (data ?? []).map((r) => [r.venda_id as string, { recorrencia: r.recorrencia as "gera" | "nao_gera", inicio: (r.recorrencia_inicio as string | null) ?? null }] as const),
  );
}

export type RevisaoAuditoria = {
  venda_id: string;
  resolvido: boolean;
  nota: string | null;
  recorrencia: "gera" | "nao_gera" | null;
  recorrencia_inicio: string | null;
  dados: Partial<DadosDaVenda> | null;
  revisado_em: string;
};

export type CasoAuditoria = DadosDaVenda & {
  vendaId: string;
  data: string;
  cliente: string;
  primeiroContrato: boolean;
  motivos: MotivoAuditoria[];
  revisao: RevisaoAuditoria | null;
  /** Revisado antes, mas os dados mudaram no CRM: volta para pendente. */
  mudou: boolean;
  resolvido: boolean;
};

export type VendaAuditada = DadosDaVenda & { vendaId: string; data: string; cliente: string | null; primeiroContrato: boolean; temVendedor: boolean };

const chaveCliente = (c: string | null) => (c ?? "").trim().toLowerCase();

/**
 * Casos do mês (pura): vendas com algum motivo ou já revisadas. `todas` traz o histórico do negócio, para achar o
 * cliente com mais de um lançamento. Pendentes primeiro.
 */
export function montarCasos(todas: VendaAuditada[], mes: string, revisoes: ReadonlyMap<string, RevisaoAuditoria>): CasoAuditoria[] {
  return todas
    .filter((v) => v.data.startsWith(mes))
    .map((v) => {
      const outros = chaveCliente(v.cliente)
        ? todas.filter((o) => o.vendaId !== v.vendaId && chaveCliente(o.cliente) === chaveCliente(v.cliente)).map((o) => ({ data: o.data, valor: o.valor }))
        : [];
      const motivos = motivosAuditoria({ ...v, outrosLancamentos: outros });
      const revisao = revisoes.get(v.vendaId) ?? null;
      const mudou = !!revisao && dadosMudaram(revisao.dados, v);
      return {
        vendaId: v.vendaId,
        data: v.data,
        cliente: v.cliente ?? "—",
        valor: v.valor,
        mrr: v.mrr,
        implantacao: v.implantacao,
        tipoContrato: v.tipoContrato,
        primeiroContrato: v.primeiroContrato,
        motivos,
        revisao,
        mudou,
        resolvido: !!revisao?.resolvido && !mudou,
      };
    })
    .filter((c) => c.motivos.length > 0 || c.revisao)
    .sort((a, b) => Number(a.resolvido) - Number(b.resolvido) || b.data.localeCompare(a.data));
}

/** Lê as vendas do negócio e as revisões. `semTabela` = migration 0124 ainda não rodada. Use o cliente de serviço. */
export async function buscarAuditoria(admin: SupabaseClient, negocioId: string, ano: number, mes: number): Promise<{ casos: CasoAuditoria[]; semTabela: boolean }> {
  const [vendas, revisoes] = await Promise.all([
    admin.from("vendas").select("id, data, cliente, valor, mrr, valor_implantacao, tipo_contrato, primeiro_contrato, profile_id").eq("negocio_id", negocioId).order("data").range(0, 19999),
    admin.from("auditoria_vendas").select("venda_id, resolvido, nota, recorrencia, recorrencia_inicio, dados, revisado_em"),
  ]);
  if (vendas.error) throw new Error("Erro lendo as vendas para a auditoria: " + vendas.error.message);
  const todas: VendaAuditada[] = (vendas.data ?? []).map((v) => ({
    vendaId: v.id as string,
    data: v.data as string,
    cliente: (v.cliente as string | null) ?? null,
    valor: Number(v.valor),
    mrr: v.mrr === null ? null : Number(v.mrr),
    implantacao: v.valor_implantacao === null ? null : Number(v.valor_implantacao),
    tipoContrato: (v.tipo_contrato as string | null) ?? null,
    primeiroContrato: (v.primeiro_contrato as boolean | null) ?? true,
    temVendedor: !!v.profile_id,
  }));
  const registros = new Map((await buscarAReceber(admin)).lista.map((r) => [r.venda_id, r] as const));
  const porVenda = new Map(((revisoes.data ?? []) as unknown as RevisaoAuditoria[]).map((r) => [r.venda_id, r] as const));
  // O restante registrado no CRM era esperado: não reabre o caso.
  for (const v of todas) {
    const registro = registros.get(v.vendaId);
    const revisao = porVenda.get(v.vendaId);
    if (registro && revisao?.dados && crmComRestante(v.valor, registro) && Number(revisao.dados.valor) === registro.valor_na_venda) {
      porVenda.set(v.vendaId, { ...revisao, dados: { ...revisao.dados, valor: v.valor } });
    }
  }
  return { casos: montarCasos(todas, `${ano}-${String(mes).padStart(2, "0")}`, porVenda), semTabela: !!revisoes.error };
}
