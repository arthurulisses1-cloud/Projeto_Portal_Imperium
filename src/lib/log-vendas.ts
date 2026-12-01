// Log de Vendas: toda venda de todos os negócios, uma linha por venda, com quem fez e quanto entrou.
// Acrópole, Galácticos e Finance vêm da tabela vendas; o Matri também, mas com uma linha por papel (juntamos aqui);
// o Energy não usa a tabela: vem dos fechados na Sunne e dos Ganhos do Pipefácil que não estão na Sunne.
// Só leitura, com o cliente de serviço: a página confere antes que é o Diretor.
import type { SupabaseClient } from "@supabase/supabase-js";
import { buscarAReceber, recebidoNaVenda, type AReceber } from "@/lib/comissao-a-receber";
import { CRM_POR_NEGOCIO } from "@/lib/integracoes/config";
import { dataBR } from "@/lib/integracoes/realizado";
import { casarLeads, ehOMesmoLead, type IdentidadeLead } from "@/lib/identidade";
import { casarCanais } from "@/lib/energy-canais";
import { consolidarGanhosEnergy, ganhosDoMes } from "@/lib/recebido-crm";
import { PRODUTO_KWH, redeSunneEmCache, vendedoresSunne, type SunneDeal, type SunneVendedor } from "@/lib/sunne";

export type VendaLog = {
  id: string;
  data: string;
  negocio: string;
  empresa: string;
  cliente: string;
  /** Quem fez a pré-venda ou indicou; null = a venda não tem essa informação. */
  sdr: string | null;
  /** Quem fechou; dois nomes = dupla. */
  closers: string[];
  valor: number;
  /**
   * O que o valor é. "estimado" (Energy): fatia da Vorp na primeira fatura, ainda não é dinheiro que entrou.
   * "operacao" (Matri): valor do crédito da operação; a receita era só uma parte dele.
   */
  base: "recebido" | "estimado" | "operacao";
  mrr: number | null;
  detalhes: string[];
  /** O que pede atenção (valor que falta receber etc.). */
  alertas: string[];
  nota: string | null;
};

const brl = (v: number) => "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mesAno = (iso: string) => `${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const legivel = (t: string) => t.replace(/_/g, " ");
const CANAL: Record<string, string> = { outbound: "Outbound", inbound: "Inbound", indicacao: "Indicação", alternativo: "Canal alternativo", eventos: "Eventos" };

export type LinhaVenda = {
  id: string;
  negocio_id: string;
  data: string;
  cliente: string | null;
  valor: number | string;
  mrr: number | string | null;
  valor_implantacao?: number | string | null;
  valor_cliente?: number | string | null;
  kwh?: number | string | null;
  tipo_contrato?: string | null;
  produto?: string | null;
  canal?: string | null;
  canal_origem?: string | null;
  origem?: string | null;
  papel?: string | null;
  profile_id: string | null;
  co_closer_id?: string | null;
  indicador_id?: string | null;
  crm_deal_id?: string | null;
  lancamento_manual?: boolean | null;
  recorrencia?: boolean | null;
  primeiro_contrato?: boolean | null;
  observacao?: string | null;
};

export type DealDoCrm = { sdr_user_id: string | null; closer_user_id: string | null; responsavel_user_id: string | null };

export type Nomes = {
  /** Perfil do portal → nome. */
  pessoa: ReadonlyMap<string, string>;
  /** Usuário do Pipefácil → nome (pelo portal quando tem login, senão o do CRM). */
  crm: (userId: string | null | undefined) => string | null;
};

type Empresa = { negocio: string; empresa: string };

