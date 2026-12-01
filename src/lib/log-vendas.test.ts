import { describe, expect, it } from "vitest";
import { filtrarLog, linhaDoPortal, linhasDoEnergy, linhasDoMatri, totaisDoLog, type LeadEnergy, type LinhaVenda, type Nomes } from "@/lib/log-vendas";
import type { SunneDeal } from "@/lib/sunne";

const acropole = { negocio: "vorp", empresa: "Acrópole" };
const pessoas = new Map([["bruno", "Bruno"], ["ryq", "Ryquelme"], ["jorge", "Jorge"]]);
const nomes: Nomes = { pessoa: pessoas, crm: (id) => ({ "crm-jorge": "Jorge", "crm-fora": "Pessoa sem login" })[id ?? ""] ?? null };
const venda = (x: Partial<LinhaVenda>): LinhaVenda => ({ id: "v1", negocio_id: "n", data: "2026-11-30", cliente: "Cliente", valor: 1000, mrr: null, profile_id: "bruno", ...x });
const falta = { venda_id: "v1", negocio_id: "n", cliente: null, valor_na_venda: 1000, valor: 500, mes_previsto: "2026-12-01", liberado_mes: null, valores: [] };

describe("log de vendas: tabela do portal", () => {
  it("mostra o pré-vendas mesmo quando é quem fechou", () => {
    const l = linhaDoPortal(venda({ profile_id: "jorge" }), acropole, nomes, { sdr_user_id: "crm-jorge", closer_user_id: "crm-jorge", responsavel_user_id: null });
    expect(l.sdr).toBe("Jorge");
    expect(l.closers).toEqual(["Jorge"]);
  });

  it("lista a dupla e usa o indicador como SDR", () => {
    const l = linhaDoPortal(venda({ co_closer_id: "ryq", indicador_id: "ryq", mrr: "396.9", valor_implantacao: 3000, produto: "implementacao_crm" }), acropole, nomes);
    expect(l.closers).toEqual(["Bruno", "Ryquelme"]);
    expect(l.sdr).toBe("Ryquelme");
    expect(l.mrr).toBe(396.9);
    expect(l.detalhes).toContain("implementacao crm");
    expect(l.detalhes.some((d) => d.startsWith("implantação"))).toBe(true);
  });

  it("responsável sem login aparece pelo nome do CRM, com aviso", () => {
    const l = linhaDoPortal(venda({ profile_id: null }), acropole, nomes, { sdr_user_id: null, closer_user_id: null, responsavel_user_id: "crm-fora" });
    expect(l.closers).toEqual(["Pessoa sem login"]);
    expect(l.alertas).toContain("Responsável sem login no portal");
  });

  it("não conta como recebido o que ainda falta entrar, mesmo com o CRM já somado", () => {
    const l = linhaDoPortal(venda({ valor: 1500 }), acropole, nomes, undefined, falta);
    expect(l.valor).toBe(1000);
    expect(l.alertas[0]).toContain("Falta receber");
    expect(linhaDoPortal(venda({ valor: 1500 }), acropole, nomes, undefined, { ...falta, liberado_mes: "2026-12-01" }).valor).toBe(1500);
  });
});

describe("log de vendas: Matri", () => {
  const empresa = { negocio: "matri", empresa: "Matri" };
  it("junta a linha do SDR com a do closer na mesma venda", () => {
    const l = linhasDoMatri([venda({ id: "a", profile_id: "ryq", papel: "sdr" }), venda({ id: "b", profile_id: "bruno", papel: "closer" })], empresa, pessoas);
    expect(l).toHaveLength(1);
    expect(l[0]).toMatchObject({ sdr: "Ryquelme", closers: ["Bruno"], valor: 1000, base: "operacao" });
  });

  it("papel ambos vale para os dois, e duas vendas iguais continuam duas", () => {
    expect(linhasDoMatri([venda({ papel: "ambos" })], empresa, pessoas)[0]).toMatchObject({ sdr: "Bruno", closers: ["Bruno"] });
    const duas = linhasDoMatri([venda({ id: "a", papel: "closer" }), venda({ id: "b", papel: "closer" })], empresa, pessoas);
    expect(duas).toHaveLength(2);
  });
});

describe("log de vendas: Energy", () => {
  const empresa = { negocio: "vorp-energy", empresa: "Maximus Energy" };
  const deal: SunneDeal = {
    id: "sunne-1234567890", organizationId: "org", product: "gd", funnel: "connection", stage: "x", stageKey: "x", isClosed: true, isLost: false,
    createdAt: "2026-11-02T12:00:00Z", closedAt: "2026-11-20T12:00:00Z", averageConsumption: 1000, referenceValue: 500,
  };
  const lead: LeadEnergy = {
    deal_id: "pf-1", negocio_id: "e", status: "won", stage_id: "ganho", valor: 200, nome: "Padaria", empresa: null,
    fechado_em: "2026-11-19T12:00:00Z", responsavel_user_id: "crm-jorge", telefone_hash: null, nome_tokens: null,
  };

  it("mostra o vendedor da Sunne e o valor estimado", () => {
    const [l] = linhasDoEnergy([deal], [], new Map([["org", { nome: "Org", profileId: "jorge", pessoa: "Jorge" }]]), empresa, "e", ["ganho"], nomes.crm);
    expect(l).toMatchObject({ data: "2026-11-20", closers: ["Jorge"], valor: 400, base: "estimado" });
  });

  it("deixa de fora as vendas de quem não é do time", () => {
    expect(linhasDoEnergy([], [lead], new Map(), empresa, "e", ["ganho"], () => "Jardel Soares")).toEqual([]);
  });

  it("sem a Sunne, mostra os Ganhos do Pipefácil", () => {
    const [l] = linhasDoEnergy([], [lead], new Map(), empresa, "e", ["ganho"], nomes.crm);
    expect(l).toMatchObject({ cliente: "Padaria", closers: ["Jorge"], base: "estimado" });
  });
});

describe("log de vendas: filtro e totais", () => {
  const a = linhaDoPortal(venda({ id: "a", data: "2026-11-10", cliente: "João Guerra", mrr: 100 }), acropole, nomes);
  const b = { ...linhaDoPortal(venda({ id: "b", data: "2026-12-01", valor: 300 }), { negocio: "vorp-energy", empresa: "Maximus Energy" }, nomes), base: "estimado" as const };

  it("ordena da mais nova e filtra por empresa, mês e texto sem acento", () => {
    expect(filtrarLog([a, b], {}).map((v) => v.id)).toEqual(["b", "a"]);
    expect(filtrarLog([a, b], { negocio: "vorp" }).map((v) => v.id)).toEqual(["a"]);
    expect(filtrarLog([a, b], { mes: "2026-12" }).map((v) => v.id)).toEqual(["b"]);
    expect(filtrarLog([a, b], { busca: "joao" }).map((v) => v.id)).toEqual(["a"]);
  });

  it("não soma o estimado do Energy no recebido", () => {
    expect(totaisDoLog([a, b])).toEqual({ quantidade: 2, recebido: 1000, estimado: 300, operacao: 0, mrr: 100 });
  });
});
