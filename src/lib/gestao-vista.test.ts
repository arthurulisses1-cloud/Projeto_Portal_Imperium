import { describe, expect, it } from "vitest";
import { perfilDoNomeCrm, topN } from "@/lib/gestao-vista";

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
});
