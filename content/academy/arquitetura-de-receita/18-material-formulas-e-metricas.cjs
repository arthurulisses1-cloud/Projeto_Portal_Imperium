module.exports = {
  ordemRotulo: "Material 2",
  nivel: "Material de apoio",
  titulo: "Fórmulas e métricas de bolso",
  subtitulo: "Uma folha para imprimir e deixar ao lado do computador",
  duracao: "Consulta",
  resumo: "Todas as fórmulas do módulo em uma folha: receita, MRR, CAC, LTV, payback, churn, GRR, NRR, velocidade de vendas, receita reversa, capacidade, forecast, ICE, quick ratio e faixas de referência.",
  secoes: [
    {
      h: "Receita e recorrência",
      blocos: [
        { formula: "MRR = soma das mensalidades ativas            ARR = MRR × 12\nReceita = Oportunidades × Conversão × Ticket × Duração\nTicket médio (ACV) = receita de contratos novos ÷ nº de contratos\nARPA = MRR ÷ clientes ativos" },
      ],
    },
    {
      h: "Aquisição e unit economics",
      blocos: [
        { formula: "CAC = (custo de marketing + custo de vendas) ÷ clientes novos\nLTV = ARPA × margem bruta ÷ churn mensal\nLTV:CAC = LTV ÷ CAC             (bom: ≥ 3)\nPayback = CAC ÷ (ARPA × margem bruta)   (bom: < 12 meses)\nCusto por oportunidade = custo do canal ÷ oportunidades do canal" },
      ],
    },
    {
      h: "Retenção",
      blocos: [
        { formula: "Churn de clientes = clientes perdidos ÷ clientes no início\nChurn de receita = MRR perdido ÷ MRR no início\nGRR = (MRR inicial − contração − churn) ÷ MRR inicial\nNRR = (MRR inicial + expansão − contração − churn) ÷ MRR inicial\nQuick ratio = (MRR novo + expansão) ÷ (churn + contração)   (bom: > 4)\nMRR de equilíbrio = MRR novo ÷ taxa de churn líquido" },
      ],
    },
    {
      h: "Funil e velocidade",
      blocos: [
        { formula: "Conversão da etapa = quem passou ÷ quem entrou\nVelocidade = (Oportunidades × Win rate × Ticket) ÷ Ciclo em dias\nCobertura de pipeline = pipeline aberto ÷ meta restante   (ideal: 3x)\nReceita reversa: meta ÷ ticket ÷ conversões ÷ dias úteis → entradas por dia" },
      ],
    },
    {
      h: "Pessoas e previsão",
      blocos: [
        { formula: "Closers necessários = meta ÷ (quota plena × atingimento esperado)\nSDRs necessários = reuniões realizadas necessárias ÷ produtividade do SDR\nForecast = Σ (valor da oportunidade × probabilidade da categoria)\nAcurácia = 1 − |previsto − realizado| ÷ realizado\nPrioridade ICE = Impacto × Confiança ÷ Esforço" },
      ],
    },
    {
      h: "Faixas de referência (calibre com seus dados)",
      blocos: [
        { tabela: { cab: ["Métrica", "Saudável", "Alerta"], linhas: [
          ["LTV:CAC", "3:1 ou mais", "Abaixo de 1,5:1"],
          ["Payback", "Menos de 12 meses", "Mais de 18 meses"],
          ["NRR", "Acima de 100%", "Abaixo de 90%"],
          ["GRR", "Acima de 90% ao ano (varia por mercado)", "Abaixo de 80% ao ano"],
          ["Atingimento de quota no time", "60% a 70% atingem", "Menos de 40% ou todos"],
          ["Cobertura de pipeline", "3x ou mais", "Menos de 2x"],
          ["Acurácia do commit", "±10%", "±30% ou pior"],
        ] } },
        { p: "Essas faixas vêm de práticas de negócios recorrentes e servem de ponto de partida. Cada negócio do grupo tem a própria curva: calibre pelo histórico." },
      ],
    },
  ],
};
