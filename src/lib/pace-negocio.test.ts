import { describe, expect, it } from "vitest";
import { calcularPace, diasUteis, limitesDoMes, vendasPorPessoa } from "./pace-negocio";
import { nomesDosProdutos } from "./produtos-crm";

describe("diasUteis", () => {
  it("novembro de 2026 tem 19 dias úteis (21 seg-sex menos Finados e Consciência Negra)", () => {
    const { inicio, fim } = limitesDoMes(2026, 11);
    expect(diasUteis(inicio, fim)).toBe(19);
    expect(diasUteis("2026-11-02", "2026-11-02")).toBe(0);
    expect(diasUteis("2026-11-20", "2026-11-20")).toBe(0);
  });
});

describe("calcularPace", () => {
  it("meio do mês no ritmo", () => {
    // 2026-11-13 (sexta) = 9 dias úteis decorridos de 19 (02/11 é feriado)
    const p = calcularPace({ meta: 190_000, recebido: 90_000, hoje: "2026-11-13", ano: 2026, mes: 11 });
    expect(p.diasUteisDecorridos).toBe(9);
    expect(p.diasUteisRestantes).toBe(10);
    expect(p.esperadoAteHoje).toBeCloseTo(90_000);
    expect(p.indice).toBeCloseTo(1);
    expect(p.projecao).toBeCloseTo(190_000);
    expect(p.falta).toBe(100_000);
    expect(p.necessarioPorDia).toBeCloseTo(10_000);
  });

  it("sem meta", () => {
    expect(calcularPace({ meta: 0, recebido: 5000, hoje: "2026-11-13", ano: 2026, mes: 11 }).status).toBe("sem_meta");
  });

  it("meta batida vira adiantado e sem necessidade por dia", () => {
    const p = calcularPace({ meta: 1000, recebido: 1500, hoje: "2026-11-13", ano: 2026, mes: 11 });
    expect(p.status).toBe("adiantado");
    expect(p.falta).toBe(0);
  });

  it("atrasado e crítico", () => {
    expect(calcularPace({ meta: 210_000, recebido: 70_000, hoje: "2026-11-13", ano: 2026, mes: 11 }).status).toBe("atrasado");
    expect(calcularPace({ meta: 210_000, recebido: 30_000, hoje: "2026-11-13", ano: 2026, mes: 11 }).status).toBe("critico");
  });

  it("mês passado conta todos os dias; mês futuro, nenhum", () => {
    expect(calcularPace({ meta: 100, recebido: 50, hoje: "2026-12-10", ano: 2026, mes: 11 }).diasUteisRestantes).toBe(0);
    expect(calcularPace({ meta: 100, recebido: 0, hoje: "2026-10-10", ano: 2026, mes: 11 }).diasUteisDecorridos).toBe(0);
  });
});

describe("vendasPorPessoa", () => {
  // Acrópole, dezembro/2026: o Jorge agendou a Luan Vip Sat e o Marcus a CL Sacola; o Bruno fechou as duas.
  // A Torque foi agendada e fechada pelo Arthur. Mais um caso: o Jorge fechou uma venda que o Marcus agendou.
  const ranking = {
    vendas: [
      { nome: "Jorge", usuario: "u-jorge", total: 1, leads: [{ id: "d-luan", nome: "Luan", data: "2026-12-08", canal: "outbound" }] },
      { nome: "Marcus", usuario: "u-marcus", total: 2, leads: [{ id: "d-cl", nome: "Carlos", data: "2026-12-03", canal: "eventos" }, { id: "d-x", nome: "X", data: "2026-12-04", canal: "outbound" }] },
      { nome: "Arthur", usuario: "u-arthur", total: 1, leads: [{ id: "d-torque", nome: "Torque", data: "2026-12-02", canal: "inbound" }] },
    ],
  };
  const perfis = { "u-jorge": "p-jorge", "u-marcus": "p-marcus", "u-arthur": "p-arthur" };
  const vendas = [
    { profile_id: "p-bruno", crm_deal_id: "d-luan", valor: 2997, data: "2026-12-08", cliente: "Luan - Vip Sat", produto: "gestao_de_trafego" },
    { profile_id: "p-bruno", crm_deal_id: "d-cl", valor: 3180, data: "2026-12-03", cliente: "CL SACOLA", produto: null },
    { profile_id: "p-arthur", crm_deal_id: "d-torque", valor: 2000, data: "2026-12-02", cliente: "Torque", produto: "gestao_de_trafego" },
    { profile_id: "p-jorge", crm_deal_id: "d-x", valor: 1000, data: "2026-12-04", cliente: "X", produto: null },
  ];
  const r = vendasPorPessoa(ranking, perfis, vendas);
  const soma = (p: string) => (r.get(p) ?? []).reduce((s, v) => s + v.valor, 0);

  it("closer e diretor: o que fecharam", () => {
    expect(soma("p-bruno")).toBe(6177);
    expect(r.get("p-arthur")?.map((v) => v.papel)).toEqual(["fechou"]); // agendou e fechou: uma vez só
    expect(soma("p-arthur")).toBe(2000);
  });

  it("pré-vendas: o que originou, mais o que fechou de outro pré-vendas", () => {
    expect(soma("p-marcus")).toBe(4180);
    expect(r.get("p-jorge")?.map((v) => [v.cliente, v.papel])).toEqual([["X", "fechou"], ["Luan - Vip Sat", "originou"]]);
    expect(soma("p-jorge")).toBe(3997);
  });

  it("ranking antigo, sem ids: só o que a pessoa fechou", () => {
    const antigo = vendasPorPessoa({ vendas: [{ nome: "Jorge", total: 1, leads: [{ nome: "Luan", data: "2026-12-08", canal: "outbound" }] }] }, perfis, vendas);
    expect(antigo.get("p-jorge")?.map((v) => v.cliente)).toEqual(["X"]);
    expect(vendasPorPessoa(null, perfis, vendas).has("p-marcus")).toBe(false);
  });
});

describe("nomesDosProdutos", () => {
  it("troca os códigos do CRM pelos nomes; código desconhecido fica como está", () => {
    expect(nomesDosProdutos("implementacao_de_crm, playbook_de_vendas")).toBe("Pipefácil, Playbook de Vendas");
    expect(nomesDosProdutos("gestao_de_trafego")).toBe("GCA - Gestão de Tráfego");
    expect(nomesDosProdutos("produto_novo")).toBe("produto_novo");
    expect(nomesDosProdutos(null)).toBeNull();
  });
});
