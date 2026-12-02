module.exports = {
  ordemRotulo: "Aula 10",
  nivel: "Nível 4 · Escala",
  titulo: "Retenção, expansão e unit economics",
  subtitulo: "Por que a receita que fica vale mais que a que chega",
  duracao: "55 min de leitura",
  resumo:
    "Retenção como parte da arquitetura: onboarding, sucesso do cliente, saúde de conta, renovação, upsell e cross-sell. Análise de churn e de coortes, NRR e GRR, o gráfico do balde furado, LTV:CAC por segmento e o ciclo de recorrência com validação mensal.",
  objetivos: [
    "calcular GRR e NRR e interpretar a diferença",
    "ler uma tabela de coortes de retenção",
    "desenhar o onboarding e o ciclo de renovação",
    "criar um índice de saúde de conta",
    "identificar oportunidades de expansão e o momento certo de oferecer",
  ],
  secoes: [
    {
      h: "1. O balde furado",
      blocos: [
        { p: "Imagine a receita como um balde: a venda nova entra por cima e o churn sai pelo fundo. Um negócio que perde 5% da base por mês precisa vender, em um ano, o equivalente a cerca de 46% da base só para ficar no lugar (1 − 0,95¹²). **Reduzir o furo costuma ser mais barato do que aumentar a torneira.**" },
        { formula: "Base de MRR hoje:                 R$ 200.000\nChurn mensal de receita:          4%\nPerda por ano (aprox.):           R$ 200.000 × (1 − 0,96¹²) ≈ R$ 77.000\nPara só repor essa perda, é preciso vender R$ 77.000 de MRR novo por ano." },
      ],
    },
    {
      h: "2. GRR e NRR",
      blocos: [
        {
          tabela: {
            cab: ["Métrica", "Fórmula", "Leitura"],
            linhas: [
              ["**GRR** (retenção bruta)", "(MRR inicial − contração − churn) ÷ MRR inicial", "Nunca passa de 100%. Mede a capacidade de **manter**."],
              ["**NRR** (retenção líquida)", "(MRR inicial + expansão − contração − churn) ÷ MRR inicial", "Pode passar de 100%. Mede **manter e crescer** a base."],
            ],
          },
        },
        { ul: [
          "**GRR alto e NRR ao redor de 100%**: base estável, sem expansão. Falta oferta de crescimento.",
          "**GRR baixo e NRR alto**: poucos clientes grandes crescem e escondem muitos que saem. Perigoso.",
          "**GRR alto e NRR acima de 110%**: o motor de receita mais forte. Crescimento composto sem depender só de venda nova.",
        ] },
      ],
    },
    {
      h: "3. Coortes: a verdade sobre retenção",
      blocos: [
        { p: "Uma **coorte** é um grupo de clientes que começou no mesmo período. Acompanhe, mês a mês, quantos continuam. A média geral esconde se os clientes novos estão saindo mais rápido que os antigos." },
        { tabela: { cab: ["Coorte (mês de entrada)", "Mês 1", "Mês 3", "Mês 6", "Mês 12"], linhas: [
          ["Jan", "100%", "88%", "78%", "65%"],
          ["Fev", "100%", "84%", "72%", "—"],
          ["Mar", "100%", "79%", "—", "—"],
        ] } },
        { p: "Neste exemplo as coortes novas retêm **menos** que as antigas: um sinal de que a qualidade da venda ou do onboarding piorou (ICP frouxo, promessa maior que a entrega). Uma média de 80% esconderia isso." },
      ],
    },
    {
      h: "4. Onboarding: onde a retenção se decide",
      blocos: [
        { p: "A maior parte do churn de longo prazo é decidida nos **primeiros 60 a 90 dias**. O cliente precisa chegar rápido ao **primeiro resultado**, o *aha moment*." },
        { ol: [
          "**Defina o primeiro resultado** que prova o valor (primeira venda feita, primeiro relatório útil, primeira economia na fatura).",
          "**Meça o tempo até o primeiro resultado** (TTV, *time to value*) e reduza-o.",
          "**Passe o bastão** de vendas para o sucesso com um registro do que foi prometido (o mapa da venda) e dos números de sucesso combinados.",
          "**Marque marcos** em 7, 30 e 90 dias, com ação e responsável.",
        ] },
        { destaque: { titulo: "Promessa e entrega", texto: "Quando vendas promete mais do que a entrega consegue, o churn aparece em 60 a 90 dias. A arquitetura de receita inclui **garantir que o que se vende é o que se entrega**." } },
      ],
    },
    {
      h: "5. Saúde de conta e renovação",
      blocos: [
        { p: "Não espere o cliente pedir cancelamento. Monte um índice simples de **saúde de conta**, com 4 a 6 sinais:" },
        { tabela: { cab: ["Sinal", "Verde", "Amarelo", "Vermelho"], linhas: [
          ["Uso e engajamento", "Uso regular", "Uso caindo", "Sem uso há 30 dias"],
          ["Resultado atingido", "Acima da meta combinada", "Abaixo, com plano", "Sem resultado"],
          ["Relacionamento", "Campeão ativo", "Campeão mudou", "Sem contato"],
          ["Pagamento", "Em dia", "Atrasos pontuais", "Atraso recorrente"],
          ["Satisfação", "Elogia e indica", "Neutro", "Reclama"],
        ] } },
        { p: "A **renovação** começa 90 dias antes do vencimento, com revisão de resultado, atualização do plano e conversa de expansão, e não quando o contrato vai vencer. Contratos mensais pedem **validação periódica**, como uma rotina mensal de confirmar quem continua ativo e pagando." },
      ],
    },
    {
      h: "6. Expansão: crescer dentro da base",
      blocos: [
        { ul: [
          "**Upsell**: plano maior, mais volume, mais usuários.",
          "**Cross-sell**: produto ou serviço complementar.",
          "**Indicação**: novos clientes pela base satisfeita.",
        ] },
        { p: "Quando oferecer? Quando o cliente **atingiu um resultado** e tem **um novo objetivo** ou quando **encostou no limite** do plano. Oferta antes do resultado soa como pressão e abre risco de churn." },
        { h3: "Unit economics por segmento" },
        { p: "Calcule LTV:CAC, payback e retenção **por segmento e por canal**. É comum que 20% dos segmentos gerem a maior parte do lucro e que alguns segmentos tenham LTV:CAC abaixo de 1. Direcione a aquisição para onde a conta fecha e pare de subsidiar onde não fecha." },
        { pratica: { itens: [
          "**Acrópole**: acompanhe a coorte de clientes por plano e por canal de origem. A implantação foi concluída? O cliente vendeu mais? Esse é o sinal de retenção.",
          "**Galácticos**: o modelo é de recorrência. Mantenha a rotina mensal de validação de quem segue ativo e pagando, e acompanhe a idade média da carteira.",
          "**Finance**: a retenção aqui é **recompra**: clientes que voltam com novas operações. Meça a taxa de retorno e o tempo entre operações.",
          "**Energy**: a recorrência da fatura depende de a conta permanecer ativa e do cliente seguir na base. Acompanhe a perda depois da validação.",
          "**MedSales**: monte sua primeira tabela de coortes. Os clientes novos retêm mais ou menos que os antigos?",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Diagnóstico de retenção",
    passos: [
      "Calcule GRR e NRR dos últimos 6 meses.",
      "Monte a tabela de coortes mensais dos últimos 12 meses.",
      "Compare a retenção por canal e por segmento e liste onde LTV:CAC é menor que 3.",
      "Escreva o primeiro resultado (aha moment) do seu cliente e meça o tempo até ele.",
      "Crie o índice de saúde de conta com 5 sinais e classifique 20 clientes.",
    ],
  },
  checklist: [
    "Sei calcular GRR e NRR e explicar a diferença.",
    "Leio uma tabela de coortes e identifico piora de qualidade.",
    "Meu onboarding tem marcos em 7, 30 e 90 dias.",
    "Tenho um índice de saúde de conta atualizado.",
    "Começo a renovação 90 dias antes do vencimento.",
  ],
  leituras: [
    "*Customer Success*, Dan Steinman, Nick Mehta e Lincoln Murphy: estrutura de sucesso do cliente.",
    "David Skok, \"SaaS Metrics 2.0\": churn, NRR e unit economics.",
    "*Hacking Growth*, Sean Ellis e Morgan Brown: capítulos de ativação e retenção.",
  ],
};
