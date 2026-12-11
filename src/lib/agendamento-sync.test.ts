import { describe, expect, it } from "vitest";
import {
  CRON_INTEGRACOES,
  CRON_PLANILHA,
  ROTA_ENERGY,
  ROTA_INTEGRACOES,
  ROTA_PLANILHA,
  rotasDoDisparo,
} from "./agendamento-sync";

describe("rotasDoDisparo", () => {
  it("a cada 15 min chama integrações e Energy em chamadas separadas, como o pg_cron da 0129", () => {
    expect(rotasDoDisparo(CRON_INTEGRACOES)).toEqual([ROTA_INTEGRACOES, ROTA_ENERGY]);
  });

  it("a planilha roda no próprio disparo de 30 em 30 min, nunca junto com as integrações", () => {
    expect(rotasDoDisparo(CRON_PLANILHA)).toEqual([ROTA_PLANILHA]);
    expect(rotasDoDisparo(CRON_INTEGRACOES)).not.toContain(ROTA_PLANILHA);
  });

  it("cron desconhecido não chama nada", () => {
    expect(rotasDoDisparo("0 6 * * *")).toEqual([]);
  });
});
