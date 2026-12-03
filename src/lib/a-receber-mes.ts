// Valores a receber de um mês, com quanto cada pessoa leva quando o Diretor liberar.
import type { SupabaseClient } from "@supabase/supabase-js";
import { canalComissaoMatch, FINANCE_LIDERES_OUTRA_BU, MATCH_COMISSAO_10_SEMPRE, partesDoRestante, type Canal, type ContextoNegocio, type VendaParaComissao } from "@/lib/comissao-negocio";
import { aReceberDoMes, buscarAReceber, crmComRestante, type AReceber } from "@/lib/comissao-a-receber";

export type ItemAReceber = AReceber & {
  negocioNome: string;
  /** AAAA-MM-DD da venda. */
  dataVenda: string;
  valorNoCrm: number;
  crmAtualizado: boolean;
  /** Liberado: o que foi gravado; aguardando: o cálculo de hoje. */
  partes: { profileId: string; nome: string; papel: string; pct: number; valor: number }[];
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/** Cliente de serviço. `mes` = AAAA-MM. */
export async function buscarItensAReceber(admin: SupabaseClient, mes: string): Promise<{ itens: ItemAReceber[]; semTabela: boolean }> {
  const { lista, semTabela } = await buscarAReceber(admin);
  const doMes = aReceberDoMes(lista, mes);
  if (doMes.length === 0) return { itens: [], semTabela };

  const ids = Array.from(new Set(doMes.map((r) => r.negocio_id)));
  const [{ data: negocios }, vendas, { data: membros }, { data: perfis }] = await Promise.all([
    admin.from("negocios").select("id, slug, nome, equipe_nome").in("id", ids),
    admin.from("vendas").select("id, data, valor, mrr, canal, profile_id, indicador_id, co_closer_id, valor_implantacao, crm_deal_id").in("id", doMes.map((r) => r.venda_id)),
    admin.from("profile_negocios").select("negocio_id, profile_id, cargo").in("negocio_id", ids),
    admin.from("profiles").select("id, full_name, role, ativo"),
  ]);
  if (vendas.error) throw new Error("Erro lendo as vendas com valor a receber: " + vendas.error.message);
  const vendaPor = new Map((vendas.data ?? []).map((v) => [v.id as string, v] as const));
  const deals = (vendas.data ?? []).map((v) => v.crm_deal_id as string | null).filter((d): d is string => !!d);
  const { data: etapas } = deals.length ? await admin.from("crm_deals").select("deal_id, stage_id").in("deal_id", deals) : { data: [] };
  const etapaPor = new Map((etapas ?? []).map((d) => [d.deal_id as string, d.stage_id as string]));

  const nomePor = new Map((perfis ?? []).map((p) => [p.id as string, p.full_name as string]));
  const diretorId = ((perfis ?? []).find((p) => p.role === "diretor" && p.ativo)?.id as string | undefined) ?? null;
  const comissao10 = new Set((perfis ?? []).filter((p) => MATCH_COMISSAO_10_SEMPRE.includes(p.full_name as string)).map((p) => p.id as string));
  const lideresOutraBu = new Set((perfis ?? []).filter((p) => FINANCE_LIDERES_OUTRA_BU.includes(p.full_name as string)).map((p) => p.id as string));

  const itens: ItemAReceber[] = [];
  for (const r of doMes) {
    const v = vendaPor.get(r.venda_id);
    const n = (negocios ?? []).find((x) => x.id === r.negocio_id);
    if (!v || !n) continue;
    const slug = n.slug as string;
    const doNegocio = (membros ?? []).filter((m) => m.negocio_id === n.id);
    const head = doNegocio.find((m) => m.cargo === "head");
    const ctx: ContextoNegocio = {
      headId: head && head.profile_id !== diretorId ? (head.profile_id as string) : null,
      diretorId,
      membrosIds: new Set(doNegocio.map((m) => m.profile_id as string)),
      comissao10Sempre: comissao10,
      lideresOutraBu,
    };
    const canal = (v.canal as Canal | null) ?? null;
    const venda: VendaParaComissao = {
      id: v.id as string,
      valor: r.valor_na_venda,
      canal: slug === "matchsales" ? canalComissaoMatch(canal, v.crm_deal_id ? etapaPor.get(v.crm_deal_id as string) : undefined) : canal,
      closerId: v.profile_id as string,
      closerCargo: (doNegocio.find((m) => m.profile_id === v.profile_id)?.cargo as string | undefined) ?? null,
      indicadorId: (v.indicador_id as string | null) ?? null,
      coCloserId: (v.co_closer_id as string | null) ?? null,
      mrr: num(v.mrr),
      implantacao: num(v.valor_implantacao),
      primeiroContrato: true,
    };
    const partes = r.liberado_mes
      ? r.valores.map((x) => ({ profileId: x.profile_id, papel: x.papel, pct: Number(x.pct), valor: Number(x.valor) }))
      : partesDoRestante(slug, venda, ctx, r.valor);
    itens.push({
      ...r,
      negocioNome: (n.equipe_nome as string | null) || (n.nome as string),
      dataVenda: v.data as string,
      valorNoCrm: Number(v.valor),
      crmAtualizado: crmComRestante(Number(v.valor), r),
      partes: partes.map((p) => ({ ...p, nome: nomePor.get(p.profileId) ?? "—" })),
    });
  }
  return { itens: itens.sort((a, b) => (a.cliente ?? "").localeCompare(b.cliente ?? "", "pt-BR")), semTabela };
}
