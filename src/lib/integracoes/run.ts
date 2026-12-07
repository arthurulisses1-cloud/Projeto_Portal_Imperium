// Sincronização do realizado dos negócios: 3C Plus (alôs/conexões) + Pipefácil (etapas e vendas).
// Roda em /api/sync-integracoes com o service role. Cada fonte falha sozinha: um erro no
// Pipefácil não impede o 3C de gravar, e vice-versa.
import { diferencasDoEspelho } from "./espelho";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { hojeBR } from "@/lib/data-br";
import { CANAIS_OCASIONAIS, CRM_POR_NEGOCIO, INICIO_HISTORICO, INICIO_REALIZADO, TRESC_POR_NEGOCIO, type ConfigCrm } from "./config";
import { buscarLigacoesDoDia, contarAlosConexoes, contarPorPessoa, tentativasPorPessoa } from "./tresc";
import { Pipefacil, type AtividadePipefacil, type DealPipefacil } from "./pipefacil";
import { montarPerdidos } from "@/lib/perdidos";
import { regravarRealizadoKpis } from "@/lib/compromisso-time";
import { calcularFunilUnico, contarPorDia, creditarPessoas, dataBR, detalharVisoes, etapaBase, montarFollow, rankingPreVendas, vendasGanhas, type DealCrm, type EventoCrm } from "./realizado";
import { ETAPAS_COM_LISTA } from "./leads-funil";
import { montarAuditoria } from "./auditoria";
import { identidadesDosDeals } from "./contatos";
import type { LeadEtapa } from "@/lib/funil-negocio";

export type OpcoesSync = {
  /** Dias do 3C a recalcular a partir desta data (YYYY-MM-DD); padrão: ontem e hoje. */
  desde3c?: string;
  /** Cria/atualiza as vendas a partir dos Ganhos do Pipefácil (pace e comissão). */
  criarVendas?: boolean;
  /** Só calcula e devolve, sem gravar nada no banco. */
  simular?: boolean;
  /** Lê o histórico inteiro do CRM (desde o início da conta) em vez dos últimos 3 meses. Para a carga
   *  única do histórico antigo: sem ele, lead antigo que volta a andar parece chegar pela 1ª vez numa etapa. */
  historicoCompleto?: boolean;
  /** Só estes negócios (slugs). Sem lista: todos menos os de `syncSeparado`. */
  negocios?: string[];
  /** Mesmo que `negocios` (botão "Atualizar agora" do dashboard). */
  slugs?: string[];
  /** Quem disparou, para o registro (padrão: agendamento). */
  origem?: string;
};

type Resultado = Record<string, unknown>;

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

function somaDias(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function inicioDoMes(dia: string, deslocamento = 0): string {
  const [a, m] = dia.split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 1 + deslocamento, 1));
  return d.toISOString().slice(0, 10);
}

/** Lê em páginas de 1000. A consulta PRECISA ter .order() numa coluna única: sem ordem fixa o banco
 *  repete e pula linhas entre as páginas (era a causa dos "eventos faltando" da auditoria de 16/11/2026). */
