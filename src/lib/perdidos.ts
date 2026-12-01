// Leads perdidos de um negócio com funil próprio no CRM (Energy, Inside Sales): motivo, etapa em que estava e com
// quem. O motivo só vem da API do Pipefácil, então a sincronização grava a lista em integracao_estado
// ("perdidos:<negócio>", sem policy: só o servidor lê).
import { dataBR } from "@/lib/integracoes/realizado";

export type LeadPerdido = {
  id: string;
  nome: string;
  /** Como está escrito no Pipefácil; null = perdido sem motivo. */
  motivo: string | null;
  /** Responsável pelo lead na leitura (não é necessariamente quem marcou como perdido). */
  responsavel: string | null;
  /** AAAA-MM-DD (Brasília). */
  perdidoEm: string;
  /** Última etapa antes de virar perdido; null = sem histórico. */
  etapaAntes: string | null;
};

export type PerdidosGravados = { atualizado_em: string; leads: LeadPerdido[] };

export type DealParaPerda = {
  deal_id: string;
  status: string | null;
  stage_id: string | null;
  nome: string | null;
  empresa: string | null;
  responsavel_user_id: string | null;
  fechado_em: string | null;
  motivo_perda?: string | null;
};

type EventoDeEtapa = { deal_id: string; stage_id: string | null; ocorrido_em: string };

/** Monta a lista de perdidos a partir dos leads do CRM e do histórico de etapas (pura). */
export function montarPerdidos(
  deals: DealParaPerda[],
  eventos: EventoDeEtapa[],
  nomeDaEtapa: ReadonlyMap<string, string>,
  nomeDaPessoa: (userId: string | null) => string | null,
): LeadPerdido[] {
  const historico = new Map<string, EventoDeEtapa[]>();
  for (const e of eventos) {
    if (!e.stage_id) continue;
    const h = historico.get(e.deal_id);
    if (h) h.push(e);
    else historico.set(e.deal_id, [e]);
  }
  return deals
    .filter((d) => d.status === "lost" && d.fechado_em)
    .map((d) => {
      // A etapa atual do lead perdido é a de perda: a de antes é a mais recente diferente dela.
      const antes = (historico.get(d.deal_id) ?? [])
        .filter((e) => e.stage_id !== d.stage_id)
        .sort((a, b) => Date.parse(a.ocorrido_em) - Date.parse(b.ocorrido_em))
        .at(-1);
      return {
        id: d.deal_id,
        nome: d.nome || d.empresa || "(sem nome)",
        motivo: d.motivo_perda?.trim() || null,
        responsavel: nomeDaPessoa(d.responsavel_user_id),
        perdidoEm: dataBR(d.fechado_em as string),
        etapaAntes: antes?.stage_id ? nomeDaEtapa.get(antes.stage_id) ?? null : null,
      };
    });
}

export const SEM_MOTIVO = "Sem motivo preenchido";
export const SEM_ETAPA = "Sem etapa no histórico";

export type Contagem = { rotulo: string; qtd: number };

export type ResumoPerdidos = {
  total: number;
  comMotivo: number;
  motivos: Contagem[];
  etapas: (Contagem & { motivos: Contagem[] })[];
  pessoas: (Contagem & { semMotivo: number; motivos: Contagem[] })[];
  leads: LeadPerdido[];
};

/** Conta por rótulo, juntando grafias que só mudam em maiúsculas e espaços; do maior para o menor (pura). */
export function contar(rotulos: string[]): Contagem[] {
  const mapa = new Map<string, Contagem>();
  for (const r of rotulos) {
    const chave = r.trim().replace(/\s+/g, " ").toLowerCase();
    const c = mapa.get(chave);
    if (c) c.qtd += 1;
    else mapa.set(chave, { rotulo: r.trim(), qtd: 1 });
  }
  return Array.from(mapa.values()).sort((a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

/** O estudo do mês AAAA-MM: por motivo, por etapa e por responsável (pura). */
export function resumirPerdidos(leads: LeadPerdido[], mes: string): ResumoPerdidos {
  const doMes = leads.filter((l) => l.perdidoEm.startsWith(mes)).sort((a, b) => b.perdidoEm.localeCompare(a.perdidoEm) || a.nome.localeCompare(b.nome, "pt-BR"));
  const motivoDe = (l: LeadPerdido) => l.motivo ?? SEM_MOTIVO;
  const quebra = (de: (l: LeadPerdido) => string) =>
    contar(doMes.map(de)).map((c) => {
      const grupo = doMes.filter((l) => de(l).trim().replace(/\s+/g, " ").toLowerCase() === c.rotulo.replace(/\s+/g, " ").toLowerCase());
      return { ...c, motivos: contar(grupo.map(motivoDe)), semMotivo: grupo.filter((l) => !l.motivo).length };
    });
  return {
    total: doMes.length,
    comMotivo: doMes.filter((l) => !!l.motivo).length,
    motivos: contar(doMes.map(motivoDe)),
    etapas: quebra((l) => l.etapaAntes ?? SEM_ETAPA),
    pessoas: quebra((l) => l.responsavel ?? "Sem responsável"),
    leads: doMes,
  };
}
