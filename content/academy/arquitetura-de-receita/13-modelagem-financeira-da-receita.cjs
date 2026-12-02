module.exports = {
  ordemRotulo: "Aula 13",
  nivel: "Nível 5 · Avançado",
  titulo: "Modelagem financeira da receita",
  subtitulo: "Construir o modelo que liga capacidade, funil, retenção e caixa para planejar o ano",
  duracao: "65 min de leitura",
  resumo:
    "Como montar um modelo de receita de baixo para cima (bottom-up): capacidade do time, funil, ticket, rampa, churn e caixa, com cenários e análise de sensibilidade. Inclui exemplo numérico de 12 meses, a lógica de safra de clientes e as perguntas que o modelo deve responder.",
  objetivos: [
    "montar um modelo de capacidade que parta do número de pessoas até a receita",
    "modelar safras de clientes com churn e expansão",
    "construir três cenários e uma análise de sensibilidade",
    "separar receita reconhecida de caixa no modelo",
    "usar o modelo para decidir contratação, investimento e meta",
  ],
  secoes: [
    {
      h: "1. Para que serve o modelo",
      blocos: [
        { p: "Um modelo de receita é uma **máquina de perguntas**. Ele não prevê o futuro; ele responde \"e se\": *e se contratarmos mais dois SDRs? e se o churn subir 2 pontos? e se o ticket cair 10%? quando o caixa fica apertado?*" },
        { ul: [
          "**De cima para baixo**: parte da meta e divide. Útil para fixar ambição.",
          "**De baixo para cima (bottom-up)**: parte da capacidade real (pessoas, produtividade, conversão) e soma. Útil para saber o que é possível.",
        ] },
        { destaque: { titulo: "A regra do modelo", texto: "Meta de cima para baixo e capacidade de baixo para cima precisam **se encontrar**. A diferença entre as duas é o tamanho do risco do plano, e as decisões de investimento existem para fechá-la." } },
      ],
    },
    {
      h: "2. Estrutura do modelo em 5 abas",
      blocos: [
        { tabela: { cab: ["Aba", "Conteúdo", "Entradas principais"], linhas: [
          ["1. Premissas", "Todas as hipóteses em um só lugar", "Ticket, conversões, ciclo, churn, expansão, custos, salários, rampa."],
          ["2. Capacidade", "Pessoas por mês e produtividade", "Contratações, rampa, rotatividade, quota por papel."],
          ["3. Funil", "Leads, reuniões, propostas e vendas por mês", "Conversões por etapa, capacidade de prospecção."],
          ["4. Base de clientes", "Safras, churn e expansão", "MRR novo, retenção por safra, expansão."],
          ["5. Resultado e caixa", "Receita, custos, margem e caixa", "Receita, comissões, estrutura, prazos de recebimento."],
        ] } },
        { p: "A regra de ouro de modelagem: **premissas em um só lugar, cálculo em outro, resultado em outro**. Quem mistura número fixo dentro de fórmula não consegue auditar nem testar cenário." },
      ],
    },
    {
      h: "3. Capacidade e rampa",
      blocos: [
        { formula: "Capacidade em um mês =\n  Σ (vendedores ativos × % de rampa do mês de casa × quota mensal plena × atingimento esperado)\n\nExemplo (mês 4 do plano):\n  4 closers plenos × 100% × R$ 40.000 × 80%      = R$ 128.000\n  2 closers em rampa (mês 3, 50%) × R$ 40.000 × 80% = R$ 32.000\n  Capacidade de receita nova no mês            = R$ 160.000" },
        { p: "Agora o **funil** deve entregar as reuniões que esses closers precisam. Se o funil só entrega 70% disso, a capacidade é teórica: **vale o menor dos dois**." },
      ],
    },
    {
      h: "4. Safras de clientes, churn e expansão",
      blocos: [
        { p: "Cada mês de venda nova cria uma **safra** de MRR que se comporta de modo próprio: parte sai, parte cresce. Some as safras para obter o MRR total." },
        { formula: "MRR do mês t = MRR do mês t−1\n               + MRR novo\n               + expansão (MRR t−1 × taxa de expansão)\n               − contração (MRR t−1 × taxa de contração)\n               − churn (MRR t−1 × taxa de churn)" },
        { tabela: { cab: ["Mês", "MRR inicial", "Novo", "Expansão (1%)", "Churn (3%)", "MRR final"], linhas: [
          ["1", "100.000", "20.000", "1.000", "−3.000", "118.000"],
          ["2", "118.000", "20.000", "1.180", "−3.540", "135.640"],
          ["3", "135.640", "20.000", "1.356", "−4.069", "152.927"],
          ["6 (continua)", "…", "20.000", "…", "…", "≈ 202.700"],
        ] } },
        { p: "Veja que o churn de 3% sobre uma base crescente fica cada vez mais pesado: a venda nova de R$ 20.000 por mês chega a um **ponto de equilíbrio** onde ela só repõe a perda. Esse ponto é: **MRR de equilíbrio = MRR novo ÷ taxa de churn líquido**. Com R$ 20.000 de novo e 2% de churn líquido, o MRR tende a estabilizar em torno de R$ 1.000.000." },
      ],
    },
    {
      h: "5. Receita, margem e caixa",
      blocos: [
        { p: "Três visões que não se confundem:" },
        { ul: [
          "**Receita reconhecida**: o que a empresa ganhou no período (um contrato anual vira doze partes).",
          "**Recebido (caixa)**: o que entrou. Pode vir antecipado (anual à vista) ou atrasado (inadimplência).",
          "**Margem de contribuição**: receita menos custos variáveis (comissão, repasses, custo de entrega).",
        ] },
        { formula: "Caixa do mês = Recebido − custos variáveis − estrutura fixa − investimentos\nRunway (meses) = Caixa disponível ÷ queima mensal média" },
        { destaque: { titulo: "O crescimento que quebra", texto: "Um negócio com payback de 14 meses e contratos mensais precisa **financiar** 14 meses de cada cliente novo. Crescer rápido demais consome mais caixa do que o negócio gera. Modele o caixa, não só a receita." } },
      ],
    },
    {
      h: "6. Cenários e sensibilidade",
      blocos: [
        { p: "Rode **três cenários** com as premissas principais variando juntas: base (o plano), conservador (conversão −15%, churn +1 ponto, ticket −5%) e otimista (conversão +10%, churn −0,5 ponto). Em cada um, olhe a **receita do ano, o caixa mínimo e o mês em que ele ocorre**." },
        { p: "Depois faça a **sensibilidade**: varie uma premissa por vez em ±10% e veja o efeito na receita do ano. As premissas que mais mexem são as que você deve **medir melhor e gerenciar mais**." },
        { tabela: { cab: ["Premissa (±10%)", "Efeito na receita do ano (exemplo)", "Leitura"], linhas: [
          ["Taxa de conversão", "+/− 10%", "Alta sensibilidade; invista em processo."],
          ["Churn mensal", "+/− 6%", "Média; efeito acumulado."],
          ["Ticket", "+/− 10%", "Alta; mexe em tudo."],
          ["Ciclo de vendas", "+/− 3%", "Baixa para receita, alta para caixa."],
        ] } },
        { pratica: { itens: [
          "**Acrópole**: a carteira de recorrência cresce com cada venda; o modelo precisa de safras por mês e plano, com a validação mensal.",
          "**Galácticos**: setup (pontual) e mensalidade (recorrente) em linhas separadas; a capacidade vem de executivos e BDRs.",
          "**Finance**: o modelo é de volume de operações × margem × deságio, com sazonalidade e prazo de recebimento.",
          "**Energy**: receita por kWh fechado, com fatia da primeira fatura, recorrência a partir de certo mês e perda entre conta subida e validada.",
          "**MedSales**: monte o modelo mais simples possível (premissas, capacidade, funil, MRR, caixa) para 12 meses e rode os três cenários.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Seu modelo de 12 meses",
    passos: [
      "Liste as 12 premissas principais com valor atual e fonte.",
      "Monte a capacidade por mês com contratações e rampa.",
      "Calcule funil, vendas, MRR com churn e expansão, e caixa.",
      "Rode os três cenários e anote receita do ano e caixa mínimo.",
      "Descubra as duas premissas de maior sensibilidade e proponha uma ação para cada.",
    ],
  },
  checklist: [
    "Meu modelo separa premissas, cálculo e resultado.",
    "Sei calcular capacidade com rampa e rotatividade.",
    "Modelo safras de clientes com churn e expansão.",
    "Distingo receita reconhecida, recebido e margem.",
    "Rodo cenários e sensibilidade antes de decidir investimento.",
  ],
  leituras: [
    "*The Lean Startup*, Eric Ries: métricas acionáveis e contabilidade da inovação.",
    "David Skok (forEntrepreneurs): textos sobre unit economics e modelagem de negócios recorrentes.",
    "Prática: modele o seu negócio em planilha do zero, em três versões de complexidade crescente (simples, com safras, com caixa).",
  ],
};