async function lerTudo<T>(consulta: (de: number, ate: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await consulta(de, de + 999);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const TEXTO = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const NUMERO = (v: unknown) => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
};

/** Canal do lead; sem Canal preenchido, lead de formulário/anúncio conta como Tráfego Pago. */
export function canalDoDeal(d: Pick<DealPipefacil, "properties" | "tags" | "tracking">): string | null {
  const canal = TEXTO(d.properties?.canal_origem);
  if (canal) return canal;
  const tags = (d.tags ?? []).map((t) => t.name.toLowerCase());
  if (tags.some((t) => t.includes("tráfego pago") || t.includes("trafego pago") || t.includes("forms facebook"))) return "trafego";
  return null;
}

/** "Tipo de Contrato" do lead: o campo configurado ou a primeira propriedade com "tipo" e "contrato" no nome (texto ou lista). */
export function tipoDeContrato(p: Record<string, unknown>, chave?: string): string | null {
  const ler = (v: unknown): string | null => {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (Array.isArray(v)) return v.map(String).join(", ") || null;
    return null;
  };
  if (chave) return ler(p[chave]);
  const k = Object.keys(p).find((x) => /tipo/i.test(x) && /contrato/i.test(x));
  return k ? ler(p[k]) : null;
}

/** "Valor da implantação" do lead: o campo configurado ou, sem ele, a primeira propriedade com "implanta" ou "implementa" no nome (R$ 1.234,56 também vale). */
export function valorDaImplantacao(p: Record<string, unknown>, chave?: string): number | null {
  const ler = (v: unknown): number | null => {
    if (typeof v === "number") return Number.isFinite(v) ? v : null;
    if (typeof v !== "string" || !v.trim()) return null;
    const limpo = v.replace(/[^\d,.-]/g, "");
    const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
    return Number.isFinite(n) ? n : null;
  };
  if (chave) return ler(p[chave]);
  // No Pipefácil do Match o campo chega como "implementacao" (visto no card de 06/11); "implanta" cobre os demais nomes.
  const k = Object.keys(p).find((x) => /implanta|implementa/i.test(x));
  return k ? ler(p[k]) : null;
}

/** Id do co-responsável do lead (venda em dupla): lê coOwner (co-responsável) do lead. */
export function coResponsavelDoDeal(d: DealPipefacil): string | null {
  const id = (v: unknown): string | null => {
    if (typeof v === "string" && v.trim()) return v.trim();
    if (Array.isArray(v)) {
      for (const x of v) {
        const r = id(x);
        if (r) return r;
      }
      return null;
    }
    if (v && typeof v === "object") {
      const o = v as Record<string, unknown>;
      return id(o.userId ?? o.id ?? o.user_id);
    }
    return null;
  };
  // A API do Pipefácil devolve o co-responsável como "coOwner" ({ userId, name }) e "coOwnerUserId".
  const eh = (k: string) => /co[-_ ]?owner|co[-_ ]?respons|corespons/i.test(k);
  for (const fonte of [d as unknown as Record<string, unknown>, d.properties ?? {}]) {
    for (const [k, v] of Object.entries(fonte)) {
      if (eh(k)) {
        const r = id(v);
        if (r) return r;
      }
    }
  }
  return null;
}

function dealParaLinha(negocioId: string, d: DealPipefacil, cfg: ConfigCrm): DealCrm & Record<string, unknown> {
  const campos = cfg.campos;
  const p = d.properties ?? {};
  const produtos = Array.isArray(p.produtos) ? (p.produtos as unknown[]).map(String) : TEXTO(p.produtos) ? [String(p.produtos)] : null;
  return {
    negocio_id: negocioId,
    deal_id: d.id,
    seq: d.seq,
    pipeline_id: d.pipelineId,
    stage_id: d.stageId,
    status: d.status,
    canal: canalDoDeal(d),
    faturamento: campos.faturamento ? TEXTO(p[campos.faturamento]) : null,
    cargo: campos.cargo ? TEXTO(p[campos.cargo]) : null,
    tamanho_time: campos.tamanhoTime ? TEXTO(p[campos.tamanhoTime]) : null,
    valor: NUMERO(d.value),
    mrr: NUMERO(p[campos.mrr ?? "mrr"]),
    implantacao: valorDaImplantacao(p, campos.implantacao),
    tipo_contrato: tipoDeContrato(p, campos.tipoContrato),
    nome: d.name,
    empresa: d.company?.name ?? TEXTO(p.nome_empresa),
    produtos,
    responsavel_user_id: d.responsibleUserId,
    co_responsavel_user_id: coResponsavelDoDeal(d),
    closer_user_id: TEXTO(p.closer_usuario),
    sdr_user_id: TEXTO(p.sdr_usuario),
    criado_em: d.createdAt,
    fechado_em: d.closedAt,
    motivo_perda: TEXTO(d.lostReason),
    origem: campos.origem ? TEXTO(p[campos.origem]) : null,
    temperatura: cfg.follow ? TEXTO(p[cfg.follow.campoTemperatura]) : null,
    synced_at: new Date().toISOString(),
  };
}

function etapaDoEvento(a: AtividadePipefacil): string | null {
  if (a.type === "STAGE_CHANGED" && typeof a.changes?.to === "string") return a.changes.to;
  return a.metadata?.stageId ?? null;
}

// ---------------------------------------------------------------- 3C Plus

async function sync3c(supabase: SupabaseClient, negocioId: string, token: string, segundosConexao: number, desde: string, simular: boolean, agentes: Record<number, string> = {}, campanhas: Record<string, string> = {}) {
  const hoje = hojeBR();
  const dias: string[] = [];
  for (let d = desde; d <= hoje; d = somaDias(d, 1)) dias.push(d);
  const porDia: { data: string; tentativas: number; alos: number; conexoes: number; porPessoa: Map<string, { alos: number; conexoes: number }>; tentativasPessoa: Map<string, number> }[] = [];
  for (const dia of dias) {
    const ligacoes = await buscarLigacoesDoDia(token, dia);
    // Tentativas = toda ligação discada (o mesmo universo dos alôs); por pessoa, pela campanha do BDR.
    porDia.push({ data: dia, tentativas: ligacoes.length, ...contarAlosConexoes(ligacoes, segundosConexao), porPessoa: contarPorPessoa(ligacoes, segundosConexao, agentes), tentativasPessoa: tentativasPorPessoa(ligacoes, campanhas) });
  }
  if (!simular) {
    const agora = new Date().toISOString();
    const linha = (data: string, etapa: string, quantidade: number) => ({ negocio_id: negocioId, data, canal: "outbound", etapa, quantidade, fonte: "3c", synced_at: agora });
    // Total do time e, para o funil por pré-vendas, cada pessoa ("pv:<usuário do Pipefácil>:alos").
    const linhas = porDia.flatMap((d) => [
      linha(d.data, "tentativas", d.tentativas),
      linha(d.data, "alos", d.alos),
      linha(d.data, "conexoes", d.conexoes),
      ...Array.from(d.porPessoa, ([quem, c]) => [linha(d.data, `pv:${quem}:alos`, c.alos), linha(d.data, `pv:${quem}:conexoes`, c.conexoes)]).flat(),
      ...Array.from(d.tentativasPessoa, ([quem, n]) => linha(d.data, `pv:${quem}:tentativas`, n)),
    ]);
    for (const lote of chunk(linhas, 500)) {
      const { error } = await supabase.from("funil_realizado").upsert(lote, { onConflict: "negocio_id,data,canal,etapa" });
      if (error) throw new Error("Erro gravando 3C: " + error.message);
    }
  }
  return porDia.map(({ porPessoa, tentativasPessoa, ...d }) => ({ ...d, porPessoa: Object.fromEntries(porPessoa), tentativasPessoa: Object.fromEntries(tentativasPessoa) }));
}

// ---------------------------------------------------------------- Pipefácil

async function syncCrm(supabase: SupabaseClient, slug: string, negocioId: string, cfg: ConfigCrm, opts: OpcoesSync) {
  const token = process.env[cfg.tokenEnv];
  if (!token) throw new Error(`${cfg.tokenEnv} não configurado`);
  const api = new Pipefacil(token);
  const simular = !!opts.simular;

  // Tempo de cada fase, gravado ao fim em integracao_estado ("diagnostico:<negócio>:sync") para saber onde a sincronização demora.
  const comeco = Date.now();
  const fases: Record<string, number> = {};
  const marcar = (fase: string) => (fases[fase] = Math.round((Date.now() - comeco) / 1000));

  // 1) Espelho dos leads dos funis do negócio.
  const deals: DealPipefacil[] = [];
  for (const seq of cfg.pipelines) deals.push(...(await api.dealsDoFunil(seq)));
  marcar("leads");
  let nomesUsuarios: Record<string, string> = {};
  const linhasDeals = deals.map((d) => dealParaLinha(negocioId, d, cfg));
  // Identidade (códigos do telefone e do nome) para casar com a Sunne; só nos negócios que pedem.
  const identidade = cfg.identificarContato ? await identidadesDosDeals(deals, () => api.contatos()) : null;
  if (!simular) {
    // tamanho_time, motivo_perda e origem só são usados no cálculo e nas listas; crm_deals não tem essas colunas.
    const espelho = linhasDeals.map((d, i) => {
      const linha: Record<string, unknown> = { ...d };
      delete linha.tamanho_time;
      delete linha.co_responsavel_user_id;
      delete linha.motivo_perda;
      delete linha.origem;
      delete linha.temperatura;
      delete linha.implantacao;
      delete linha.tipo_contrato;
      if (identidade) {
        linha.telefone_hash = identidade.lista[i].telefoneHash;
        linha.nome_tokens = identidade.lista[i].nomeTokens;
      }
      return linha;
    });
    if (identidade) {
      await supabase.from("integracao_estado").upsert({ chave: `pipefacil:${slug}:identidade`, valor: identidade.cobertura, atualizado_em: new Date().toISOString() });
    }
    // Grava só o que mudou. Lead excluído ou que saiu dos funis do negócio deixa o espelho (a lista do dashboard lê daqui).
    const colunas = espelho.length > 0 ? Object.keys(espelho[0]).join(", ") : "deal_id";
    const noBanco = await lerTudo<Record<string, unknown>>((de, ate) => supabase.from("crm_deals").select(colunas).eq("negocio_id", negocioId).order("deal_id").range(de, ate) as never);
    const { gravar, apagar } = diferencasDoEspelho(noBanco, espelho);
    for (const lote of chunk(gravar, 500)) {
      const { error } = await supabase.from("crm_deals").upsert(lote, { onConflict: "negocio_id,deal_id" });
      if (error) throw new Error("Erro gravando leads do CRM: " + error.message);
    }
    for (const lote of chunk(apagar, 200)) {
      const { error } = await supabase.from("crm_deals").delete().eq("negocio_id", negocioId).in("deal_id", lote);
      if (error) throw new Error("Erro limpando leads antigos do CRM: " + error.message);
    }
    marcar("espelho");
    // Nome de cada usuário do Pipefácil (responsável e pré-vendas na lista de leads do dashboard).
    const membros = await api.membros();
    nomesUsuarios = Object.fromEntries(membros.map((m) => [m.userId, m.name]));
    await supabase.from("integracao_estado").upsert({
      chave: `pipefacil:${slug}:membros`,
      valor: nomesUsuarios,
      atualizado_em: new Date().toISOString(),
    });
  }

  // 2) Histórico dos últimos 3 meses, relido inteiro a cada execução (upsert por id evita duplicar).
  // Ler só o que veio depois da última leitura deixava buracos que nunca fechavam: a auditoria de
  // 16/11/2026 achou 401 de 1.654 mudanças de etapa faltando no banco. Reler tudo custa ~17 páginas
  // (~6 s) e corrige qualquer falha na execução seguinte.
  const chaveEstado = `pipefacil:${slug}:ultimo_evento`;
  const { data: estado } = await supabase.from("integracao_estado").select("valor").eq("chave", chaveEstado).maybeSingle();
  const ultimo = (estado?.valor as { em?: string } | null)?.em;
  const inicioHistorico = cfg.inicioHistorico ?? INICIO_HISTORICO;
  const tresMeses = `${inicioDoMes(hojeBR(), -3)}T00:00:00-03:00`;
  // O banco guarda tudo o que já foi lido; a carga completa (historicoCompleto) só precisa rodar uma vez.
  const janela = Date.parse(tresMeses) > Date.parse(inicioHistorico) ? tresMeses : inicioHistorico;
  // Funil próprio (Energy): o histórico é grande demais para reler a cada 15 min, e só o banco importa (sem ranking nem
  // auditoria). Relê os 2 dias antes do último evento guardado, o que cobre falhas de execuções anteriores.
  const doisDiasAntes = ultimo ? new Date(Date.parse(ultimo) - 2 * 86400000).toISOString() : null;
  const desde = opts.historicoCompleto ? "2020-01-01T00:00:00Z" : cfg.funilUnico && doisDiasAntes && Date.parse(doisDiasAntes) > Date.parse(janela) ? doisDiasAntes : janela;
  const atividades = await api.atividadesDesde(desde);
  marcar("historico");
  const idsDeals = new Set(deals.map((d) => d.id));
  const novosEventos = atividades
    .filter((a) => idsDeals.has(a.dealId))
    .map((a) => ({
      id: a.id,
      negocio_id: negocioId,
      deal_id: a.dealId,
      tipo: a.type,
      pipeline_id: a.metadata?.pipelineId ?? null,
      stage_id: etapaDoEvento(a),
      ocorrido_em: a.occurredAt,
    }));
  if (!simular) {
    for (const lote of chunk(novosEventos, 500)) {
      const { error } = await supabase.from("crm_eventos").upsert(lote, { onConflict: "id" });
      if (error) throw new Error("Erro gravando histórico do CRM: " + error.message);
    }
    const maisNovo = atividades.reduce<string | null>((m, a) => (!m || a.occurredAt > m ? a.occurredAt : m), ultimo ?? null);
    if (maisNovo) {
      await supabase.from("integracao_estado").upsert({ chave: chaveEstado, valor: { em: maisNovo }, atualizado_em: new Date().toISOString() });
    }
  }

  // 3) Recalcula o realizado do mês corrente e do anterior com todo o histórico guardado.
  const eventosBanco = simular
    ? []
    : await lerTudo<EventoCrm>((de, ate) =>
        supabase.from("crm_eventos").select("deal_id, stage_id, ocorrido_em, tipo, pipeline_id").eq("negocio_id", negocioId).order("id").range(de, ate),
      );
  const vistos = new Set<string>();
  const eventos: EventoCrm[] = [];
  for (const e of [...eventosBanco, ...novosEventos]) {
    const k = `${e.deal_id}|${e.stage_id}|${e.ocorrido_em}`;
    if (vistos.has(k)) continue;
    vistos.add(k);
    eventos.push({ deal_id: e.deal_id, stage_id: e.stage_id, ocorrido_em: e.ocorrido_em, tipo: e.tipo ?? null, pipeline_id: e.pipeline_id ?? null });
  }
  const hoje = hojeBR();
  const mesAnterior = inicioDoMes(hoje, -1);
  const inicio = mesAnterior < INICIO_REALIZADO ? INICIO_REALIZADO : mesAnterior;
  const fimExcl = inicioDoMes(hoje, 1);
  // Negócio com funil próprio (Energy): as etapas do funil do CRM, sem divisão por canal.
  // Responsável de cada lead em cada evento do histórico relido (ranking, auditoria).
  const responsaveis = new Map<string, [string, string][]>();
  for (const a of [...atividades].sort((x, y) => Date.parse(x.occurredAt) - Date.parse(y.occurredAt))) {
    if (!a.metadata?.responsibleUserId) continue;
    const h = responsaveis.get(a.dealId) ?? [];
    h.push([a.occurredAt, a.metadata.responsibleUserId]);
    responsaveis.set(a.dealId, h);
  }
  // Negócio com funil próprio (Energy): guarda os perdidos com o motivo, que só a API informa (crm_deals não tem a
  // coluna). Falha aqui não derruba a sincronização.
  if (!simular && cfg.funilUnico) {
    try {
      const etapas = new Map<string, string>();
      for (const f of await api.funis()) for (const st of f.stages ?? []) etapas.set(st.id, st.name);
      const leads = montarPerdidos(linhasDeals, eventos, etapas, (id) => (id ? nomesUsuarios[id] ?? null : null));
      const agora = new Date().toISOString();
      const { error } = await supabase.from("integracao_estado").upsert({ chave: `perdidos:${slug}`, valor: { atualizado_em: agora, leads }, atualizado_em: agora });
      if (error) throw new Error(error.message);
    } catch (e) {
      console.error(`perdidos (${slug}) falharam:`, e);
    }
  }
  // Funis por canal: a visão padrão e as visões ("Leads do mês", MQL/não MQL) saem da mesma passada.
  const visoesTime = cfg.funilUnico ? [] : detalharVisoes(linhasDeals, eventos, cfg, inicio, fimExcl);
  // Cada contagem também na visão do pré-vendas que a leva ("pv:<id>:…"), para o filtro do Dashboard.
  const visoes = [...visoesTime, ...creditarPessoas(visoesTime, eventos, cfg, responsaveis)];
  const contagens = cfg.funilUnico ? calcularFunilUnico(linhasDeals, eventos, cfg.funilUnico, inicio, fimExcl) : contarPorDia(visoes);
  if (!simular && visoes.length > 0) {
    // Lista de leads de cada número (agendadas, realizadas, propostas, vendas), por mês e visão.
    const nome = (id: string | null) => (id ? nomesUsuarios[id] ?? null : null);
    const porMes = new Map<string, Record<string, LeadEtapa[]>>();
    for (const v of visoes) {
      if (!ETAPAS_COM_LISTA.includes(etapaBase(v.etapa))) continue;
      const mes = v.data.slice(0, 7);
      const doMes = porMes.get(mes) ?? {};
      const k = `${v.canal}|${v.etapa}`;
      const responsavel = nome(v.deal.responsavel_user_id);
      const sdr = nome(v.deal.sdr_user_id);
      (doMes[k] ??= []).push({ id: v.deal.deal_id, nome: v.deal.nome || v.deal.empresa || "(sem nome)", responsavel, preVendas: sdr && sdr !== responsavel ? sdr : null, data: v.data, origem: v.deal.origem ?? null, faturamento: v.deal.faturamento ?? null });
      porMes.set(mes, doMes);
    }
    // Ranking de pré-vendas (agendadas e realizadas, todos os leads e canais): quem era o responsável no
    // momento do agendamento, pelo histórico relido (cada evento traz o responsável daquele instante).
    const padrao = visoes.filter((v) => !v.etapa.includes(":"));
    for (let mes = inicio.slice(0, 7); mes < fimExcl.slice(0, 7); mes = inicioDoMes(`${mes}-01`, 1).slice(0, 7)) {
      const ranking = rankingPreVendas(padrao.filter((v) => v.data.startsWith(mes)), eventos, cfg, responsaveis);
      const valor = Object.fromEntries(
        Object.entries(ranking).map(([etapa, pessoas]) => [etapa, pessoas.map((p) => ({ nome: (p.pessoa && nomesUsuarios[p.pessoa]) || "Sem responsável", total: p.leads.length, leads: p.leads }))]),
      );
      await supabase.from("integracao_estado").upsert({ chave: `ranking:${slug}:${mes}`, valor, atualizado_em: new Date().toISOString() });
    }
    // Cards de valor do Dashboard (negócios com follow): vendido de cada mês e follow de agora.
    if (cfg.follow) {
      const valor = { atualizado_em: new Date().toISOString(), ...montarFollow(linhasDeals, eventos, cfg, responsaveis, visoesTime) };
      await supabase.from("integracao_estado").upsert({ chave: `follow:${slug}`, valor, atualizado_em: valor.atualizado_em });
    }
    for (let mes = inicio.slice(0, 7); mes < fimExcl.slice(0, 7); mes = inicioDoMes(`${mes}-01`, 1).slice(0, 7)) {
      const lista = porMes.get(mes) ?? {};
      for (const l of Object.values(lista)) l.sort((a, b) => a.data.localeCompare(b.data));
      await supabase.from("integracao_estado").upsert({ chave: `leads_funil:${slug}:${mes}`, valor: lista, atualizado_em: new Date().toISOString() });
    }
  }
  if (!simular) {
    const { error: limpar } = await supabase
      .from("funil_realizado")
      .delete()
      .eq("negocio_id", negocioId)
      .eq("fonte", "pipefacil")
      .gte("data", inicio)
      .lt("data", fimExcl);
    if (limpar) throw new Error("Erro limpando realizado do CRM: " + limpar.message);
    const agora = new Date().toISOString();
    // Os canais ocasionais vão por último e à parte: sem a migration 0123 o banco os recusa (23514), e isso não
    // pode derrubar a gravação dos demais.
    const ocasionais = new Set<string>(CANAIS_OCASIONAIS);
    const principais = contagens.filter((c) => !ocasionais.has(c.canal));
    for (const lote of [...chunk(principais, 500), ...chunk(contagens.filter((c) => ocasionais.has(c.canal)), 500)]) {
      const { error } = await supabase
        .from("funil_realizado")
        .insert(lote.map((c) => ({ negocio_id: negocioId, ...c, fonte: "pipefacil", synced_at: agora })));
      if (error?.code === "23514" && ocasionais.has(lote[0].canal)) {
        console.error("canais ocasionais fora do funil_realizado (migration 0123 não aplicada):", error.message);
        continue;
      }
      if (error) throw new Error("Erro gravando realizado do CRM: " + error.message);
    }
  }

  // 4) Vendas a partir dos Ganhos (negócio com recebidoPeloCrm lê o Ganho direto do espelho: sem vendas).
  const inicioVendas = cfg.inicioVendas ?? INICIO_REALIZADO;
  // Dono da venda: o responsável no momento do último Ganho do funil de vendas (o histórico relido
  // a cada execução cobre os últimos 3 meses; antes disso vale o responsável atual).
  const responsavelNoGanho = new Map<string, string>();
  for (const a of [...atividades].sort((x, y) => Date.parse(x.occurredAt) - Date.parse(y.occurredAt))) {
    const etapa = etapaDoEvento(a);
    if (a.metadata?.responsibleUserId && etapa && cfg.stagesGanhoVenda.includes(etapa)) responsavelNoGanho.set(a.dealId, a.metadata.responsibleUserId);
  }
  const ganhas = cfg.recebidoPeloCrm ? [] : vendasGanhas(linhasDeals, eventos, cfg, responsavelNoGanho).filter((g) => g.data >= inicioVendas);

  // 5) Base da Auditoria comercial (Dados → Auditoria): leads que chegaram a Reunião Agendada, com campos,
  // marcos (mesma regra do Dashboard), situação da reunião e linha do tempo.
  if (!simular && !cfg.funilUnico) {
    const etapas = new Map<string, { nome: string; funil: string }>();
    for (const f of await api.funis()) for (const st of f.stages ?? []) etapas.set(st.id, { nome: st.name, funil: f.name });
    // Texto do CRM de cada opção (BANT): falha aqui não derruba a auditoria.
    const rotulos: Record<string, Record<string, string>> = {};
    try {
      for (const c of await api.camposDosLeads()) if (c.options?.length) rotulos[c.slug] = Object.fromEntries(c.options.map((o) => [o.value, o.label]));
    } catch (e) {
      console.error(`rótulos dos campos (${slug}) falharam:`, e);
    }
    const leads = montarAuditoria({
      rotulos,
      deals: linhasDeals,
      extras: new Map(deals.map((d) => [d.id, d])),
      eventos,
      cfg,
      etapas,
      responsaveis,
      vendedores: responsavelNoGanho,
      nomes: nomesUsuarios,
    });
    await supabase.from("integracao_estado").upsert({
      chave: `auditoria:${slug}`,
      valor: { atualizado_em: new Date().toISOString(), leads },
      atualizado_em: new Date().toISOString(),
    });
  }
  let vendas: Resultado = { ganhas: ganhas.length, criadas: 0, atualizadas: 0, removidas: 0, semVinculo: [] as string[] };
  if (opts.criarVendas && !simular) vendas = await sincronizarVendas(supabase, api, negocioId, ganhas, cfg.emailsAlternativos, slug);
  // O realizado do compromisso (reuniões, recebido, MRR) acompanha o CRM: regrava os últimos dias, sem depender de a pessoa abrir a tela.
  if (!simular && !cfg.funilUnico) {
    try {
      const desdeCompromisso = dataBR(new Date(Date.now() - 10 * 86400000).toISOString());
      const n = await regravarRealizadoKpis(supabase, { id: negocioId, slug }, desdeCompromisso, dataBR(new Date().toISOString()));
      if (n > 0) console.log(`compromisso (${slug}): ${n} linhas de realizado regravadas`);
    } catch (e) {
      console.error(`regravar realizado do compromisso (${slug}) falhou:`, e);
    }
  }

  if (!simular) {
    marcar("fim");
    await supabase.from("integracao_estado").upsert({ chave: `diagnostico:${slug}:sync`, valor: { leads: deals.length, eventosLidos: atividades.length, segundos: fases }, atualizado_em: new Date().toISOString() });
  }
  const semCanal = linhasDeals.filter((d) => !d.canal).length;
  return {
    leads: deals.length,
    semCanal,
    eventosNovos: novosEventos.length,
    historicoDesde: desde,
    realizado: contagens,
    vendas: { ...vendas, lista: ganhas },
  };
}

async function sincronizarVendas(
  supabase: SupabaseClient,
  api: Pipefacil,
  negocioId: string,
  ganhas: ReturnType<typeof vendasGanhas>,
  emailsAlternativos: Record<string, string> = {},
  slug?: string,
) {
  // Vínculo Pipefácil → portal pelo e-mail de login.
  const membros = await api.membros();
  const emailPorUsuario = new Map(membros.filter((m) => m.email).map((m) => [m.userId, m.email!.toLowerCase()]));
  const perfilPorEmail = new Map<string, string>();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error("Erro lendo usuários: " + error.message);
    for (const u of data.users) if (u.email) perfilPorEmail.set(u.email.toLowerCase(), u.id);
    if (data.users.length < 1000) break;
  }
  const perfil = (userId: string | null) => {
    const email = userId ? emailPorUsuario.get(userId) : undefined;
    if (!email) return null;
    const alternativo = emailsAlternativos[email]?.toLowerCase();
    return perfilPorEmail.get(email) ?? (alternativo ? perfilPorEmail.get(alternativo) ?? null : null);
  };
  // Usuário do Pipefácil → perfil do portal (pelo e-mail), para as telas que procuram a pessoa no CRM
  // (visão do SDR: pace, no-show e RQA). Sem isso, elas casam pelo nome.
  if (slug) {
    const perfis = Object.fromEntries(membros.map((m) => [m.userId, perfil(m.userId)] as const).filter(([, p]) => !!p));
    await supabase.from("integracao_estado").upsert({ chave: `pipefacil:${slug}:perfis`, valor: perfis, atualizado_em: new Date().toISOString() });
  }

  const { data: existentes, error: erroExist } = await supabase
    .from("vendas")
    .select("id, crm_deal_id")
    .eq("negocio_id", negocioId)
    .not("crm_deal_id", "is", null);
  if (erroExist) throw new Error("Erro lendo vendas do CRM: " + erroExist.message);
  const idPorDeal = new Map((existentes ?? []).map((v) => [v.crm_deal_id as string, v.id as string]));

  let criadas = 0;
  let atualizadas = 0;
  const semVinculo: string[] = [];
  const manter = new Set<string>();
  for (const g of ganhas) {
    // Vendedor sem login no portal (e-mail do Pipefácil sem conta): a venda entra sem dono (conta no
    // recebido do negócio, sem comissão de closer) e fica listada em semVinculo.
    const closer = perfil(g.closer_user_id);
    if (!closer) semVinculo.push(g.cliente ?? g.deal_id);
    const sdr = perfil(g.sdr_user_id);
    const campos = {
      negocio_id: negocioId,
      profile_id: closer,
      indicador_id: sdr && sdr !== closer ? sdr : null,
      papel: "closer",
      tipo: "individual",
      origem: "pipefacil",
      canal: g.canal,
      ...(g.canal_origem ? { canal_origem: g.canal_origem } : {}),
      valor: g.valor,
      valor_antecipado: g.valor,
      mrr: g.mrr,
      primeiro_contrato: true, // funis de entrada só trabalham primeira venda (monetização é outro funil)
      data: g.data,
      cliente: g.cliente,
      produto: g.produto,
      lancamento_manual: false,
      crm_deal_id: g.deal_id,
      synced_at: new Date().toISOString(),
    };
    manter.add(g.deal_id);
    const id = idPorDeal.get(g.deal_id);
    // Valor da implantação (migration 0116): só vai quando preenchido; sem a coluna, grava a venda sem ele.
    const semColunaImplantacao = (e: { code?: string } | null) => e?.code === "42703" || e?.code === "PGRST204";
    // Dupla (migration 0121): o co-responsável divide a comissão do fechamento com o responsável.
    const coCloser = perfil(g.co_responsavel_user_id);
    const extras = {
      ...(g.implantacao != null ? { valor_implantacao: g.implantacao } : {}),
      ...(g.tipo_contrato ? { tipo_contrato: g.tipo_contrato } : {}),
      ...(coCloser && coCloser !== closer ? { co_closer_id: coCloser } : {}),
    };
    const comImplantacao = Object.keys(extras).length > 0 ? { ...campos, ...extras } : campos;
    // Sem a migration 0113 (vendas.profile_id opcional), venda sem dono é recusada pelo banco: fica de fora.
    // Sem a migration 0115 (canal "alternativo" e canal_origem) ou 0123 ("eventos"), a venda desses canais é recusada.
    const semDonoRecusada = (e: { code?: string } | null) =>
      (!closer && e?.code === "23502") || ((g.canal === "alternativo" || g.canal === "eventos") && (e?.code === "23514" || e?.code === "42703" || e?.code === "PGRST204"));
    if (id) {
      // Na atualização, o co-responsável também é limpo quando saiu do card no Pipefácil (co_closer_id nulo).
      let { error } = await supabase.from("vendas").update({ ...comImplantacao, co_closer_id: coCloser && coCloser !== closer ? coCloser : null }).eq("id", id);
      if (error && semColunaImplantacao(error)) ({ error } = await supabase.from("vendas").update(comImplantacao).eq("id", id));
      if (error && comImplantacao !== campos && semColunaImplantacao(error)) ({ error } = await supabase.from("vendas").update(campos).eq("id", id));
      if (semDonoRecusada(error)) continue;
      if (error) throw new Error("Erro atualizando venda do CRM: " + error.message);
      atualizadas += 1;
    } else {
      let { error } = await supabase.from("vendas").insert(comImplantacao);
      if (error && comImplantacao !== campos && semColunaImplantacao(error)) ({ error } = await supabase.from("vendas").insert(campos));
      if (semDonoRecusada(error)) {
        manter.delete(g.deal_id);
        continue;
      }
      if (error) throw new Error("Erro criando venda do CRM: " + error.message);
      criadas += 1;
    }
  }
  // Ganho desfeito no CRM: a venda sai do portal.
  const remover = Array.from(idPorDeal.entries())
    .filter(([deal]) => !manter.has(deal))
    .map(([, id]) => id);
  if (remover.length > 0) {
    const { error } = await supabase.from("vendas").delete().in("id", remover);
    if (error) throw new Error("Erro removendo venda do CRM: " + error.message);
  }
  return { ganhas: ganhas.length, criadas, atualizadas, removidas: remover.length, semVinculo };
}

