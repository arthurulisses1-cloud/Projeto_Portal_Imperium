"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hojeBR } from "@/lib/data-br";
import { buscarItensAReceber } from "@/lib/a-receber-mes";
import { buscarAReceber } from "@/lib/comissao-a-receber";

/** "1.234,56" ou "1234.56" → número; vazio → null. */
function valorDigitado(texto: string): number | null {
  const t = texto.trim().replace(/[R$\s]/g, "");
  if (!t) return null;
  const n = Number(t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t);
  if (!Number.isFinite(n) || n < 0) throw new Error("Valor inválido: " + texto);
  return Math.round(n * 100) / 100;
}

async function clienteDoDiretor() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Não autenticado.");
  const { data: eu } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (eu?.role !== "diretor") throw new Error("Só o Diretor faz a auditoria de comissão.");
  return { supabase, user };
}

/**
 * Grava a revisão de um caso: explicação, decisão sobre a recorrência e, se preenchidos, os valores de comissão
 * corrigidos (comissao_ajustes, que a sincronização não sobrescreve). Só o Diretor.
 */
export async function salvarRevisao(formData: FormData) {
  const { supabase, user } = await clienteDoDiretor();

  const vendaId = String(formData.get("venda_id") ?? "");
  const { data: venda, error: erroVenda } = await supabase.from("vendas").select("negocio_id, cliente, data, valor, mrr, valor_implantacao, tipo_contrato").eq("id", vendaId).single();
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

  // "Ainda falta receber": o formulário só manda os campos enquanto o valor não foi liberado.
  const temRestante = formData.has("falta_valor");
  const falta = temRestante ? valorDigitado(String(formData.get("falta_valor") ?? "")) : null;
  const mesPrevisto = String(formData.get("falta_mes") ?? "");
  if (falta && (!/^\d{4}-\d{2}$/.test(mesPrevisto) || mesPrevisto <= String(venda.data).slice(0, 7))) {
    throw new Error("Escolha o mês previsto do restante, depois do mês da venda.");
  }
  const { lista: registros, semTabela: semRestante } = await buscarAReceber(createAdminClient());
  if (falta && semRestante) throw new Error("Para registrar o que falta receber, rode a migration 0126 no banco.");
  const registro = registros.find((r) => r.venda_id === vendaId);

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

  if (temRestante && !semRestante && !registro?.liberado_mes) {
    const gravacao = falta
      ? await supabase.from("comissao_a_receber").upsert(
          {
            venda_id: vendaId,
            negocio_id: venda.negocio_id,
            cliente: venda.cliente,
            // O recebido na venda é o do primeiro registro: o CRM pode passar a mostrar o total depois.
            valor_na_venda: registro?.valor_na_venda ?? Number(venda.valor),
            valor: falta,
            mes_previsto: mesPrevisto + "-01",
            atualizado_por: user.id,
            atualizado_em: new Date().toISOString(),
          },
          { onConflict: "venda_id" },
        )
      : registro
        ? await supabase.from("comissao_a_receber").delete().eq("venda_id", vendaId).is("liberado_mes", null)
        : { error: null };
    if (gravacao.error) throw new Error("Erro salvando o que falta receber: " + gravacao.error.message);
  }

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

/** Confirma que o restante de uma venda entrou (a comissão dele vai para o mês) ou desfaz. Uma venda por vez. */
export async function liberarRestante(formData: FormData) {
  const { supabase, user } = await clienteDoDiretor();
  const vendaId = String(formData.get("venda_id") ?? "");
  const mes = String(formData.get("mes") ?? "");
  const operacao = String(formData.get("operacao") ?? "");
  if (!vendaId || !/^\d{4}-\d{2}$/.test(mes) || !["liberar", "desfazer"].includes(operacao)) throw new Error("Dados inválidos.");
  if (mes > hojeBR().slice(0, 7)) throw new Error("Não dá para liberar em um mês que ainda não começou.");

  let mudanca: Record<string, unknown> = { liberado_mes: null, liberado_em: null, valores: [] };
  if (operacao === "liberar") {
    const item = (await buscarItensAReceber(createAdminClient(), mes)).itens.find((i) => i.venda_id === vendaId && !i.liberado_mes);
    if (!item) throw new Error("Esse valor não está aguardando neste mês. Atualize a página.");
    if (mes <= item.dataVenda.slice(0, 7)) throw new Error("A liberação é em um mês depois do da venda.");
    // Os valores são calculados no servidor e ficam gravados.
    mudanca = {
      liberado_mes: mes + "-01",
      liberado_em: new Date().toISOString(),
      valores: item.partes.map((p) => ({ profile_id: p.profileId, papel: p.papel, pct: p.pct, valor: p.valor })),
    };
  }
  const { data, error } = await supabase
    .from("comissao_a_receber")
    .update({ ...mudanca, atualizado_por: user.id, atualizado_em: new Date().toISOString() })
    .eq("venda_id", vendaId)
    .select("venda_id");
  if (error || !data?.length) throw new Error("Não foi possível salvar a liberação: " + (error?.message ?? "registro não encontrado"));

  revalidatePath("/auditoria-comissao");
  revalidatePath("/comissao-negocio");
}
