import { describe, expect, it } from "vitest";
import { indiceMes, metaForecast, metaMrrForecast, metaKwhForecast, metaSetupForecast, PARAMETROS, vendasDoMes } from "./forecast-negocios";

describe("forecast por negócio", () => {
  it("novembro/2026 é o mês 0 e antes dele não há meta", () => {
    expect(indiceMes(2026, 11)).toBe(0);
    expect(metaForecast("vorp", 2026, 10)).toBe(0);
  });
  it("Matri e slugs sem forecast ficam em zero", () => {
    expect(metaForecast("matri", 2026, 11)).toBe(0);
  });
  it("ramp-up de 50% em novembro reduz as vendas à metade", () => {
    const p = PARAMETROS.matchsales;
    expect(vendasDoMes(p, 0).total).toBeCloseTo(vendasDoMes(p, 1).total / 2);
  });
  it("recorrência faz janeiro maior que novembro (MatchSales)", () => {
    expect(metaForecast("matchsales", 2027, 1)).toBeGreaterThan(metaForecast("matchsales", 2026, 11));
  });
  it("dezembro repete as metas de novembro em todos os negócios", () => {
    for (const slug of Object.keys(PARAMETROS)) {
      for (const meta of [metaForecast, metaMrrForecast, metaSetupForecast, metaKwhForecast]) {
        if (slug === "matchsales" && meta !== metaForecast && meta !== metaKwhForecast) continue; // MRR fixado pelo Diretor, abaixo
        expect(meta(slug, 2026, 12)).toBe(meta(slug, 2026, 11));
      }
    }
    expect(metaForecast("vorp", 2026, 12)).toBe(100000);
  });
  it("Match Sales em dezembro: MRR de R$ 25.000, recebimento igual ao de novembro e o setup é a diferença", () => {
    expect(metaMrrForecast("matchsales", 2026, 12)).toBe(25000);
    expect(metaForecast("matchsales", 2026, 12)).toBe(metaForecast("matchsales", 2026, 11));
    expect(metaSetupForecast("matchsales", 2026, 12)).toBeCloseTo(metaForecast("matchsales", 2026, 12) - 25000, 6);
    expect(metaMrrForecast("matchsales", 2026, 11)).toBeCloseTo(13649, -1);
  });
  it("Energy: novembro = 62.192 (1ª conta do outbound + referidos; inbound cai em dezembro)", () => {
    expect(Math.round(metaForecast("vorp-energy", 2026, 11))).toBe(62192);
  });
  it("Energy: meta de kWh de novembro = 120.000; demais meses seguem o forecast", () => {
    expect(metaKwhForecast("vorp-energy", 2026, 11)).toBe(120000);
    expect(metaKwhForecast("vorp-energy", 2027, 1)).toBeGreaterThan(120000);
    expect(metaKwhForecast("vorp", 2026, 11)).toBe(0);
  });
  it("Vorp: meta de recebido fixa em R$ 100 mil só em novembro e a de MRR segue o forecast", () => {
    expect(metaForecast("vorp", 2026, 11)).toBe(100000);
    expect(metaForecast("vorp", 2027, 1)).not.toBe(100000);
    expect(metaMrrForecast("vorp", 2027, 1)).toBeGreaterThan(metaMrrForecast("vorp", 2026, 11));
  });
});
