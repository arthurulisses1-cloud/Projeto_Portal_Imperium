import { describe, expect, it } from "vitest";
import { comissaoDaVenda, CRM_NA_VORP, type ContextoNegocio, type LinhaComissao, type VendaParaComissao } from "@/lib/comissao-negocio";
import { contratosDoMes, partesDaRecorrencia, type VendaRecorrente } from "@/lib/recorrencia-mes";
import { montarCarteira, recorrenciaDaVenda } from "@/lib/sdr-negocio";

const [ANUAL, COM_PARCELAS] = Object.keys(CRM_NA_VORP);
const ctx: ContextoNegocio = { headId: null, diretorId: "dir" };
const venda = (p: Partial<VendaParaComissao>): VendaParaComissao => ({ id: "v", valor: 0, canal: "inbound", closerId: "closer", closerCargo: "closer", indicadorId: null, ...p });
const somaPor = (linhas: LinhaComissao[]) =>
  Object.fromEntries(["closer", "co", "bdr", "dir"].map((id) => [id, Math.round(linhas.filter((l) => l.beneficiarioId === id).reduce((s, l) => s + l.valor, 0) * 100) / 100]));

describe("CRM vendido pela Acrópole (plano dos Galácticos)", () => {
  it("CRM anual em dupla no inbound: 4% cada + excedente da implantação; os 2% são do Diretor, sem os 3% da Acrópole", () => {
    const linhas = comissaoDaVenda("vorp", venda({ valor: 23200, coCloserId: "co", crm: CRM_NA_VORP[ANUAL] }), ctx);
    expect(somaPor(linhas)).toEqual({ closer: 1243, co: 1243, bdr: 0, dir: 464 });
  });

  it("CRM + outro produto: CRM com BDR (5/5/2) e o restante na regra da Acrópole", () => {
    // O BDR também é o co-responsável no CRM: entra uma vez só, como BDR.
    const linhas = comissaoDaVenda("vorp", venda({ valor: 7897, canal: "outbound", indicadorId: "bdr", coCloserId: "bdr", crm: CRM_NA_VORP[COM_PARCELAS] }), ctx);
    expect(somaPor(linhas)).toEqual({ closer: 449.85, co: 0, bdr: 404.85, dir: 202.94 });
  });

  const linha: VendaRecorrente = { id: "v", data: "2026-11-30", cliente: "Cliente A", crm_deal_id: COM_PARCELAS, valor: 7897, mrr: 396.9, canal: "outbound", profile_id: "closer", co_closer_id: "bdr", indicador_id: "bdr", primeiro_contrato: true, valor_antecipado: 7897 };

  it("11 mensalidades do CRM, de 12/2026 a 10/2027, só sobre a mensalidade", () => {
    expect(contratosDoMes("vorp", [linha], "2026-11")).toEqual([]);
    expect(contratosDoMes("vorp", [linha], "2026-12")[0]).toMatchObject({ base: 396.9, rotulo: "CRM · mensalidade 1 de 11" });
    expect(contratosDoMes("vorp", [linha], "2027-10")[0].rotulo).toBe("CRM · mensalidade 11 de 11");
    expect(contratosDoMes("vorp", [linha], "2027-11")).toEqual([]);
    const partes = partesDaRecorrencia("vorp", contratosDoMes("vorp", [linha], "2026-12")[0], ctx, "closer", "outbound");
    expect(partes.map((p) => [p.profileId, p.valor]).sort()).toEqual([["bdr", 19.85], ["closer", 19.85], ["dir", 7.94]]);
  });

  it("a carteira mostra 5% para quem fechou e para o BDR", () => {
    for (const [id, papel] of [["closer", "closer"], ["bdr", "sdr"]]) {
      const [c] = montarCarteira([linha], id, "2026-12-10", () => 3, "vorp");
      expect(c).toMatchObject({ papel, pct: 5, dupla: false, ativo: true, parcela: { valor: 396.9, quantidade: 11, atual: 1 } });
    }
  });

  it("CRM anual antecipado não tem recorrência antes da renovação", () => {
    const anual = { ...linha, crm_deal_id: ANUAL, valor: 23200, mrr: null };
    expect(contratosDoMes("vorp", [anual], "2026-12")).toEqual([]);
    const texto = recorrenciaDaVenda({ recebido: 23200, mrr: null, tipoContrato: null, implantacao: null, primeiroContrato: true, data: "2026-11-30", crmNaVorp: CRM_NA_VORP[ANUAL] }, "2026-11-30", "vorp");
    expect(texto).toEqual({ gera: false, texto: "Não · CRM pago 12 meses, só se renovar a partir de 11/2027" });
  });
});
