// Vorp Energy: contas subidas pelo funil Inside Sales do Pipefácil (decisão do Diretor, 03/12/2026). Lead que está na etapa
// Conta Coletada (ou além) conta como conta subida do responsável pelo lead, mesmo que a conta ainda não tenha sido criada na
// Sunne, e também a conta inviável mandada direto para a perda (baixa renda, consumo baixo…), no dia da perda. O lead conta uma
// vez só, no primeiro dia em que chegou lá; o que já tem negócio igual na Sunne fica com a contagem da Sunne (sem duplicar).
import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { CRM_POR_NEGOCIO } from "@/lib/integracoes/config";
import { dataBR } from "@/lib/integracoes/realizado";
import { casarLeads, type IdentidadeLead } from "@/lib/identidade";
import type { PerdidosGravados } from "@/lib/perdidos";
import { perfilDoNomeCrm } from "@/lib/perfil-crm";
import type { SunneDeal } from "@/lib/sunne";

const SLUG = "vorp-energy";
/** O que se precisa de um negócio da Sunne para reconhecer o mesmo lead. */
type NegocioSunneMin = { identidade?: SunneDeal["identidade"]; createdAt?: string };
const norm = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export type ContaPipefacil = {
  dealId: string;
  /** Primeiro dia (Brasília) em que chegou em Conta Coletada ou além, ou em que foi perdido por conta inviável. */
  dia: string;
  /** true = o lead foi perdido por motivo de conta inviável (baixa renda, consumo baixo…): é conta inválida, tenha passado ou não por Conta Coletada. */
  inviavel: boolean;
  profileId: string | null;
  identidade: IdentidadeLead;
};

