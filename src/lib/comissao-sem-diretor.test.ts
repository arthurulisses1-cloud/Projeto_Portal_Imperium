import { describe, expect, it } from "vitest";
import { semComissaoDoDiretor, soDaPessoa, type ComissaoNegocio, type ComissaoPessoa } from "@/lib/comissao-negocio";

const pessoa = (id: string, total: number, pago = 0): ComissaoPessoa => ({ id, nome: id, total, pago, porPapel: {}, itens: [] });

describe("a comissão do Diretor só ele vê", () => {
  it("na Comissão do Mês, o líder recebe só a própria linha e o próprio total", () => {
    const [r] = soDaPessoa(
      [{ slug: "vorp-finance", nome: "Finance", equipeNome: null, temRegra: true, recebido: 100, totalComissao: 60, pessoas: [pessoa("diretor", 30), pessoa("head", 20, 5), pessoa("executivo", 10)], pagamento: "2026-12-15" }],
      "head",
    );
    expect(r.pessoas.map((p) => p.id)).toEqual(["head"]);
    expect(r).toMatchObject({ totalComissao: 20, totalPago: 5, recebido: 0 });
  });

  it("tira a linha dele e o valor dos totais", () => {
    const base: ComissaoNegocio = {
      slug: "vorp-finance", nome: "Finance", equipeNome: null, temRegra: true, recebido: 100, totalComissao: 60, totalPago: 25,
      pessoas: [pessoa("diretor", 30, 20), pessoa("head", 20, 5), pessoa("executivo", 10)], pagamento: "2026-12-15", diretorId: "diretor",
    };
    const [r] = semComissaoDoDiretor([base]);
    expect(r.pessoas.map((p) => p.id)).toEqual(["head", "executivo"]);
    expect(r.totalComissao).toBe(30);
    expect(r.totalPago).toBe(5);
    expect(base.pessoas).toHaveLength(3);
  });
});
