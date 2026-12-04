// Média do tempo logado no discador nos últimos dias úteis (Esforço 3C), por pré-vendas. Pura e sem
// dependência do servidor: roda no gráfico, no navegador.
import type { TempoPorPessoaDia } from "@/lib/esforco-3c";

export type MediaTempoLogado = {
  /** Primeiro e último dia útil da janela. */
  de: string;
  ate: string;
  /** Dias úteis da janela e pré-vendas que entraram na média (os que logaram em algum deles). */
  dias: number;
  pessoas: number;
  /** Segundos por pré-vendas por dia útil. */
  esperando: number;
  falando: number;
  logado: number;
  /** Agendamentos do Outbound na janela: o total e a média por pré-vendas por dia útil (sem arredondar). */
  agendamentos: number;
  agendamentosPorDia: number;
};

const diaUtil = (d: string) => ![0, 6].includes(new Date(`${d}T12:00:00Z`).getUTCDay());

/**
 * Média por pré-vendas por dia útil nos últimos `n` dias úteis antes de `hoje` (hoje fica de fora porque
 * ainda não acabou). Dia útil em que a pessoa não logou conta como zero. Com várias pessoas, é a média do
 * time: a soma do tempo de quem logou em algum dia da janela ÷ (pessoas × dias). Os agendamentos seguem a
 * mesma divisão (todos os agendamentos das pessoas na janela ÷ pessoas × dias). Sem ninguém logado, null.
 */
export function mediaUltimosDiasUteis(porPessoa: TempoPorPessoaDia, nomes: string[], dias: string[], hoje: string, n = 7): MediaTempoLogado | null {
  const janela = dias.filter((d) => d < hoje && diaUtil(d)).slice(-n);
  if (janela.length === 0) return null;
  let esperando = 0;
  let falando = 0;
  let pessoas = 0;
  let agendamentos = 0;
  for (const nome of nomes) {
    let logou = false;
    for (const d of janela) {
      const t = porPessoa[nome]?.[d];
      if (!t) continue;
      agendamentos += t.agendamentos;
      if (t.esperando + t.falando <= 0) continue;
      logou = true;
      esperando += t.esperando;
      falando += t.falando;
    }
    if (logou) pessoas++;
  }
  if (pessoas === 0) return null;
  const div = pessoas * janela.length;
  return {
    de: janela[0],
    ate: janela[janela.length - 1],
    dias: janela.length,
    pessoas,
    esperando: Math.round(esperando / div),
    falando: Math.round(falando / div),
    logado: Math.round((esperando + falando) / div),
    agendamentos,
    agendamentosPorDia: agendamentos / div,
  };
}
