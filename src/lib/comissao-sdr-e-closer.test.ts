import { describe, expect, it } from "vitest";
import { comissaoDaVenda, indicadorDaVenda, VORP_SDR_E_CLOSER } from "@/lib/comissao-negocio";

const [DEAL] = Array.from(VORP_SDR_E_CLOSER);
const venda = { indicador_id: null, profile_id: "jorge", crm_deal_id: DEAL };

describe("Acrópole: venda feita sozinho com SDR + closer", () => {
  it("quem fechou leva também o % de pré-vendas, só nas vendas marcadas", () => {
    expect(indicadorDaVenda("vorp", venda)).toBe("jorge");
    expect(indicadorDaVenda("vorp", { ...venda, crm_deal_id: "outro" })).toBeNull();
    expect(indicadorDaVenda("matchsales", venda)).toBeNull();
    expect(indicadorDaVenda("vorp", { ...venda, indicador_id: "sdr" })).toBe("sdr");
  });

  it("inbound de 13.000: 3% de closer + 2% de SDR; a parte do Diretor não muda", () => {
    const linhas = comissaoDaVenda(
      "vorp",
      { id: "v", valor: 13000, canal: "inbound", closerId: "jorge", closerCargo: "sdr", indicadorId: indicadorDaVenda("vorp", venda) },
      { headId: null, diretorId: "dir" },
    );
    expect(linhas.map((l) => [l.beneficiarioId, l.papel, l.valor])).toEqual([["jorge", "closer", 390], ["jorge", "sdr", 260], ["dir", "diretor", 390]]);
  });

  it("Torque Ferramentas (gestão de tráfego do Diretor): R$ 2.000 inbound paga 3% + 2% + 3% a ele", () => {
    const linhas = comissaoDaVenda(
      "vorp",
      { id: "t", valor: 2000, canal: "inbound", closerId: "dir", closerCargo: "diretor", indicadorId: indicadorDaVenda("vorp", { profile_id: "dir", crm_deal_id: "63a66866-5dea-42f9-a00f-43492b70a9b2" }) },
      { headId: null, diretorId: "dir" },
    );
    expect(linhas.map((l) => [l.papel, l.valor])).toEqual([["closer", 60], ["sdr", 40], ["diretor", 60]]);
  });
});