// ---------------------------------------------------------------- orquestração

export async function runSyncIntegracoes(opts: OpcoesSync = {}): Promise<Resultado> {
  const supabase = createAdminClient();
  const hoje = hojeBR();
  // Sem lista, roda todos menos os de sincronização separada (chamados com ?negocio=slug).
  const lista = opts.negocios ?? opts.slugs;
  const slugs = Array.from(new Set([...Object.keys(TRESC_POR_NEGOCIO), ...Object.keys(CRM_POR_NEGOCIO)])).filter((s) =>
    lista ? lista.includes(s) : !CRM_POR_NEGOCIO[s]?.syncSeparado,
  );
  const { data: negocios } = await supabase.from("negocios").select("id, slug").in("slug", slugs);
  const resultado: Resultado = {};
  const erros: string[] = [];

  // Negócios em paralelo (contas separadas), para caber no tempo da função.
  await Promise.all(
    (negocios ?? []).map(async (n) => {
      const r: Resultado = {};
      const c3 = TRESC_POR_NEGOCIO[n.slug];
      if (c3) {
        const token = process.env[c3.tokenEnv];
        try {
          if (!token) throw new Error(`${c3.tokenEnv} não configurado`);
          r.tresc = await sync3c(supabase, n.id, token, c3.segundosConexao, opts.desde3c ?? somaDias(hoje, -1), !!opts.simular, c3.agentes, c3.campanhas);
        } catch (e) {
          const msg = `${n.slug}/3c: ${e instanceof Error ? e.message : String(e)}`;
          erros.push(msg);
          r.tresc = { erro: msg };
        }
      }
      const crm = CRM_POR_NEGOCIO[n.slug];
      if (crm) {
        try {
          r.crm = await syncCrm(supabase, n.slug, n.id, crm, opts);
        } catch (e) {
          const msg = `${n.slug}/pipefacil: ${e instanceof Error ? e.message : String(e)}`;
          erros.push(msg);
          r.crm = { erro: msg };
        }
      }
      resultado[n.slug] = r;
    }),
  );

  // Diagnóstico temporário (Acrópole): todos os funis do Pipefácil e o que mudou hoje nos que o portal não lê (canal de parcerias).
  if (!opts.simular && slugs.includes("vorp")) {
    try {
      const cfg = CRM_POR_NEGOCIO.vorp;
      const token = process.env[cfg.tokenEnv];
      if (token) {
        const api = new Pipefacil(token);
        const funis = await api.funis();
        const lidos = new Set(cfg.pipelines);
        const resumo = funis.map((f) => ({ seq: f.seq, nome: f.name, lido: lidos.has(f.seq), etapas: f.stages.map((s) => s.name) }));
        const hojeIso = hoje;
        const doDia: Record<string, unknown>[] = [];
        for (const f of funis.filter((x) => !lidos.has(x.seq) && /parc|parce|network|evento|social/i.test(x.name))) {
          const deals = await api.dealsDoFunil(f.seq);
          for (const d of deals) {
            const criado = d.createdAt?.slice(0, 10);
            if (criado === hojeIso || (d.closedAt ?? "").slice(0, 10) === hojeIso) doDia.push({ funil: f.name, seq: d.seq, criado: d.createdAt, etapa: f.stages.find((s) => s.id === d.stageId)?.name ?? null, responsavel: d.responsibleUserId });
          }
        }
        await supabase.from("integracao_estado").upsert({ chave: "diagnostico:vorp:funis", valor: { funis: resumo, doDiaNosNaoLidos: doDia }, atualizado_em: new Date().toISOString() });
      }
    } catch (e) {
      console.error("diagnóstico da Acrópole falhou:", e);
    }
  }

  // Diagnóstico temporário (Energy): lista dos negócios de GD fechados no mês, sem nome nem contato, para conferir os kWh. Remover depois.
  if (!opts.simular && slugs.includes("vorp-energy")) {
    try {
      const { lerRedeSunne } = await import("@/lib/sunne");
      const rede = await lerRedeSunne();
      const mesAtual = hoje.slice(0, 7);
      const fechados = rede.deals
        .filter((d) => d.isClosed && d.closedAt && new Date(d.closedAt).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }).startsWith(mesAtual))
        .map((d) => ({ id: d.id.slice(0, 8), fechado: d.closedAt, perdido: d.isLost, etapa: d.stageKey, consumoMedio: d.averageConsumption, kwhCompensavel: d.compensableKwh ?? null, primeiraFatura: d.referenceValue ?? null }));
      await supabase.from("integracao_estado").upsert({ chave: "diagnostico:vorp-energy:fechados_mes", valor: { mes: mesAtual, total: rede.deals.length, fechados }, atualizado_em: new Date().toISOString() });
    } catch (e) {
      console.error("diagnóstico do Energy falhou:", e);
    }
  }

  if (!opts.simular) {
    await supabase.from("sync_log").insert({
      fonte: "integracoes:3c+pipefacil",
      status: erros.length ? "erro" : "ok",
      detalhe: [opts.origem, ...erros].filter(Boolean).join(" | ") || null,
    });
  }
  return { ok: erros.length === 0, erros, ...resultado };
}