async function lerContasPipefacil(): Promise<ContaPipefacil[]> {
  const admin = createAdminClient();
  const cfg = CRM_POR_NEGOCIO[SLUG];
  const funil = cfg?.funilUnico;
  if (!funil || !funil.contaPorPerda) return [];
  const posConta = funil.etapas.findIndex((e) => e.chave === funil.contaPorPerda!.etapa);
  const etapas = funil.etapas.slice(posConta).flatMap((e) => e.stages);
  const desde = cfg.inicioHistorico ?? "2026-11-01T00:00:00-03:00";
  const { data: negocio } = await admin.from("negocios").select("id").eq("slug", SLUG).maybeSingle();
  if (!negocio) return [];

  // Primeiro instante em que cada lead chegou em Conta Coletada ou numa etapa à frente.
  const chegada = new Map<string, string>();
  for (let de = 0; ; de += 1000) {
    const { data } = await admin.from("crm_eventos").select("deal_id, ocorrido_em").eq("negocio_id", negocio.id).in("stage_id", etapas).gte("ocorrido_em", desde).order("ocorrido_em").range(de, de + 999);
    for (const e of data ?? []) if (!chegada.has(e.deal_id as string)) chegada.set(e.deal_id as string, e.ocorrido_em as string);
    if (!data || data.length < 1000) break;
  }
  // Perdidos por conta inviável: contam no dia da perda, se não chegaram antes.
  const { data: estado } = await admin.from("integracao_estado").select("valor").eq("chave", `perdidos:${SLUG}`).maybeSingle();
  const motivos = new Set(funil.contaPorPerda.motivos.map(norm));
  const perdaDia = new Map<string, string>();
  for (const l of ((estado?.valor as PerdidosGravados | null)?.leads ?? [])) if (l.motivo && motivos.has(norm(l.motivo)) && l.perdidoEm >= desde.slice(0, 10)) perdaDia.set(l.id, l.perdidoEm);

  const dias = new Map<string, { dia: string; inviavel: boolean }>();
  chegada.forEach((t, id) => dias.set(id, { dia: dataBR(t), inviavel: perdaDia.has(id) }));
  perdaDia.forEach((dia, id) => {
    const a = dias.get(id);
    if (!a || dia < a.dia) dias.set(id, { dia, inviavel: true });
  });
  const ids = Array.from(dias.keys());
  // Usuário do Pipefácil → perfil do portal: pelo e-mail de login (perfis) e, na falta, pelo nome do usuário (membros).
  const [{ data: perfis }, { data: membros }, { data: portal }] = await Promise.all([
    admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${SLUG}:perfis`).maybeSingle(),
    admin.from("integracao_estado").select("valor").eq("chave", `pipefacil:${SLUG}:membros`).maybeSingle(),
    admin.from("profiles").select("id, full_name, nomes_planilha").eq("ativo", true),
  ]);
  const porEmail = (perfis?.valor ?? {}) as Record<string, string>;
  const nomes = (membros?.valor ?? {}) as Record<string, string>;
  const perfisCrm = (portal ?? []).map((p) => ({ id: p.id as string, nome: p.full_name as string, apelidos: (p.nomes_planilha as string[] | null) ?? [] }));
  const perfilDoUsuario = (userId: string) => porEmail[userId] ?? (nomes[userId] ? perfilDoNomeCrm(nomes[userId], perfisCrm)?.id ?? null : null);

  const out: ContaPipefacil[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data } = await admin.from("crm_deals").select("deal_id, responsavel_user_id, telefone_hash, nome_tokens").eq("negocio_id", negocio.id).in("deal_id", ids.slice(i, i + 200));
    for (const d of data ?? []) {
      const m = dias.get(d.deal_id as string);
      if (!m) continue;
      out.push({
        dealId: d.deal_id as string,
        dia: m.dia,
        inviavel: m.inviavel,
        profileId: d.responsavel_user_id ? perfilDoUsuario(d.responsavel_user_id as string) : null,
        identidade: { telefoneHash: (d.telefone_hash as string | null) ?? null, nomeTokens: (d.nome_tokens as string[] | null) ?? [] },
      });
    }
  }
  return out;
}

/** Leitura com cache curto: várias telas (compromisso de cada pessoa, gestão à vista) pedem na mesma hora. */
export const contasPipefacilEmCache = unstable_cache(lerContasPipefacil, ["energy-contas-pipefacil-v1"], { revalidate: 60, tags: ["sunne", "pipefacil"] });

/**
 * Contas do Inside Sales por pessoa num período (prefixo de data: "2026-12-03" ou "2026-12"). `total` = contas que a Sunne ainda não conta
 * (mesmo telefone e nome em comum com um negócio da Sunne = já contado lá). `invalidas` = dessas, as perdidas por conta inviável.
 * `reclassificadas` = contas que a Sunne já conta como subidas mas o Pipefácil perdeu por motivo inviável: saem das válidas e viram
 * inválidas (o total de subidas não muda).
 */
export function contasPipefacilPorPessoa(contas: ContaPipefacil[], negociosSunne: NegocioSunneMin[], periodo: string): Map<string, { total: number; invalidas: number; reclassificadas: number }> {
  const porTelefone = new Map<string, NegocioSunneMin[]>();
  for (const d of negociosSunne) {
    const t = d.identidade?.telefoneHash;
    if (t) porTelefone.set(t, [...(porTelefone.get(t) ?? []), d]);
  }
  const out = new Map<string, { total: number; invalidas: number; reclassificadas: number }>();
  for (const c of contas) {
    if (!c.profileId) continue;
    const iguais = (c.identidade.telefoneHash ? porTelefone.get(c.identidade.telefoneHash) ?? [] : []).filter((s) => { const r = casarLeads(c.identidade, s.identidade!); return r === "forte" || r === "provavel"; });
    const atual = out.get(c.profileId) ?? { total: 0, invalidas: 0, reclassificadas: 0 };
    if (iguais.length > 0) {
      // Já conta na Sunne: se o Pipefácil perdeu o lead por conta inviável, a conta da Sunne passa de válida para inválida.
      if (c.inviavel && iguais.some((s) => !s.createdAt || s.createdAt.startsWith(periodo) || c.dia.startsWith(periodo))) atual.reclassificadas += 1;
      else continue;
    } else if (c.dia.startsWith(periodo)) {
      atual.total += 1;
      if (c.inviavel) atual.invalidas += 1;
    } else continue;
    out.set(c.profileId, atual);
  }
  return out;
}