/** Uma venda da tabela vendas (Acrópole, Galácticos e Finance) como linha do log (pura). */
export function linhaDoPortal(v: LinhaVenda, empresa: Empresa, nomes: Nomes, deal?: DealDoCrm, falta?: AReceber, nota?: string | null): VendaLog {
  const nome = (id: string | null | undefined) => (id ? nomes.pessoa.get(id) ?? null : null);
  const responsavel = nome(v.profile_id) ?? nomes.crm(deal?.closer_user_id ?? deal?.responsavel_user_id);
  const closers = [responsavel, nome(v.co_closer_id)].filter((n): n is string => !!n);
  // O CRM guarda o pré-vendas mesmo quando é a própria pessoa que fechou; a tabela vendas, não.
  const sdr = nome(v.indicador_id) ?? nomes.crm(deal?.sdr_user_id);

  const detalhes: string[] = [];
  if (v.produto) detalhes.push(legivel(v.produto));
  if (v.tipo_contrato) detalhes.push(`contrato ${legivel(v.tipo_contrato).toLowerCase()}`);
  if (v.canal) detalhes.push((CANAL[v.canal] ?? v.canal) + (v.canal_origem ? ` (${legivel(v.canal_origem)})` : ""));
  if (Number(v.valor_implantacao ?? 0) > 0) detalhes.push(`implantação ${brl(Number(v.valor_implantacao))}`);
  if (Number(v.valor_cliente ?? 0) > 0) detalhes.push(`pago ao cliente ${brl(Number(v.valor_cliente))}`);
  if (Number(v.kwh ?? 0) > 0) detalhes.push(`${Number(v.kwh).toLocaleString("pt-BR")} kWh`);
  if (v.recorrencia) detalhes.push("recorrência");
  else if (v.primeiro_contrato === false) detalhes.push("não é o 1º contrato");
  if (v.lancamento_manual) detalhes.push("lançamento manual");

  const alertas: string[] = [];
  let recebido = Number(v.valor);
  if (falta) {
    if (falta.liberado_mes) alertas.push(`Restante de ${brl(falta.valor)} recebido em ${mesAno(falta.liberado_mes)}`);
    else {
      alertas.push(`Falta receber ${brl(falta.valor)} · previsto ${mesAno(falta.mes_previsto)}`);
      // Enquanto não entra, vale o que tinha entrado, mesmo que o CRM já mostre o contrato somado.
      recebido = recebidoNaVenda(recebido, falta);
    }
  }
  if (!v.profile_id) alertas.push("Responsável sem login no portal");

  return {
    id: v.id,
    data: v.data,
    ...empresa,
    cliente: v.cliente?.trim() || "(sem nome)",
    sdr,
    closers,
    valor: recebido,
    base: "recebido",
    mrr: Number(v.mrr ?? 0) > 0 ? Number(v.mrr) : null,
    detalhes,
    alertas,
    nota: [v.observacao, nota].map((t) => t?.trim()).filter(Boolean).join(" · ") || null,
  };
}

