import { describe, expect, it } from "vitest";
import { contasFinance, origemFinance } from "@/lib/composicao-finance";

const moeda = (v: number) => `R$${v}`;

describe("composição da comissão do Finance", () => {
  it("mostra recebido, pago ao cliente, margem e deságio", () => {
    expect(origemFinance({ recebido: 8000, valorCliente: 100000 }, moeda)).toBe("Recebido R$8000 · pago ao cliente R$100000 · margem de 6% = R$6000 · deságio R$2000");
    expect(origemFinance({ recebido: 4000, valorCliente: null }, moeda)).toContain("sem deságio");
  });

  it("separa as contas da margem e do deságio, com a função", () => {
    const itens = [
      { tipo: "base" as const, pct: 5, base: 6000, papel: "head" as const, ajustado: false },
      { tipo: "desagio" as const, pct: 10, base: 2000, papel: "head" as const, ajustado: false },
    ];
    expect(contasFinance(itens, "base", moeda)).toEqual(["5% de R$6000 (liderança)"]);
    expect(contasFinance(itens, "desagio", moeda)).toEqual(["10% de R$2000 (liderança)"]);
    expect(contasFinance([{ ...itens[0], ajustado: true }], "base", moeda)).toEqual(["valor definido"]);
  });
});
