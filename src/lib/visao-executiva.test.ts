import { describe, expect, it } from "vitest";
import { rotaLiberadaVisaoExecutiva } from "./visao-executiva";

describe("visão executiva sem financeiro", () => {
  it("abre Mural, Dados, Pessoas e o Log de Vendas", () => {
    for (const r of ["/", "/log-vendas", "/negocio", "/pace-negocio", "/esforco-3c", "/auditoria-comercial", "/compromissos", "/metas", "/tv", "/legado", "/auth/signout"]) {
      expect(rotaLiberadaVisaoExecutiva(r), r).toBe(true);
    }
  });
  it("bloqueia financeiro, comissões e o que não foi liberado, mesmo digitando o endereço", () => {
    for (const r of ["/comissao-negocio", "/comissao", "/auditoria-comissao", "/financeiro-negocio", "/dre-negocios", "/dre", "/fechamento", "/bonus-conduta", "/gestao", "/lancar-vendas", "/leads", "/tarefas", "/forecast", "/weekly", "/parceiros", "/tv/config", "/negocio-secreto", "/pagina-nova"]) {
      expect(rotaLiberadaVisaoExecutiva(r), r).toBe(false);
    }
  });
});
