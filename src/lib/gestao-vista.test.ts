import { describe, expect, it } from "vitest";
import { invalidasPorPerfil, perfilDoNomeCrm, somarKpis, topN } from "@/lib/gestao-vista";

const perfis = [
  { id: "1", nome: "Fernando César Félix Honorato" },
  { id: "2", nome: "Vinícius Ferreira" },
  { id: "3", nome: "Leonardo Enzo" },
  { id: "4", nome: "Leonardo Silva" },
  { id: "5", nome: "Arthur Ulisses" },
];

describe("gestão à vista", () => {
  it("acha o perfil pelo nome do CRM: igual, ou primeiro e último nome únicos", () => {
    expect(perfilDoNomeCrm("Arthur Ulisses", perfis)?.id).toBe("5");
    expect(perfilDoNomeCrm("Fernando César F. Honorato", perfis)?.id).toBe("1");
    expect(perfilDoNomeCrm("Vinícius Anastácio Ferreira", perfis)?.id).toBe("2");
    expect(perfilDoNomeCrm("Leonardo", perfis)).toBeNull(); // ambíguo
    expect(perfilDoNomeCrm("Ninguém Conhecido", perfis)).toBeNull();
    expect(perfilDoNomeCrm("Arthur Ulisses Junior", perfis)?.id).toBe("5"); // nome do CRM mais completo
    expect(invalidasPorPerfil(
      [
        { motivo: "Baixa renda", responsavel: "Arthur Ulisses", perdidoEm: "2026-12-01" },
        { motivo: "Consumo baixo", responsavel: "Arthur Ulisses Junior", perdidoEm: "2026-12-02" },
        { motivo: "Fora do perfil", responsavel: "Arthur Ulisses", perdidoEm: "2026-12-02" },
        { motivo: "Baixa renda", responsavel: "Arthur Ulisses", perdidoEm: "2026-11-30" },
        { motivo: "Baixa renda", responsavel: null, perdidoEm: "2026-12-02" },
      ],
      "2026-12",
      ["Consumo baixo", "Baixa Renda"],
      perfis,
    ).get("5")).toBe(2);
  });

  it("top: maiores primeiro, sem zeros, limitado", () => {
    const itens = [
      { nome: "B", avatar: null, valor: 3 },
      { nome: "A", avatar: null, valor: 3 },
      { nome: "C", avatar: null, valor: 0 },
      { nome: "D", avatar: null, valor: 9 },
    ];
    expect(topN(itens, 2).map((i) => i.nome)).toEqual(["D", "A"]);
    expect(topN(itens).map((i) => i.nome)).toEqual(["D", "A", "B"]);
  });

  it("soma o compromisso por indicador, só de quem lançou", () => {
    const k = (chave: string, meta: number, realizado: number) => ({ chave, label: chave, meta, realizado });
    const r = somarKpis([
      { lancou: true, kpis: [k("agendadas", 4, 1), k("realizadas", 1, 0)] },
      { lancou: true, kpis: [k("agendadas", 2, 1)] },
      { lancou: false, kpis: [k("agendadas", 9, 9)] },
    ]);
    expect(r).toEqual([k("agendadas", 6, 2), k("realizadas", 1, 0)]);
  });
});
