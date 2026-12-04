import { describe, expect, it } from "vitest";
import { mediaUltimosDiasUteis } from "./tempo-logado-media";

const t = (esperando: number, falando: number, agendamentos = 0) => ({ esperando, falando, agendamentos });
// 24/11 (seg) a 04/12 (sex): 9 dias úteis antes de hoje (04/12), com o fim de semana de 29–30/11 no meio.
const dias = ["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"];

describe("média do tempo logado nos últimos 7 dias úteis", () => {
  it("usa os 7 dias úteis antes de hoje, sem fim de semana e sem hoje; dia sem logar conta zero", () => {
    const porPessoa = {
      Marcus: {
        "2026-11-24": t(9999, 9999), // fora da janela (8º dia útil para trás)
        "2026-11-26": t(3600, 1800, 2),
        "2026-11-29": t(9999, 9999), // domingo
        "2026-12-02": t(3600, 1800),
        "2026-12-04": t(9999, 9999, 5), // hoje
        "2026-12-03": t(0, 0, 1), // agendou sem logar: entra nos agendamentos
      },
    };
    const m = mediaUltimosDiasUteis(porPessoa, ["Marcus"], dias, "2026-12-04");
    expect(m).toEqual({ de: "2026-11-25", ate: "2026-12-03", dias: 7, pessoas: 1, esperando: Math.round(7200 / 7), falando: Math.round(3600 / 7), logado: Math.round(10800 / 7), agendamentos: 3, agendamentosPorDia: 3 / 7 });
  });

  it("média do time: só quem logou na janela entra, dividido por pessoas × dias", () => {
    const porPessoa = { A: { "2026-12-01": t(7000, 0) }, B: { "2026-12-02": t(0, 7000) }, C: { "2026-11-24": t(5000, 0) } };
    const m = mediaUltimosDiasUteis(porPessoa, ["A", "B", "C"], dias, "2026-12-04");
    expect(m?.pessoas).toBe(2);
    expect(m?.esperando).toBe(500);
    expect(m?.falando).toBe(500);
    expect(m?.logado).toBe(1000);
    expect(m?.agendamentosPorDia).toBe(0);
  });

  it("sem ninguém logado na janela, null", () => {
    expect(mediaUltimosDiasUteis({}, [], dias, "2026-12-04")).toBeNull();
  });
});
