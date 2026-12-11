import { describe, expect, it } from "vitest";
import {
  CRON_INTEGRACOES,
  CRON_PLANILHA_DIARIA,
  ROTA_ENERGY,
  ROTA_INTEGRACOES,
  ROTA_PLANILHA,
  rotasDoDisparo,
} from "./agendamento-sync";

describe("rotasDoDisparo", () => {
  it("a cada 15 min chama integrações e Energy em chamadas separadas", () => {
    expect(rotasDoDisparo(CRON_INTEGRACOES, new Date("2026-12-11T14:15:00Z"))).toEqual([ROTA_INTEGRACOES, ROTA_ENERGY]);
    expect(rotasDoDisparo(CRON_INTEGRACOES, new Date("2026-12-11T14:45:00Z"))).toEqual([ROTA_INTEGRACOES, ROTA_ENERGY]);
  });

  it("nos minutos 0 e 30 inclui a planilha, como o pg_cron fazia de 30 em 30 min", () => {
    expect(rotasDoDisparo(CRON_INTEGRACOES, new Date("2026-12-11T11:00:00Z"))).toEqual([ROTA_PLANILHA, ROTA_INTEGRACOES, ROTA_ENERGY]);
    expect(rotasDoDisparo(CRON_INTEGRACOES, new Date("2026-12-11T23:30:00Z"))).toEqual([ROTA_PLANILHA, ROTA_INTEGRACOES, ROTA_ENERGY]);
  });

  it("o disparo diário chama só a planilha", () => {
    expect(rotasDoDisparo(CRON_PLANILHA_DIARIA, new Date("2026-12-11T06:00:00Z"))).toEqual([ROTA_PLANILHA]);
  });

  it("cron desconhecido não chama nada", () => {
    expect(rotasDoDisparo("0 0 * * *", new Date("2026-12-11T00:00:00Z"))).toEqual([]);
  });
});
