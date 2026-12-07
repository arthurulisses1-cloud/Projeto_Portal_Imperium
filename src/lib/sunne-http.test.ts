import { afterEach, describe, expect, it, vi } from "vitest";
import { compartilhado, pedirSunne } from "./sunne-http";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const url = new URL("https://exemplo.test/deals");

describe("pedirSunne", () => {
  it("espera e tenta de novo no 429", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 429, headers: { "retry-after": "3" } })).mockResolvedValueOnce(new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
    const esperas: number[] = [];
    const r = await pedirSunne(url, "t", async (ms) => void esperas.push(ms));
    expect(r.status).toBe(200);
    expect(esperas).toEqual([3000]);
  });

  it("desiste depois de três esperas", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await pedirSunne(url, "t", async () => {});
    expect(r.status).toBe(429);
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });
});

describe("compartilhado", () => {
  it("pedidos simultâneos fazem uma leitura só", async () => {
    const fn = vi.fn(async (dia: string) => dia);
    const ler = compartilhado(fn);
    await Promise.all([ler("a"), ler("a"), ler("a"), ler("b")]);
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("não insiste logo após a falha, e tenta de novo depois da pausa", async () => {
    vi.useFakeTimers();
    const fn = vi.fn().mockRejectedValueOnce(new Error("429")).mockResolvedValue("ok");
    const ler = compartilhado(fn as () => Promise<string>, 60_000, 30_000);
    await expect(ler()).rejects.toThrow("429");
    await expect(ler()).rejects.toThrow("429");
    expect(fn).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(31_000);
    await expect(ler()).resolves.toBe("ok");
  });
});
