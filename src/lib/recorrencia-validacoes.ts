// Leitura das validações mensais de recorrência (migration 0125). Módulo sem dependências do motor de comissão,
// para o motor e a carteira poderem usá-lo. Use o cliente de serviço (a tabela é só do Diretor pela API).
import type { SupabaseClient } from "@supabase/supabase-js";

export type StatusRecorrencia = "pendente" | "confirmada" | "nao_recebida" | "saiu";

export type ValorValidado = { profile_id: string; papel: string; pct: number; valor: number };

export type ValidacaoRecorrencia = {
  id: string;
  negocio_id: string;
  chave: string;
  /** AAAA-MM-01 */
  mes: string;
  status: Exclude<StatusRecorrencia, "pendente">;
  cliente: string | null;
  base: number;
  valores: ValorValidado[];
};

const COLUNAS = "id, negocio_id, chave, mes, status, cliente, base, valores";

/** Todas as validações dos negócios. `semTabela` = migration 0125 ainda não rodada. */
export async function buscarValidacoes(admin: SupabaseClient, negocioIds: string[]): Promise<{ validacoes: ValidacaoRecorrencia[]; semTabela: boolean }> {
  if (negocioIds.length === 0) return { validacoes: [], semTabela: false };
  const { data, error } = await admin.from("recorrencia_validacoes").select(COLUNAS).in("negocio_id", negocioIds).order("mes").range(0, 19999);
  if (error) return { validacoes: [], semTabela: true };
  return {
    validacoes: ((data ?? []) as unknown as ValidacaoRecorrencia[]).map((v) => ({ ...v, base: Number(v.base), valores: v.valores ?? [] })),
    semTabela: false,
  };
}

/** Clientes que saíram da base: chave → último mês (AAAA-MM) em que foi marcada a saída (pura). */
export function mapaDeSaidas(validacoes: readonly Pick<ValidacaoRecorrencia, "negocio_id" | "chave" | "mes" | "status">[], negocioId: string): Map<string, string> {
  const saidas = new Map<string, string>();
  for (const v of validacoes) {
    if (v.negocio_id !== negocioId || v.status !== "saiu") continue;
    const mes = v.mes.slice(0, 7);
    if (mes > (saidas.get(v.chave) ?? "")) saidas.set(v.chave, mes);
  }
  return saidas;
}
