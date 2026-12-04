import { describe, expect, it, vi } from "vitest";
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
import { compromissoDoDia } from "@/lib/compromisso-pace";

// Dezembro/2026: 22 dias úteis (sem fins de semana nem o Natal). Meta de 44 no mês = 2 por dia.
const dez = (hoje: string) => ({ ano: 2026, mes: 12, hoje });

describe("compromisso do dia pelo pace", () => {
  it("o primeiro dia do mês vale a meta mínima (meta do mês ÷ dias úteis)", () => {
    const r = compromissoDoDia({ metaMes: 44, ateOntem: 0, hoje: 0, unidade: "num" }, dez("2026-12-01"));
    expect(r.meta).toBe(2);
    expect(r.atraso).toBe(2);
  });

  it("atrasado: a meta do dia é o que está devendo, não a meta diária", () => {
    // 4 de dezembro é o 4º dia útil: o esperado até hoje é 8; fez 0 até ontem, então deve 8.
    const r = compromissoDoDia({ metaMes: 44, ateOntem: 0, hoje: 3, unidade: "num" }, dez("2026-12-04"));
    expect(r.meta).toBe(8);
    expect(r.realizado).toBe(3);
    expect(r.atraso).toBe(8);
  });

  it("devendo 1: devia estar com 15, está com 14 (14 até hoje, 1 deles hoje) vira meta mínima se a dívida é menor que ela", () => {
    // esperado até hoje = 8, fez 7 até ontem: deve 1, mas a meta mínima do dia é 2.
    const r = compromissoDoDia({ metaMes: 44, ateOntem: 7, hoje: 0, unidade: "num" }, dez("2026-12-04"));
    expect(r.atraso).toBe(1);
    expect(r.meta).toBe(2);
  });

  it("no ritmo ou à frente: meta mínima do dia, sem mostrar saldo positivo", () => {
    const r = compromissoDoDia({ metaMes: 44, ateOntem: 20, hoje: 5, unidade: "num" }, dez("2026-12-04"));
    expect(r.meta).toBe(2);
    expect(r.atraso).toBe(0);
    expect(r.realizado).toBe(5);
  });

  it("sem meta no mês, sem compromisso", () => {
    expect(compromissoDoDia({ metaMes: 0, ateOntem: 0, hoje: 2, unidade: "num" }, dez("2026-12-04")).meta).toBe(0);
  });

  it("reais: arredonda o mínimo e a dívida para o real", () => {
    const r = compromissoDoDia({ metaMes: 22000, ateOntem: 0, hoje: 0, unidade: "reais" }, dez("2026-12-02"));
    expect(r.minimo).toBe(1000);
    expect(r.meta).toBe(2000);
  });

  it("meta pequena (ex.: 2 assinaturas no mês) não vira 1 por dia: só aparece quando a dívida chega a meio", () => {
    expect(compromissoDoDia({ metaMes: 2.2, ateOntem: 0, hoje: 0, unidade: "num" }, dez("2026-12-04")).meta).toBe(0); // deve 0,4
    expect(compromissoDoDia({ metaMes: 2.2, ateOntem: 0, hoje: 0, unidade: "num" }, dez("2026-12-15")).meta).toBe(1); // deve 1,0 no 11º dia útil
  });
});
