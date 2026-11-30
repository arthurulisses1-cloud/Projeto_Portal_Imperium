"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** "1.234,56" ou "1234.56" → número; vazio → null. */
function valorDigitado(texto: string): number | null {
  const t = texto.trim().replace(/[R$\s]/g, "");
  if (!t) return null;
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  if (!Number.isFinite(n) || n < 0) throw new Error("Valor de comissão inválido: " + texto);
  return Math.round(n * 100) / 100;
}

/**
 * Grava a revisão de um caso: explicação, decisão sobre a recorrência e, se preenchidos, os valores de comissão
 * corrigidos (comissao_ajustes, que a sincronização não sobrescreve). Só o Diretor.
 */
export async function salvarRevisao(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado.");
  const { data: eu } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (eu?.role !== "diretor") throw new Error("Só o Diretor faz a auditoria de comissão.");

  const vendaId = String(formData.get("venda_id") ?? "");
  const { data: venda, error: erroVenda } = await supabase.from("vendas").select("valor, mrr, valor_implantacao, tipo_contrato").eq("id", vendaId).single();
  if (erroVenda || !venda) throw new Error("Venda não encontrada.");

  const escolha = String(formData.get("recorrencia") ?? "");
  const recorrencia = escolha === "gera" || escolha === "nao_gera" ? escolha : null;
  const inicio = String(formData.get("recorrencia_inicio") ?? "");
  const nota = String(formData.get("nota") ?? "").trim() || null;
  const resolvido = String(formData.get("situacao")) === "resolvido";
  if (resolvido && !nota) throw new Error("Escreva a explicação antes de marcar como resolvido.");

  // Os valores são validados antes de qualquer gravação.
  const ajustes = formData.getAll("pessoa").map((p) => {
    const profileId = String(p);
    return { profileId, papel: String(formData.get("papel_" + profileId) ?? ""), valor: valorDigitado(String(formData.get("ajuste_" + profileId) ?? "")) };
  });

  const { error } = await supabase.from("auditoria_vendas").upsert(
    {
      venda_id: vendaId,
      resolvido,
      nota,
      recorrencia,
      recorrencia_inicio: recorrencia === "gera" && /^\d{4}-\d{2}$/.test(inicio) ? inicio + "-01" : null,
      dados: {
        valor: Number(venda.valor),
        mrr: venda.mrr === null ? null : Number(venda.mrr),
        implantacao: venda.valor_implantacao === null ? null : Number(venda.valor_implantacao),
        tipoContrato: venda.tipo_contrato,
      },
      revisado_por: user.id,
      revisado_em: new Date().toISOString(),
    },
    { onConflict: "venda_id" },
  );
  if (error) throw new Error("Não foi possível salvar (a migration 0124 já rodou?): " + error.message);

  const { data: atuais, error: erroAtuais } = await supabase.from("comissao_ajustes").select("profile_id, valor").eq("venda_id", vendaId);
  if (erroAtuais) throw new Error("Erro lendo os ajustes: " + erroAtuais.message);
  const valorAtual = new Map((atuais ?? []).map((a) => [a.profile_id as string, a.valor === null ? null : Number(a.valor)]));
  for (const a of ajustes) {
    const antes = valorAtual.get(a.profileId) ?? null;
    if (antes === a.valor) continue;
    // Campo apagado: volta ao cálculo automático, sem perder a marca de pagamento.
    const resultado =
      a.valor === null
        ? await supabase.from("comissao_ajustes").update({ valor: null }).eq("venda_id", vendaId).eq("profile_id", a.profileId)
        : await supabase
            .from("comissao_ajustes")
            .upsert({ venda_id: vendaId, profile_id: a.profileId, papel: a.papel || null, valor: a.valor }, { onConflict: "venda_id,profile_id" });
    if (resultado.error) throw new Error("Erro salvando o ajuste de comissão: " + resultado.error.message);
  }

  revalidatePath("/auditoria-comissao");
  revalidatePath("/comissao-negocio");
}
