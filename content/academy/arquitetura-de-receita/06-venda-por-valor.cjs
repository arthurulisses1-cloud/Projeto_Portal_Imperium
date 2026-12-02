module.exports = {
  ordemRotulo: "Aula 06",
  nivel: "Nível 2 · Go-to-market",
  titulo: "Venda por valor",
  subtitulo: "Construir o caso de negócio com o cliente: dor, impacto, valor e prova",
  duracao: "60 min de leitura",
  resumo:
    "Como vender por valor (a base de qualquer venda consultiva, inclusive a de VaaS da Aula 14): diagnóstico de dor, quantificação de impacto, hipótese de valor, caso de negócio e prova. Cobre o fluxo discovery, valor e decisão, a matriz dor-impacto-solução, MEDDICC, o business case em uma página e as perguntas que levam o cliente a vender para si mesmo.",
  objetivos: [
    "conduzir uma descoberta que gere dor, impacto e urgência quantificados",
    "construir um caso de negócio de uma página que o decisor leve para a diretoria",
    "usar MEDDICC para qualificar e inspecionar oportunidades",
    "responder à objeção de preço mostrando valor, e não dando desconto",
  ],
  secoes: [
    {
      h: "1. O que é vender por valor",
      blocos: [
        { p: "**Venda por valor** é a abordagem em que a venda é conduzida como a construção, junto com o cliente, de um caso de negócio em que o ganho é maior que o investimento. O vendedor deixa de ser quem apresenta produto e passa a ser quem **ajuda o cliente a decidir bem**." },
        { destaque: { titulo: "Ligação com o VaaS", texto: "No VaaS (Aula 14), a Vorp vende a **função comercial como serviço** a outras empresas. Quem vende esse contrato precisa dominar a venda por valor: o cliente compra o resultado, e a conversa é o retorno em reais frente ao custo de um time interno." } },
        { p: "Vender por valor não é ser mais caro. É ser **o mais claro sobre o retorno**: o preço passa a ser uma fração do ganho e a conversa sai da comparação com concorrente." },
      ],
    },
    {
      h: "2. O fluxo: descoberta, valor, decisão",
      blocos: [
        {
          tabela: {
            cab: ["Fase", "Objetivo", "Entrega"],
            linhas: [
              ["**Descoberta**", "Entender situação, dor e consequência", "Dores priorizadas, com números do cliente."],
              ["**Valor**", "Mostrar o que muda e quanto vale", "Hipótese de valor e business case."],
              ["**Decisão**", "Alinhar critérios, decisores e prazo", "Plano de decisão com datas e responsáveis."],
            ],
          },
        },
      ],
    },
    {
      h: "3. Descoberta: da situação à consequência",
      blocos: [
        { p: "Use a sequência clássica do método **SPIN** (Neil Rackham), adaptada:" },
        { ul: [
          "**Situação**: como é hoje? (pergunte pouco; pesquise antes)",
          "**Problema**: o que não funciona?",
          "**Implicação**: o que isso custa? quem mais sofre? o que acontece se nada mudar?",
          "**Necessidade de solução**: o que valeria resolver? como o cliente imagina o resultado?",
        ] },
        { p: "O ponto de virada está nas **perguntas de implicação**. Elas transformam um incômodo em um problema com custo. \"Vocês perdem leads?\" é situação; **\"quantos leads por mês e quanto isso representa em receita que não aconteceu?\"** é implicação." },
        { destaque: { titulo: "Gap Selling", texto: "Em *Gap Selling*, Keenan propõe medir a **distância entre o estado atual e o estado desejado**. Quanto maior e mais custosa a distância, mais forte a compra. Quantifique os dois lados e o gap aparece." } },
      ],
    },
    {
      h: "4. Quantificar o impacto",
      blocos: [
        { p: "Valor que o cliente não consegue colocar em número não sustenta preço. Quatro fontes de valor, em ordem de força:" },
        {
          tabela: {
            cab: ["Fonte", "Exemplo", "Como medir"],
            linhas: [
              ["Receita adicional", "Mais conversão de leads que já existem", "Leads × melhoria de conversão × ticket."],
              ["Custo evitado", "Menos retrabalho, menos perda de lead", "Horas × custo-hora; perdas × valor."],
              ["Tempo e produtividade", "Time vende em vez de preencher planilha", "Horas liberadas × valor da hora de venda."],
              ["Risco reduzido", "Menos inadimplência, menos multas", "Probabilidade × valor do evento."],
            ],
          },
        },
        { formula: "Exemplo: cliente recebe 400 leads por mês, converte 5% e vende a R$ 6.000.\nReceita atual: 400 × 5% × 6.000 = R$ 120.000/mês\nSe a conversão sobe para 7% (hipótese conservadora): 400 × 7% × 6.000 = R$ 168.000/mês\nGanho: R$ 48.000/mês = R$ 576.000/ano\nInvestimento: R$ 8.000/mês = R$ 96.000/ano → retorno de 6 para 1" },
        { p: "Sempre peça ao cliente que **valide cada número** (\"essa conta está certa para vocês?\"). O número que ele corrige é mais forte do que o que você apresentou." },
      ],
    },
    {
      h: "5. O business case de uma página",
      blocos: [
        { p: "Entregue ao seu campeão um documento que ele consiga mostrar ao decisor sem você:" },
        { ol: [
          "**Situação atual** e o custo da inação, com números dele.",
          "**Resultado desejado**, com prazo.",
          "**Solução proposta**, em três linhas.",
          "**Retorno esperado** (ganho, investimento, payback) com premissas visíveis.",
          "**Riscos e como mitigamos**.",
          "**Próximos passos e datas**.",
        ] },
        { destaque: { titulo: "Prova", texto: "Cada afirmação do business case precisa de uma prova: caso parecido, número de cliente anterior, piloto. Sem prova, o caso é opinião." } },
      ],
    },
    {
      h: "6. MEDDICC: qualificar pelo que importa",
      blocos: [
        { p: "MEDDICC é um método de qualificação usado em vendas de ticket alto. Cada letra é uma pergunta que, sem resposta, deixa a oportunidade em risco:" },
        {
          tabela: {
            cab: ["Letra", "Significa", "Pergunta"],
            linhas: [
              ["M", "Metrics (métricas)", "Que resultado o cliente quer medir e qual o valor?"],
              ["E", "Economic buyer", "Quem aprova o dinheiro? Já falamos com ele?"],
              ["D", "Decision criteria", "Como vão escolher? Que critérios pesam mais?"],
              ["D", "Decision process", "Quais etapas, quem participa, qual o prazo?"],
              ["I", "Identify pain", "Qual dor justifica agir agora?"],
              ["C", "Champion", "Quem vende por nós internamente?"],
              ["C", "Competition", "Contra quem ou o quê estamos disputando (inclui não fazer nada)?"],
            ],
          },
        },
        { p: "Use como **checklist de pipeline**: oportunidade sem economic buyer identificado ou sem dor quantificada não deve estar em estágio de proposta." },
      ],
    },
    {
      h: "7. Preço sem desconto",
      blocos: [
        { ul: [
          "Quando o cliente diz \"está caro\", **pergunte comparado a quê**: ao orçamento, ao concorrente, ao ganho?",
          "Volte ao business case: o preço é uma fração do retorno. Mostre o **custo de adiar**.",
          "Se for preciso ceder, **troque** (prazo menor, escopo menor, pagamento antecipado), nunca ceda de graça.",
          "Desconto dado é preço que o cliente vai querer de novo na renovação.",
        ] },
        { pratica: { itens: [
          "**Acrópole**: a conversa de valor está na previsibilidade de receita do cliente. Use os números de leads e de conversão dele para construir o caso.",
          "**Galácticos**: o valor é custo evitado de contratar e treinar um time de vendas. Compare com o custo de um vendedor interno de verdade.",
          "**Finance**: o valor é o custo de esperar o recebimento. Compare com a taxa que o cliente já paga em outras fontes de capital.",
          "**Energy**: o valor é a economia mensal na fatura. A conta precisa ser simples e visível.",
          "**MedSales**: refaça uma venda recente com a estrutura do business case. O que faltou perguntar?",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Business case de uma página",
    passos: [
      "Escolha uma oportunidade real em andamento.",
      "Liste as perguntas de implicação que você ainda não fez.",
      "Monte o business case de uma página com números do cliente e premissas visíveis.",
      "Faça a checagem MEDDICC e marque o que está em branco.",
      "Planeje a conversa para fechar as lacunas mais perigosas.",
    ],
  },
  checklist: [
    "Faço perguntas de implicação que geram custo e urgência.",
    "Quantifico o valor com números que o cliente validou.",
    "Sei entregar um business case de uma página ao campeão.",
    "Uso MEDDICC para inspecionar o pipeline.",
    "Troco condições em vez de dar desconto.",
  ],
  leituras: [
    "*SPIN Selling*, Neil Rackham: o estudo por trás das perguntas de implicação.",
    "*Gap Selling*, Jack Keenan: venda como diagnóstico de problema.",
    "*The Challenger Sale*, Matthew Dixon e Brent Adamson: ensinar o cliente algo novo.",
    "*Never Split the Difference*, Chris Voss: negociação sem ceder à toa.",
  ],
};
