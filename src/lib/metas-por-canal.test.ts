import { describe, expect, it } from "vitest";
import { metasPorCanal } from "./metas-por-canal";

describe("metas por canal", () => {
  it("reparte a meta pelos canais do forecast e soma de volta ao total", () => {
    const q = metasPorCanal("matchsales", 2026, 12, [{ canal: "outbound", qtd: 2, valor: 1000, mrr: 300 }, { canal: "alternativo", qtd: 1, valor: 500, mrr: 100 }])!;
    const soma = (campo: "metaRecebido" | "metaMrr") => q.linhas.reduce((s, l) => s + (l[campo] ?? 0), 0);
    expect(soma("metaRecebido")).toBeCloseTo(q.total.metaRecebido!);
    expect(soma("metaMrr")).toBeCloseTo(25000);
    expect(q.linhas.find((l) => l.canal === "outbound")).toMatchObject({ vendas: 2, recebido: 1000, mrr: 300 });
    expect(q.linhas.find((l) => l.canal === "alternativo")).toMatchObject({ metaRecebido: null, recebido: 500 });
    expect(q.total).toMatchObject({ vendas: 3, recebido: 1500, mrr: 400 });
  });

  it("Finance não tem MRR nem Referidos; Energy não tem quadro", () => {
    const q = metasPorCanal("vorp-finance", 2026, 12, [])!;
    expect(q.temMrr).toBe(false);
    expect(q.linhas.map((l) => l.canal)).toEqual(["outbound", "inbound"]);
    expect(metasPorCanal("vorp-energy", 2026, 12, [])).toBeNull();
  });
});
