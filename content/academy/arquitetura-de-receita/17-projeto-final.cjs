module.exports = {
  ordemRotulo: "Aula 17",
  nivel: "Nível 5 · Avançado",
  titulo: "Projeto final: a arquitetura de receita de um negócio",
  subtitulo: "Aplicar tudo em um documento que você pode apresentar à liderança",
  duracao: "Projeto de 2 a 4 semanas",
  resumo:
    "Projeto de conclusão do módulo. Você escolhe um negócio (por exemplo, o MedSales ou uma equipe da Vorp) e entrega o documento completo de arquitetura de receita: diagnóstico, ICP, oferta, GTM, processo, retenção, estrutura, dados, modelo e plano de 90 dias. Traz o roteiro, os critérios de avaliação (rubrica) e um plano de estudo de continuidade.",
  objetivos: [
    "consolidar o conteúdo do módulo em um documento único e aplicável",
    "apresentar o diagnóstico e o plano com números e prioridade",
    "avaliar a própria entrega pela rubrica de 100 pontos",
    "traçar o plano de estudos para os próximos 12 meses",
  ],
  secoes: [
    {
      h: "1. O desafio",
      blocos: [
        { p: "Escolha **um negócio real** e entregue a sua arquitetura de receita completa. O documento deve poder ser apresentado ao dono do negócio e conduzir decisões e investimentos nos próximos 90 dias." },
        { destaque: { titulo: "Sugestões de negócio", texto: "MedSales, Acrópole, Galácticos (Match Sales), Vorp Finance, Maximus Energy ou um cliente da Vorp. Quanto mais dados reais você tiver, melhor o projeto." } },
      ],
    },
    {
      h: "2. Estrutura do documento (12 a 25 páginas)",
      blocos: [
        { tabela: { cab: ["Parte", "Conteúdo", "Aulas de apoio"], linhas: [
          ["1. Resumo executivo", "Situação, principal gargalo, três recomendações, impacto esperado em R$", "01"],
          ["2. Diagnóstico quantitativo", "Receita, MRR, ticket, conversão por etapa, CAC, LTV, payback, churn, NRR", "02, 09, 10"],
          ["3. Mercado e ICP", "TAM/SAM/SOM, ICP pontuado, personas, posicionamento", "03"],
          ["4. Oferta e preço", "Frase de oferta, pacotes, setup e recorrência, contrato", "05, 06"],
          ["5. GTM e demanda", "Canvas de GTM, portfólio de canais, definições MQL/SQL, SLA", "04, 07"],
          ["6. Processo comercial", "Etapas com critérios, handoff, qualificação, mapa da venda", "08"],
          ["7. Retenção e expansão", "Onboarding, saúde de conta, renovação, expansão", "10"],
          ["8. Pessoas e incentivos", "Estrutura, capacidade, quotas, plano de comissão", "11"],
          ["9. Dados e governança", "Dicionário de métricas, painéis, rituais, forecast", "12"],
          ["10. Modelo financeiro", "Premissas, três cenários, sensibilidade, caixa", "13"],
          ["11. Estratégia e modelo de negócio", "Vantagem competitiva, lugar no portfólio, expansão e, se couber, o modelo de VaaS", "14, 15"],
          ["12. Plano de 90 dias", "Scorecard, priorização ICE, plano 30-60-90, gestão da mudança", "16"],
        ] } },
      ],
    },
    {
      h: "3. Rubrica de avaliação (100 pontos)",
      blocos: [
        { tabela: { cab: ["Critério", "Pontos", "Excelente quando"], linhas: [
          ["Qualidade do diagnóstico", "20", "Usa números reais, mostra o gargalo com evidência e separa causa de sintoma."],
          ["Clareza do ICP e da oferta", "10", "ICP com critérios mensuráveis; oferta em uma frase; pacotes lógicos."],
          ["Coerência do GTM e do processo", "15", "Canais ligados ao ticket; funil com critérios de saída; handoff definido."],
          ["Retenção e expansão", "10", "Mostra onde o cliente sai e o que fazer; tem índice de saúde."],
          ["Pessoas e incentivos", "10", "Capacidade calculada; comissão alinhada à estratégia e testada nos cenários."],
          ["Dados e governança", "10", "Dicionário claro; forecast com categorias; rituais definidos."],
          ["Modelo financeiro", "10", "Três cenários; sensibilidade; caixa."],
          ["Plano de 90 dias", "10", "Priorizado, com donos, datas e métricas de sucesso."],
          ["Comunicação", "5", "Direto, visual, apresentável em 20 minutos."],
        ] } },
        { p: "**Níveis**: 90 a 100, nível de especialista; 75 a 89, avançado; 60 a 74, praticante; abaixo de 60, volte às aulas das partes com menor nota." },
      ],
    },
    {
      h: "4. Roteiro de apresentação (20 minutos)",
      blocos: [
        { ol: [
          "**2 min**: o negócio e a meta.",
          "**4 min**: o diagnóstico em três números.",
          "**4 min**: o principal gargalo e a causa.",
          "**6 min**: as três recomendações, o impacto esperado e o modelo.",
          "**2 min**: o plano de 90 dias.",
          "**2 min**: riscos e o que você precisa da liderança.",
        ] },
        { destaque: { titulo: "Teste final", texto: "Depois de apresentar, pergunte à liderança: *\"O que você decidiria diferente depois disto?\"*. Se a resposta for \"nada\", ou o projeto não traz decisão, ou ela já estava tomada. Aperfeiçoe até haver uma decisão." } },
      ],
    },
    {
      h: "5. Depois do módulo: plano de 12 meses",
      blocos: [
        { tabela: { cab: ["Trimestre", "Foco", "Prática"], linhas: [
          ["1", "Aplicar o plano de 90 dias no negócio escolhido", "Rodar, medir, ajustar; refazer o scorecard."],
          ["2", "Aprofundar em dados e modelagem", "Construir o modelo para dois negócios e usar em decisão de contratação."],
          ["3", "Aprofundar em estratégia e portfólio", "Ler *7 Powers* e *Playing to Win*; escrever a tese de cada negócio."],
          ["4", "Ensinar", "Dar uma aula interna sobre um tema do módulo; ensinar consolida."],
        ] } },
        { p: "Especialista em arquitetura de receita se torna quem **repete o ciclo** (diagnosticar, desenhar, implantar, medir, aprender) em vários negócios. A cada ciclo, o seu olhar para onde a máquina quebra fica mais rápido." },
      ],
    },
  ],
  exercicio: {
    titulo: "Entregue o projeto",
    passos: [
      "Escolha o negócio e reúna os dados dos últimos 6 a 12 meses.",
      "Preencha cada parte do documento usando os materiais do módulo (templates, scorecard, plano de 90 dias).",
      "Avalie sua própria entrega pela rubrica e anote o que está fraco.",
      "Apresente em 20 minutos a alguém da liderança e registre as decisões geradas.",
      "Refaça o Mapa de gargalos da Aula 01 e compare com o primeiro.",
    ],
  },
  checklist: [
    "O documento tem as 12 partes e usa números reais.",
    "Há pelo menos três recomendações priorizadas, com impacto estimado em R$.",
    "O plano de 90 dias tem donos, datas e métricas.",
    "Apresentei a alguém e saiu ao menos uma decisão.",
    "Defini meu plano de estudo dos próximos 12 meses.",
  ],
  leituras: [
    "Reveja a lista de leituras de cada aula e escolha uma por trimestre.",
    "Acompanhe conteúdos de RevOps, Revenue Architecture (Winning by Design) e Product-Led/Sales-Led Growth para se manter atualizado.",
  ],
};
