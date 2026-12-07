import { describe, expect, it } from "vitest";
import { diferencasDoEspelho } from "./espelho";

const linha = (deal_id: string, extra: Record<string, unknown> = {}) => ({ deal_id, stage_id: "s1", status: "open", valor: 10, produtos: null, criado_em: "2026-12-01T10:00:00.000Z", fechado_em: null, synced_at: "agora", ...extra });

describe("diferenças do espelho do CRM", () => {
  it("não regrava o que só mudou de formato", () => {
    const banco = [linha("a", { criado_em: "2026-12-01T10:00:00+00:00", valor: "10", synced_at: "ontem" })];
    expect(diferencasDoEspelho(banco, [linha("a")])).toEqual({ gravar: [], apagar: [] });
  });

  it("grava o novo e o que mudou de etapa; apaga o que saiu", () => {
    const r = diferencasDoEspelho([linha("a"), linha("b"), linha("c")], [linha("a"), linha("b", { stage_id: "s2" }), linha("d")]);
    expect(r.gravar.map((l) => l.deal_id)).toEqual(["b", "d"]);
    expect(r.apagar).toEqual(["c"]);
  });

  it("leitura vazia não apaga a base", () => {
    expect(diferencasDoEspelho([linha("a")], []).apagar).toEqual([]);
  });
});
