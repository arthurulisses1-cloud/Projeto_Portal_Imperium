import { describe, expect, it } from "vitest";
import { montarPerdidos, resumirPerdidos, SEM_MOTIVO, type DealParaPerda } from "@/lib/perdidos";

const deal = (x: Partial<DealParaPerda>): DealParaPerda => ({
  deal_id: "d1", status: "lost", stage_id: "perdido", nome: "Padaria", empresa: null, responsavel_user_id: "u1",
  fechado_em: "2026-11-20T12:00:00Z", motivo_perda: "Sem interesse", ...x,
});
const eventos = [
  { deal_id: "d1", stage_id: "conectados", ocorrido_em: "2026-11-10T12:00:00Z" },
  { deal_id: "d1", stage_id: "conta", ocorrido_em: "2026-11-15T12:00:00Z" },
  { deal_id: "d1", stage_id: "perdido", ocorrido_em: "2026-11-20T12:00:00Z" },
];
const etapas = new Map([["conectados", "Conectados"], ["conta", "Conta Coletada"]]);
const pessoa = (id: string | null) => (id === "u1" ? "Ana" : null);

describe("perdidos do CRM", () => {
  it("guarda o motivo, o responsável e a etapa de antes da perda", () => {
    expect(montarPerdidos([deal({})], eventos, etapas, pessoa)).toEqual([
      { id: "d1", nome: "Padaria", motivo: "Sem interesse", responsavel: "Ana", perdidoEm: "2026-11-20", etapaAntes: "Conta Coletada" },
    ]);
  });

  it("deixa de fora quem não está perdido e aceita lead sem motivo e sem histórico", () => {
    const r = montarPerdidos([deal({ deal_id: "x", motivo_perda: "  " }), deal({ deal_id: "y", status: "open" })], [], etapas, pessoa);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ motivo: null, etapaAntes: null });
  });

  it("resume o mês juntando grafias do mesmo motivo", () => {
    const base = montarPerdidos([deal({})], eventos, etapas, pessoa)[0];
    const r = resumirPerdidos([base, { ...base, id: "2", motivo: "sem  interesse " }, { ...base, id: "3", motivo: null }, { ...base, id: "4", perdidoEm: "2026-12-01" }], "2026-11");
    expect(r.total).toBe(3);
    expect(r.comMotivo).toBe(2);
    expect(r.motivos).toEqual([{ rotulo: "Sem interesse", qtd: 2 }, { rotulo: SEM_MOTIVO, qtd: 1 }]);
    expect(r.pessoas[0]).toMatchObject({ rotulo: "Ana", qtd: 3, semMotivo: 1 });
    expect(r.etapas[0].motivos[0].qtd).toBe(2);
  });
});
