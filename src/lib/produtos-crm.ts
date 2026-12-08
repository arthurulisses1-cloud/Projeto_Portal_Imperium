// Nome de cada produto do campo "Produtos" do Pipefácil (o CRM grava o código; a venda guarda os códigos separados
// por vírgula). Copiado das opções do campo em 08/12/2026: produto novo no CRM aparece pelo código até entrar aqui.
const NOME_PRODUTO: Record<string, string> = {
  gsa: "GSA",
  tracao: "Tração",
  implementacao_de_crm: "Pipefácil",
  vorp_health: "Vorp Health",
  vorp_energy: "Vorp Energy",
  vaga: "Vaga",
  assessoria_de_marketing: "Assessoria de Marketing",
  gestao_de_trafego: "GCA - Gestão de Tráfego",
  sdr_ia: "SDR IA",
  cia: "CIA",
  vorp_elite: "Vorp Elite",
  power_bi: "Power BI",
  assessoria_de_dados: "Assessoria de Dados",
  hospedagem: "Hospedagem",
  site_institucional: "Site Institucional",
  site_e_commerce: "Site E-commerce",
  posicionamento_digital: "Posicionamento Digital",
  playbook_de_vendas: "Playbook de Vendas",
  treinamento: "Treinamento",
  pccr: "PCCR",
  auditoria_comercial: "Auditoria Comercial",
  dashboard_comercial: "Dashboard Comercial",
  energia_por_assinatura: "Energia por Assinatura",
  sunnepay: "SunnePay",
};

/** "implementacao_de_crm, playbook_de_vendas" → "Pipefácil, Playbook de Vendas". null = sem produto. */
export function nomesDosProdutos(produto: string | null | undefined): string | null {
  if (!produto?.trim()) return null;
  return produto
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => NOME_PRODUTO[p] ?? p)
    .join(", ");
}
