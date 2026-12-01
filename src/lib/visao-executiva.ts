// Visão executiva sem financeiro (pedido do Diretor, 30/11/2026): vê o Mural como o Diretor (os 4 negócios e cada um
// no detalhe), Dados, Pessoas e o Log de Vendas (liberado em 01/12/2026), e nada de Financeiro nem de comissões. São contas de papel "analista" com as áreas
// mural, dados e pessoas; a lista abaixo trava as páginas e libera a visão do Mural.

export const VISAO_EXECUTIVA = new Set<string>([
  "46925b0a-25a2-4703-a1ba-de9df522cc55", // Alan
  "ee440f2c-fc7f-42a0-b0e8-adf0ffc03192", // Guilherme Viana
]);

const SECOES = ["/log-vendas", "/negocio", "/pace-negocio", "/esforco-3c", "/auditoria-comercial", "/compromissos", "/metas", "/tv", "/legado", "/login", "/auth"];

/** Lista de páginas permitidas (o que não está aqui, inclusive tela nova, fica bloqueado). Pura. */
export function rotaLiberadaVisaoExecutiva(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/tv/config") return false;
  return SECOES.some((s) => pathname === s || pathname.startsWith(s + "/"));
}
