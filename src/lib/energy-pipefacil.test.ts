import { describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
import { contasPipefacilPorPessoa, type ContaPipefacil } from "@/lib/energy-pipefacil";
import { identidadeDe } from "@/lib/identidade";

const conta = (dealId: string, dia: string, profileId: string | null, tel: string, nome: string, inviavel = false): ContaPipefacil => ({ dealId, dia, inviavel, profileId, identidade: identidadeDe(tel, nome) });

describe("contas do Inside Sales (Pipefácil)", () => {
  const contas = [
    conta("a", "2026-12-03", "vini", "84 99999-0001", "Clinica Reviva"),
    conta("b", "2026-12-03", "vini", "84 99999-0002", "Vera Cristina"),
    conta("c", "2026-12-03", "alex", "88 98819-9013", "Airton", true),
    conta("d", "2026-12-02", "vini", "84 99999-0003", "Outro Cliente"),
    conta("e", "2026-12-03", null, "84 99999-0004", "Sem Responsavel"),
  ];

  it("conta por responsável no dia, sem o que já está na Sunne", () => {
    const r = contasPipefacilPorPessoa(contas, [], "2026-12-03");
    expect(r.get("vini")).toEqual({ total: 2, invalidas: 0, reclassificadas: 0 });
    expect(r.get("alex")).toEqual({ total: 1, invalidas: 1, reclassificadas: 0 });
    expect(r.size).toBe(2); // sem responsável não conta; o dia 02 fica de fora
    // Vera Cristina já existe na Sunne (mesmo telefone e nome): fica só com a contagem da Sunne
    const comSunne = contasPipefacilPorPessoa(contas, [{ identidade: identidadeDe("(84) 99999-0002", "Vera Cristina Souza") }], "2026-12-03");
    expect(comSunne.get("vini")?.total).toBe(1);
    // mesmo telefone mas sem nome em comum não é o mesmo lead
    const outro = contasPipefacilPorPessoa(contas, [{ identidade: identidadeDe("84 99999-0002", "Fulano Qualquer") }], "2026-12-03");
    expect(outro.get("vini")?.total).toBe(2);
  });

  it("conta que já está na Sunne e foi perdida por motivo inviável vira inválida, sem mudar o total", () => {
    const lista = [conta("x", "2026-12-03", "alex", "88 98819-9013", "Cido Souza", true)];
    const r = contasPipefacilPorPessoa(lista, [{ createdAt: "2026-12-03T10:00:00Z", identidade: identidadeDe("(88) 98819-9013", "Cido Souza Silva") }], "2026-12");
    expect(r.get("alex")).toEqual({ total: 0, invalidas: 0, reclassificadas: 1 });
  });

  it("o mês soma os dias", () => {
    expect(contasPipefacilPorPessoa(contas, [], "2026-12").get("vini")?.total).toBe(3);
  });
});
