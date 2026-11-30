import { describe, expect, it } from "vitest";
import { partesDoRestante, type ContextoNegocio, type VendaParaComissao } from "@/lib/comissao-negocio";
import { aReceberDoMes, crmComRestante, recebidoNaVenda } from "@/lib/comissao-a-receber";

const registro = { valor_na_venda: 2750, valor: 2750 };
const ctx: ContextoNegocio = { headId: "head", diretorId: "dir" };
const venda: VendaParaComissao = { id: "v", valor: 2750, canal: "inbound", closerId: "closer", closerCargo: "executivo", indicadorId: null, implantacao: 2500 };

describe("venda paga em partes", () => {
  it("o mês da venda fica no que tinha entrado, mesmo com o total no CRM", () => {
    expect(recebidoNaVenda(2750, registro)).toBe(2750);
    expect(recebidoNaVenda(5500, registro)).toBe(2750);
    expect(recebidoNaVenda(1000, registro)).toBe(1000);
    expect(recebidoNaVenda(5500, undefined)).toBe(5500);
    expect(crmComRestante(2750, registro)).toBe(false);
    expect(crmComRestante(5500, registro)).toBe(true);
  });

  it("aguardando aparece do mês previsto em diante; liberado só no mês da liberação", () => {
    const aguardando = { mes_previsto: "2026-12-01", liberado_mes: null };
    expect(aReceberDoMes([aguardando], "2026-11")).toEqual([]);
    expect(aReceberDoMes([aguardando], "2026-12")).toHaveLength(1);
    expect(aReceberDoMes([aguardando], "2027-01")).toHaveLength(1);
    const liberado = { mes_previsto: "2026-12-01", liberado_mes: "2027-01-01" };
    expect(aReceberDoMes([liberado], "2026-12")).toEqual([]);
    expect(aReceberDoMes([liberado], "2027-01")).toHaveLength(1);
    expect(aReceberDoMes([liberado], "2027-02")).toEqual([]);
  });

  it("comissão do restante: o % normal sobre o que falta", () => {
    expect(partesDoRestante("matchsales", venda, ctx, 2750).map((p) => [p.profileId, p.valor])).toEqual([["closer", 220], ["head", 55]]);
  });

  it("a faixa de implantação conta uma vez só no contrato", () => {
    // Implantação de 4.000: a primeira parte (2.750) já passou 250 do teto; o restante leva os outros 1.250.
    const partes = partesDoRestante("matchsales", { ...venda, implantacao: 4000 }, ctx, 2750);
    // Closer: 8% de (2.750 - 1.250) + metade de 1.250.
    expect(partes.find((p) => p.profileId === "closer")?.valor).toBe(745);
    expect(partes.find((p) => p.profileId === "head")?.valor).toBe(55);
  });
});
