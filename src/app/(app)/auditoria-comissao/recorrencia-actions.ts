"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hojeBR } from "@/lib/data-br";
import { buscarRecorrenciasDoMes } from "@/lib/recorrencia-mes";

const SITUACOES = ["confirmada", "nao_recebida", "saiu", "pendente"];

/** Valida UMA recorrência do mês (não existe aprovação em lote). Só o Diretor. Os valores são recalculados no servidor. */
export async function validarRecorrencia(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado.");
  const { data: eu } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (eu?.role !== "diretor") throw new Error("Só o Diretor valida a recorrência.");

  const negocioId = String(formData.get("negocio_id") ?? "");
  const chave = String(formData.get("chave") ?? "");
  const mes = String(formData.get("mes") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!/^\d{4}-\d{2}$/.test(mes) || !SITUACOES.includes(status) || !negocioId || !chave) throw new Error("Dados inválidos.");
  if (mes > hojeBR().slice(0, 7)) throw new Error("Não dá para validar um mês que ainda não começou.");

  if (status === "pendente") {
    const { error } = await supabase.from("recorrencia_validacoes").delete().eq("negocio_id", negocioId).eq("chave", chave).eq("mes", mes + "-01");
    if (error) throw new Error("Não foi possível desfazer: " + error.message);
  } else {
    const { itens } = await buscarRecorrenciasDoMes(createAdminClient(), Number(mes.slice(0, 4)), Number(mes.slice(5, 7)));
    const item = itens.find((i) => i.negocioId === negocioId && i.chave === chave);
    if (!item) throw new Error("Essa recorrência não está mais na lista do mês. Atualize a página.");
    const { error } = await supabase.from("recorrencia_validacoes").upsert(
      {
        negocio_id: negocioId,
        chave,
        mes: mes + "-01",
        status,
        cliente: item.cliente,
        base: item.base,
        valores: item.partes.map((p) => ({ profile_id: p.profileId, papel: p.papel, pct: p.pct, valor: p.valor })),
        validado_por: user.id,
        validado_em: new Date().toISOString(),
      },
      { onConflict: "negocio_id,chave,mes" },
    );
    if (error) throw new Error("Não foi possível salvar (a migration 0125 já rodou?): " + error.message);
  }

  revalidatePath("/auditoria-comissao");
  revalidatePath("/comissao-negocio");
}
