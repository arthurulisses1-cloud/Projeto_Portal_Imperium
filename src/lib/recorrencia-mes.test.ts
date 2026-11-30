import { describe, expect, it } from "vitest";
import { contratosDoMes, partesDaRecorrencia, type VendaRecorrente } from "./recorrencia-mes";
import { mapaDeSaidas } from "./recorrencia-validacoes";

const venda = (over: Partial<VendaRecorrente> = {}): VendaRecorrente => ({
  id: "v1",
  data: "2026-11-10",
  cliente: "Cliente A",
  crm_deal_id: "d1",
  valor: 179,
  mrr: 179,
  canal: "outbound",
  profile_id: "c",
  co_closer_id: null,
  indicador_id: null,
  primeiro_contrato: true,
  tipo_contrato: "mensal",
  ...over,
});
const bases = (slug: string, vendas: VendaRecorrente[], mes: string, ...resto: [Parameters<typeof contratosDoMes>[3]?, Parameters<typeof contratosDoMes>[4]?]) =>
  contratosDoMes(slug, vendas, mes, ...resto).map((c) => [c.base, c.rotulo]);

describe("recorrências do mês", () => {
  it("mensal começa no mês seguinte ao da venda e segue sem precisar de venda nova", () => {
    expect(bases("matchsales", [venda()], "2026-11")).toEqual([]);
    expect(bases("matchsales", [venda()], "2026-12")).toEqual([[179, "Mensalidade"]]);
    expect(bases("matchsales", [venda()], "2027-05")).toEqual([[179, "Mensalidade"]]);
  });
  it("mês com venda lançada do cliente não gera recorrência além da venda", () => {
    expect(bases("matchsales", [venda(), venda({ id: "v2", data: "2026-12-05", primeiro_contrato: false })], "2026-12")).toEqual([]);
  });
  it("pago de uma vez só volta com renovação; pagamento parcial não gera sem a auditoria", () => {
    const semestral = venda({ valor: 715, mrr: 119.2, tipo_contrato: "semestral" });
    expect(bases("matchsales", [semestral], "2026-12")).toEqual([]);
    expect(bases("matchsales", [semestral], "2027-08")).toEqual([]);
    const renovacao = venda({ id: "v2", data: "2027-05-12", valor: 119.2, mrr: 119.2, primeiro_contrato: false });
    expect(bases("matchsales", [semestral, renovacao], "2027-06")).toEqual([[119.2, "Mensalidade"]]);
    const parcial = venda({ valor: 650, mrr: 105.61, tipo_contrato: "anual" });
    expect(bases("matchsales", [parcial], "2026-12")).toEqual([]);
    const decisao = new Map([["v1", { recorrencia: "gera" as const, inicio: "2027-01-01" }]]);
    expect(bases("matchsales", [parcial], "2026-12", decisao)).toEqual([]);
    expect(bases("matchsales", [parcial], "2027-01", decisao)[0][0]).toBe(105.61);
    expect(bases("matchsales", [venda()], "2026-12", new Map([["v1", { recorrencia: "nao_gera" as const, inicio: null }]]))).toEqual([]);
  });
  it("Acrópole: até 50 mil adiantado não gera; acima disso entram as parcelas do 4º mês ao fim", () => {
    const adiantado = venda({ valor: 13000, valor_antecipado: 13000, mrr: 2166, tipo_contrato: null });
    expect(bases("vorp", [adiantado], "2026-12")).toEqual([]);
    expect(bases("vorp", [adiantado], "2027-07")).toEqual([]);
    const grande = venda({ valor: 60000, valor_antecipado: 60000, mrr: 5000, tipo_contrato: null });
    expect(bases("vorp", [grande], "2027-01")).toEqual([]);
    expect(bases("vorp", [grande], "2027-02")).toEqual([[5000, "Parcela 1 de 9"]]);
    expect(bases("vorp", [grande], "2027-10")).toEqual([[5000, "Parcela 9 de 9"]]);
    expect(bases("vorp", [grande], "2027-11")).toEqual([]);
  });
  it("quem saiu da base não volta, a menos que haja venda nova depois; no mês da saída continua na lista", () => {
    const saidas = mapaDeSaidas([{ negocio_id: "n", chave: "cliente a", mes: "2026-12-01", status: "saiu" }], "n");
    expect(bases("matchsales", [venda()], "2026-12", undefined, saidas)).toHaveLength(1);
    expect(bases("matchsales", [venda()], "2027-01", undefined, saidas)).toEqual([]);
    const voltou = venda({ id: "v2", data: "2027-03-02" });
    expect(bases("matchsales", [venda(), voltou], "2027-04", undefined, saidas)).toHaveLength(1);
  });
  it("cada pessoa recebe pela mesma regra da venda", () => {
    const [contrato] = contratosDoMes("matchsales", [venda({ mrr: 1000, valor: 1000, indicador_id: "s" })], "2026-12");
    const partes = partesDaRecorrencia("matchsales", contrato, { headId: "h", diretorId: "d", membrosIds: new Set(["c", "s", "h"]) }, "executivo", "outbound");
    const de = (id: string) => partes.find((p) => p.profileId === id)?.valor;
    expect([de("c"), de("s"), de("h")]).toEqual([50, 50, 20]);
  });
});
