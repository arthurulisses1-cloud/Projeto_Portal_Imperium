// Leitura e regras do valor que falta receber de uma venda (migration 0126). Sem dependências do motor de comissão,
// para o motor e a auditoria poderem usá-lo. Use o cliente de serviço (a tabela é só do Diretor pela API).
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ValorValidado } from "@/lib/recorrencia-validacoes";

export type AReceber = {
  venda_id: string;
  negocio_id: string;
  cliente: string | null;
  valor_na_venda: number;
  valor: number;
  /** AAAA-MM-01 */
  mes_previsto: string;
  /** AAAA-MM-01; null = aguardando o cliente pagar. */
  liberado_mes: string | null;
  valores: ValorValidado[];
};

const COLUNAS = "venda_id, negocio_id, cliente, valor_na_venda, valor, mes_previsto, liberado_mes, valores";

/** `semTabela` = migration 0126 ainda não rodada. */
export async function buscarAReceber(admin: SupabaseClient): Promise<{ lista: AReceber[]; semTabela: boolean }> {
  const { data, error } = await admin.from("comissao_a_receber").select(COLUNAS).range(0, 4999);
  if (error) return { lista: [], semTabela: true };
  return {
    lista: ((data ?? []) as unknown as AReceber[]).map((r) => ({ ...r, valor_na_venda: Number(r.valor_na_venda), valor: Number(r.valor), valores: r.valores ?? [] })),
    semTabela: false,
  };
}

/** Recebido que vale no mês da venda: o que o CRM tem hoje, sem passar do que tinha entrado no registro (pura). */
export const recebidoNaVenda = (valorNoCrm: number, registro: Pick<AReceber, "valor_na_venda"> | undefined) =>
  registro ? Math.min(valorNoCrm, registro.valor_na_venda) : valorNoCrm;

/** O negócio no CRM já mostra o contrato com o restante somado? (pura) */
export const crmComRestante = (valorNoCrm: number, registro: Pick<AReceber, "valor_na_venda" | "valor">) =>
  valorNoCrm >= registro.valor_na_venda + registro.valor - 1;

/** O que aparece no mês AAAA-MM: aguardando com previsão até esse mês, e o que foi liberado nele (pura). */
export function aReceberDoMes<T extends Pick<AReceber, "mes_previsto" | "liberado_mes">>(lista: readonly T[], mes: string): T[] {
  return lista.filter((r) => (r.liberado_mes ? r.liberado_mes.slice(0, 7) === mes : r.mes_previsto.slice(0, 7) <= mes));
}