/** Matri: a planilha antiga grava uma linha para o SDR e outra para o closer da mesma venda; vira uma só (pura). */
export function linhasDoMatri(linhas: LinhaVenda[], empresa: Empresa, pessoa: ReadonlyMap<string, string>): VendaLog[] {
  const grupos = new Map<string, LinhaVenda[]>();
  for (const v of linhas) {
    const chave = `${v.data}|${(v.cliente ?? "").trim().toLowerCase()}|${Number(v.valor)}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), v]);
  }
  const nome = (v: LinhaVenda | undefined) => (v?.profile_id ? pessoa.get(v.profile_id) ?? null : null);
  return Array.from(grupos.values()).flatMap((grupo) => {
    const ambos = grupo.filter((v) => v.papel === "ambos");
    const sdrs = grupo.filter((v) => v.papel === "sdr");
    const closers = grupo.filter((v) => v.papel !== "sdr" && v.papel !== "ambos");
    // Duas vendas iguais no mesmo dia continuam sendo duas.
    const pares = [
      ...ambos.map((a) => ({ base: a, sdr: a as LinhaVenda | undefined, closer: a as LinhaVenda | undefined })),
      ...Array.from({ length: Math.max(sdrs.length, closers.length) }, (_, i) => ({ base: closers[i] ?? sdrs[i], sdr: sdrs[i], closer: closers[i] })),
    ];
    return pares.map(({ base, sdr, closer }) => {
      const fechou = nome(closer);
      return {
        id: base.id,
        data: base.data,
        ...empresa,
        cliente: base.cliente?.trim() || "(sem nome)",
        sdr: nome(sdr),
        closers: fechou ? [fechou] : [],
        valor: Number(base.valor),
        base: "operacao" as const,
        mrr: null,
        detalhes: base.origem ? [`origem ${base.origem}`] : [],
        alertas: [],
        nota: base.observacao?.trim() || null,
      };
    });
  });
}

/** Aparecem na conta do Energy na Sunne ou no Pipefácil, mas não são do time: as vendas deles ficam fora do log (Diretor, 01/12/2026). */
export const FORA_DO_LOG_ENERGY = ["Jardel Soares"];

export type LeadEnergy = {
  deal_id: string;
  negocio_id: string;
  status: string;
  stage_id: string | null;
  valor: number | string | null;
  nome: string | null;
  empresa: string | null;
  fechado_em: string | null;
  responsavel_user_id: string | null;
  telefone_hash: string | null;
  nome_tokens: string[] | null;
};

/**
 * Energy: um fechado na Sunne (ou Ganho do Pipefácil fora da Sunne) por linha, com a mesma conta do Recebido do Mural,
 * mês a mês. A Sunne não entrega o nome do cliente ao portal: ele só aparece quando o negócio casa com um lead do
 * Pipefácil (pura).
 */
export function linhasDoEnergy(
  deals: SunneDeal[],
  leads: LeadEnergy[],
  vendedores: ReadonlyMap<string, SunneVendedor>,
  empresa: Empresa,
  negocioId: string,
  stagesGanho: string[],
  nomeCrm: (userId: string | null) => string | null,
): VendaLog[] {
  const ganhos = ganhosDoMes(leads, stagesGanho, "0000-01-01", "9999-12-31");
  const temTelefone = leads.some((l) => !!l.telefone_hash);
  // Sem a Sunne não há com o que casar, e o Pipefácil entra inteiro. Com ela, mas sem telefone para casar, o Pipefácil
  // fica de fora para a mesma venda não aparecer duas vezes.
  const casados = deals.length === 0 ? new Set<string>() : temTelefone ? casarCanais(deals, leads, "").leadsCasados : null;
  const fechados = deals.filter((d) => d.product === PRODUTO_KWH && d.isClosed && !d.isLost && d.closedAt);
  const meses = new Set([...fechados.map((d) => dataBR(d.closedAt as string).slice(0, 7)), ...ganhos.map((g) => g.data.slice(0, 7))]);

  const dealPor = new Map(fechados.map((d) => [d.id, d]));
  const leadPor = new Map(leads.map((l) => [l.deal_id, l]));
  const leadDaSunne = (d: SunneDeal) => {
    const id = d.identidade;
    if (!id?.telefoneHash) return undefined;
    return leads.find((l) => l.telefone_hash === id.telefoneHash && ehOMesmoLead(casarLeads(id, { telefoneHash: l.telefone_hash, nomeTokens: l.nome_tokens ?? [] } as IdentidadeLead)));
  };

  return Array.from(meses).flatMap((mes) => {
    const [ano, m] = mes.split("-").map(Number);
    const proximo = m === 12 ? `${ano + 1}-01-01` : `${ano}-${String(m + 1).padStart(2, "0")}-01`;
    return consolidarGanhosEnergy(deals, ganhos, casados, negocioId, `${mes}-01`, proximo).flatMap((g): VendaLog[] => {
      const sunne = dealPor.get(g.id);
      const lead = sunne ? leadDaSunne(sunne) : leadPor.get(g.id);
      const v = sunne ? vendedores.get(sunne.organizationId) : undefined;
      const vendedor = sunne ? v?.pessoa ?? v?.nome ?? null : nomeCrm(lead?.responsavel_user_id ?? null);
      if (vendedor && FORA_DO_LOG_ENERGY.some((n) => semAcento(vendedor).startsWith(semAcento(n)))) return [];
      const kwh = sunne?.averageConsumption ?? null;
      return [{
        id: g.id,
        data: g.data,
        ...empresa,
        cliente: lead?.empresa || lead?.nome || `Contrato Sunne ${g.id.slice(0, 8)}`,
        sdr: null,
        closers: vendedor ? [vendedor] : [],
        valor: g.valor,
        base: "estimado",
        mrr: null,
        detalhes: [...(kwh !== null ? [`${kwh.toLocaleString("pt-BR")} kWh`] : []), sunne ? "fechado na Sunne" : "Ganho no Pipefácil, fora da Sunne"],
        alertas: [],
        nota: null,
      }];
    });
  });
}

export type FiltroLog = { negocio?: string; mes?: string; busca?: string };

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Filtra por empresa, mês AAAA-MM e texto (cliente, pessoas ou detalhes), da venda mais nova para a mais antiga (pura). */
export function filtrarLog(vendas: VendaLog[], f: FiltroLog): VendaLog[] {
  const busca = semAcento(f.busca?.trim() ?? "");
  return vendas
    .filter((v) => !f.negocio || v.negocio === f.negocio)
    .filter((v) => !f.mes || v.data.startsWith(f.mes))
    .filter((v) => !busca || semAcento([v.cliente, v.sdr ?? "", ...v.closers, ...v.detalhes].join(" ")).includes(busca))
    .sort((a, b) => b.data.localeCompare(a.data) || a.empresa.localeCompare(b.empresa, "pt-BR") || a.cliente.localeCompare(b.cliente, "pt-BR"));
}

/** Totais do que está na tela; o estimado do Energy e o valor das operações do Matri ficam fora do recebido (pura). */
export function totaisDoLog(vendas: VendaLog[]) {
  const soma = (base: VendaLog["base"]) => Math.round(vendas.filter((v) => v.base === base).reduce((s, v) => s + v.valor, 0) * 100) / 100;
  return {
    quantidade: vendas.length,
    recebido: soma("recebido"),
    estimado: soma("estimado"),
    operacao: soma("operacao"),
    mrr: Math.round(vendas.reduce((s, v) => s + (v.mrr ?? 0), 0) * 100) / 100,
  };
}

/** Lê tudo em páginas: o Supabase devolve no máximo 1.000 linhas por consulta. */
async function tudo<T>(consulta: (de: number, ate: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>, oque: string): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await consulta(de, de + 999);
    if (error) throw new Error(`Erro lendo ${oque}: ${error.message}`);
    linhas.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) return linhas;
  }
}

export type EmpresaDoLog = { slug: string; nome: string };

export async function buscarLogDeVendas(
  admin: SupabaseClient,
  opcoes: {
    /** Anotações da auditoria de comissão: só para o Diretor. */
    notasDaAuditoria: boolean;
    /** Negócios que a pessoa pode ver (slugs); null = todos. */
    somente: ReadonlySet<string> | null;
  },
): Promise<{ vendas: VendaLog[]; empresas: EmpresaDoLog[]; avisos: string[] }> {
  const avisos: string[] = [];
  const [negocios, linhas, perfis, estado, registros, notas] = await Promise.all([
    admin.from("negocios").select("id, slug, nome, equipe_nome").order("ordem"),
    tudo<LinhaVenda>((de, ate) => admin.from("vendas").select("*").order("id").range(de, ate), "as vendas"),
    tudo<{ id: string; full_name: string | null; nomes_planilha: string[] | null }>((de, ate) => admin.from("profiles").select("id, full_name, nomes_planilha").order("id").range(de, ate), "as pessoas"),
    admin.from("integracao_estado").select("chave, valor").like("chave", "pipefacil:%"),
    buscarAReceber(admin),
    opcoes.notasDaAuditoria ? admin.from("auditoria_vendas").select("venda_id, nota").not("nota", "is", null) : Promise.resolve({ data: [] }),
  ]);
  if (negocios.error) throw new Error("Erro lendo os negócios: " + negocios.error.message);

  const pessoa = new Map(perfis.map((p) => [p.id, p.full_name ?? "(sem nome)"] as const));
  const membros: Record<string, string> = {};
  const logins: Record<string, string> = {};
  for (const e of estado.data ?? []) {
    if ((e.chave as string).endsWith(":membros")) Object.assign(membros, e.valor);
    if ((e.chave as string).endsWith(":perfis")) Object.assign(logins, e.valor);
  }
  const crm = (id: string | null | undefined) => (id ? pessoa.get(logins[id] ?? "") ?? membros[id] ?? null : null);

  const dealIds = Array.from(new Set(linhas.map((v) => v.crm_deal_id).filter((x): x is string => !!x)));
  const dealPor = new Map<string, DealDoCrm>();
  for (let i = 0; i < dealIds.length; i += 200) {
    const { data, error } = await admin.from("crm_deals").select("negocio_id, deal_id, sdr_user_id, closer_user_id, responsavel_user_id").in("deal_id", dealIds.slice(i, i + 200));
    if (error) throw new Error("Erro lendo os negócios do CRM: " + error.message);
    for (const d of data ?? []) dealPor.set(`${d.negocio_id}|${d.deal_id}`, d as DealDoCrm);
  }
  const faltaPor = new Map(registros.lista.map((r) => [r.venda_id, r] as const));
  const notaPor = new Map((notas.data ?? []).map((r) => [r.venda_id as string, r.nota as string] as const));

  const vendas: VendaLog[] = [];
  const empresas: EmpresaDoLog[] = [];
  for (const n of negocios.data ?? []) {
    const slug = n.slug as string;
    if (opcoes.somente && !opcoes.somente.has(slug)) continue;
    const empresa = { negocio: slug, empresa: (n.equipe_nome as string | null) || (n.nome as string) };
    empresas.push({ slug, nome: empresa.empresa });
    const doNegocio = linhas.filter((v) => v.negocio_id === n.id);
    if (slug === "matri") {
      vendas.push(...linhasDoMatri(doNegocio, empresa, pessoa));
    } else {
      vendas.push(...doNegocio.map((v) => linhaDoPortal(v, empresa, { pessoa, crm }, dealPor.get(`${v.negocio_id}|${v.crm_deal_id}`), faltaPor.get(v.id), notaPor.get(v.id))));
    }
    if (slug === "vorp-energy" && CRM_POR_NEGOCIO[slug]?.recebidoPeloCrm) {
      const leads = await tudo<LeadEnergy>(
        (de, ate) => admin.from("crm_deals").select("deal_id, negocio_id, status, stage_id, valor, nome, empresa, fechado_em, responsavel_user_id, telefone_hash, nome_tokens").eq("negocio_id", n.id).order("deal_id").range(de, ate),
        "os leads do Energy",
      );
      let deals: SunneDeal[] = [];
      let vendedores = new Map<string, SunneVendedor>();
      try {
        const rede = await redeSunneEmCache();
        deals = rede.deals;
        vendedores = vendedoresSunne(rede.organizacoes, perfis);
      } catch (e) {
        console.error("Log de Vendas sem a Sunne:", e);
        avisos.push("A Sunne não respondeu agora: do Energy aparecem só os Ganhos do Pipefácil. Atualize a página daqui a pouco.");
      }
      vendas.push(...linhasDoEnergy(deals, leads, vendedores, empresa, n.id as string, CRM_POR_NEGOCIO[slug].stagesGanhoVenda, crm));
    }
  }
  return { vendas, empresas, avisos };
}
