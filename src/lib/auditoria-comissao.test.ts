import { describe, expect, it } from "vitest";
import { dadosMudaram, montarCasos, motivosAuditoria, type RevisaoAuditoria, type VendaAuditada } from "./auditoria-comissao";

const codigos = (valor: number, mrr: number | null, implantacao: number | null, tipoContrato: string | null, primeiroContrato = true) =>
  motivosAuditoria({ valor, mrr, implantacao, tipoContrato, primeiroContrato, temVendedor: true, outrosLancamentos: [] }).map((m) => m.codigo);

describe("motivosAuditoria", () => {
  it("não separa quem segue a regra: entrada ou contrato inteiro, com folga de arredondamento", () => {
    expect(codigos(4351, 351.05, 4000, "anual")).toEqual([]);
    expect(codigos(396.8, 396.8, null, "anual")).toEqual([]);
    expect(codigos(715, 119.2, null, "semestral")).toEqual([]);
    expect(codigos(2267.32, 105.61, 1000, "anual")).toEqual([]);
    expect(codigos(179, 179, null, "mensal")).toEqual([]);
  });
  it("separa o que foge da regra, com o motivo", () => {
    expect(codigos(2750, 456, 2500, "semestral")).toEqual(["abaixo_da_entrada"]);
    expect(codigos(650, 105.61, null, "anual")).toEqual(["parcial"]);
    expect(codigos(1500, 479, 1500, "mensal")).toEqual(["so_implantacao"]);
    expect(codigos(4260, 385.52, null, "anual")).toEqual(["pago_com_diferenca"]);
    expect(codigos(1267, 105, null, "anual")).toEqual(["acima"]);
    expect(codigos(1000, null, null, "anual")).toEqual(["sem_mrr"]);
    expect(codigos(1000, 100, null, null)).toEqual(["sem_tipo"]);
    expect(codigos(90, 100, null, "mensal", false)).toEqual(["recorrencia_diferente"]);
  });
  it("separa venda sem vendedor e cliente com mais de um lançamento", () => {
    const m = motivosAuditoria({ valor: 179, mrr: 179, implantacao: null, tipoContrato: "mensal", primeiroContrato: true, temVendedor: false, outrosLancamentos: [{ data: "2026-11-02", valor: 100 }] });
    expect(m.map((x) => x.codigo)).toEqual(["mais_de_um_lancamento", "sem_vendedor"]);
  });
});

describe("montarCasos", () => {
  const venda = (vendaId: string, over: Partial<VendaAuditada> = {}): VendaAuditada => ({
    vendaId,
    data: "2026-11-25",
    cliente: "Cliente " + vendaId,
    valor: 650,
    mrr: 105.61,
    implantacao: null,
    tipoContrato: "anual",
    primeiroContrato: true,
    temVendedor: true,
    ...over,
  });
  const revisao = (venda_id: string, valor: number): RevisaoAuditoria => ({
    venda_id,
    resolvido: true,
    nota: "ok",
    recorrencia: null,
    recorrencia_inicio: null,
    dados: { valor, mrr: 105.61, implantacao: null, tipoContrato: "anual" },
    revisado_em: "2026-11-30T12:00:00Z",
  });

  it("traz só o mês, com pendentes primeiro, e reabre quando os dados mudam", () => {
    const casos = montarCasos(
      [venda("a"), venda("b"), venda("c", { data: "2026-10-01" }), venda("d", { valor: 105.61 })],
      "2026-11",
      new Map([
        ["a", revisao("a", 650)],
        ["b", revisao("b", 500)], // revisado com outro valor
      ]),
    );
    expect(casos.map((c) => [c.vendaId, c.resolvido, c.mudou])).toEqual([
      ["b", false, true],
      ["a", true, false],
    ]);
  });
  it("compara os dados da revisão", () => {
    const atual = { valor: 10, mrr: 5, implantacao: null, tipoContrato: "anual" };
    expect(dadosMudaram({ ...atual, implantacao: 0 }, atual)).toBe(false);
    expect(dadosMudaram({ ...atual, tipoContrato: "mensal" }, atual)).toBe(true);
    expect(dadosMudaram(null, atual)).toBe(false);
  });
});
