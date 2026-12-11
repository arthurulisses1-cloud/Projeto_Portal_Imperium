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
  it("a cada 15 min chama integrações e Energy em chamadas separadas, como o pg_cron da 0129", () => {
    expect(rotasDoDisparo(CRON_INTEGRACOES)).toEqual([ROTA_INTEGRACOES, ROTA_ENERGY]);
  });

  it("não chama a planilha de 15 em 15 min: ela tem agendador próprio (ver 0112)", () => {
    expect(rotasDoDisparo(CRON_INTEGRACOES)).not.toContain(ROTA_PLANILHA);
  });

  it("o disparo diário chama só a planilha, como o cron do vercel.json", () => {
    expect(rotasDoDisparo(CRON_PLANILHA_DIARIA)).toEqual([ROTA_PLANILHA]);
  });

  it("cron desconhecido não chama nada", () => {
    expect(rotasDoDisparo("0 0 * * *")).toEqual([]);
  });
});
