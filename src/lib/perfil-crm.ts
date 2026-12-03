// Quem é, no portal, o nome (ou e-mail) que o CRM guarda como responsável, e as contas inválidas do Energy por pessoa.
// Fica à parte da gestão à vista para o compromisso individual e a reconciliação do Energy usarem a mesma regra.
import type { SupabaseClient } from "@supabase/supabase-js";
import { CRM_POR_NEGOCIO } from "@/lib/integracoes/config";
import type { PerdidosGravados } from "@/lib/perdidos";

export const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export type PerfilCrm = { id: string; nome: string; /** Outros nomes do perfil (nomes_planilha). */ apelidos?: string[] };

/** "alexander.silveira@sunne.com.br" vira "alexander silveira": o Pipefácil mostra o e-mail quando o usuário não tem nome. */
const nomeDoEmail = (t: string) => (t.includes("@") ? t.split("@")[0].replace(/[._\-+]+/g, " ") : t);

/**
 * Perfil do portal de um nome do CRM (ex.: "Fernando César F. Honorato" ou "alexander.silveira@sunne.com.br"): nome ou apelido
 * igual ou, se não houver, o único perfil que tem o primeiro e o último nome do CRM (pura). null = não achou ou ficou ambíguo.
 */
export function perfilDoNomeCrm(nomeCrm: string, perfis: PerfilCrm[]): { id: string; nome: string } | null {
  const alvo = semAcento(nomeDoEmail(nomeCrm));
  // Cada perfil entra uma vez por nome (o principal e os apelidos); o resultado só vale se apontar para um único perfil.
  const entradas = perfis.flatMap((p) => [p.nome, ...(p.apelidos ?? [])].filter(Boolean).map((n) => ({ id: p.id, perfil: p, nome: n })));
  const unico = (lista: typeof entradas) => {
    const ids = new Set(lista.map((e) => e.id));
    return ids.size === 1 ? { id: lista[0].id, nome: lista[0].perfil.nome } : null;
  };
  const igual = entradas.filter((e) => semAcento(e.nome) === alvo);
  if (igual.length > 0) return unico(igual);
  const tokens = alvo.split(" ").filter(Boolean);
  const primeiro = tokens[0];
  const ultimo = tokens[tokens.length - 1];
  if (!primeiro) return null;
  const candidatos = entradas.filter((e) => {
    const t = semAcento(e.nome).split(" ").filter(Boolean);
    return t.includes(primeiro) && (tokens.length === 1 || t.includes(ultimo));
  });
  if (candidatos.length > 0) return unico(candidatos);
  // O nome do CRM pode ser mais completo que o do perfil ("Silvio de Azevedo Rocha Filho" x "Silvio de Azevedo").
  const contidos = entradas.filter((e) => {
    const t = semAcento(e.nome).split(" ").filter(Boolean);
    return t.length >= 2 && t.every((x) => tokens.includes(x));
  });
  return contidos.length > 0 ? unico(contidos) : null;
}

/**
 * Contas inválidas do Energy: leads perdidos por um dos motivos de conta inviável (consumo baixo, baixa renda, projeto solar…),
 * que o time manda direto para a perda em vez de subir a conta. Contadas por perfil do responsável (pura). `periodo` é um
 * prefixo de data: "2026-12" para o mês, "2026-12-03" para o dia.
 */
export function invalidasPorPerfil(leads: { motivo: string | null; responsavel: string | null; perdidoEm: string }[], periodo: string, motivos: readonly string[], perfis: PerfilCrm[]): Map<string, number> {
  const inviaveis = new Set(motivos.map(semAcento));
  const out = new Map<string, number>();
  for (const l of leads) {
    if (!l.perdidoEm.startsWith(periodo) || !l.motivo || !inviaveis.has(semAcento(l.motivo)) || !l.responsavel) continue;
    const p = perfilDoNomeCrm(l.responsavel, perfis);
    if (p) out.set(p.id, (out.get(p.id) ?? 0) + 1);
  }
  return out;
}

/** Leitura dos perdidos do Energy e dos motivos de conta inviável, para somar às contas subidas. */
export async function lerPerdidosEnergy(admin: SupabaseClient): Promise<{ leads: PerdidosGravados["leads"]; motivos: string[] }> {
  const { data } = await admin.from("integracao_estado").select("valor").eq("chave", "perdidos:vorp-energy").maybeSingle();
  return { leads: ((data?.valor as PerdidosGravados | null)?.leads ?? []), motivos: CRM_POR_NEGOCIO["vorp-energy"]?.funilUnico?.contaPorPerda?.motivos ?? [] };
}
