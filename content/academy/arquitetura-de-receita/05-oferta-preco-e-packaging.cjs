module.exports = {
  ordemRotulo: "Aula 05",
  nivel: "Nível 2 · Go-to-market",
  titulo: "Oferta, preço e packaging",
  subtitulo: "Desenhar o que vendemos, em que pacote e por quanto, para gerar receita e caixa saudáveis",
  duracao: "55 min de leitura",
  resumo:
    "Como estruturar a oferta (produto, serviço, garantias), como precificar por valor e não por custo, como montar planos bons-melhor-ótimo, como combinar setup com recorrência e como o formato do contrato (mensal, semestral, anual, parcelado) afeta caixa, churn e comissão.",
  objetivos: [
    "diferenciar preço por custo, por concorrência e por valor",
    "montar três planos com âncora e degraus de valor",
    "combinar setup e recorrência sem distorcer o MRR",
    "escolher o formato de contrato e o fluxo de pagamento que protegem o caixa",
  ],
  secoes: [
    {
      h: "1. Oferta não é só produto",
      blocos: [
        { p: "A **oferta** é tudo o que o cliente recebe pelo preço que paga: o entregável, o resultado esperado, o prazo, as garantias, o suporte, o contrato e as condições de pagamento. Uma oferta forte reduz objeções antes de elas aparecerem." },
        { ul: [
          "**Resultado prometido**: o que muda para o cliente, com prazo.",
          "**Mecanismo**: como entregamos (método, equipe, tecnologia).",
          "**Prova**: casos, números, depoimentos.",
          "**Redução de risco**: garantia, piloto, saída clara.",
          "**Condição**: preço, forma de pagamento, urgência legítima.",
        ] },
        { destaque: { titulo: "Teste da oferta", texto: "Escreva a oferta em uma frase: *\"Para [ICP] que [problema], entregamos [resultado] em [prazo], com [mecanismo], por [preço], com [garantia].\"* Se não fecha, o time vai improvisar a venda." } },
      ],
    },
    {
      h: "2. Três maneiras de precificar",
      blocos: [
        {
          tabela: {
            cab: ["Método", "Como", "Problema"],
            linhas: [
              ["Por custo", "Custo + margem", "Ignora o valor percebido; deixa dinheiro na mesa ou perde venda."],
              ["Por concorrência", "Alinhar ao mercado", "Vira guerra de preço e comoditiza a oferta."],
              ["**Por valor**", "Preço como fração do ganho do cliente", "Exige entender o resultado financeiro do cliente (Aula 06)."],
            ],
          },
        },
        { p: "Uma regra prática de preço por valor: cobrar entre **10% e 30% do valor econômico** que o cliente captura, respeitando o que o mercado aceita. Se o cliente ganha R$ 120 mil por ano com a solução, um preço de R$ 12 a 36 mil é defensável." },
        { formula: "Valor econômico anual = ganho de receita + custo evitado + tempo economizado (em R$)\nPreço-alvo = 10% a 30% do valor econômico\nPiso = custo para servir + margem mínima\nTeto = valor da melhor alternativa do cliente" },
      ],
    },
    {
      h: "3. Packaging: bom, melhor, ótimo",
      blocos: [
        { p: "Oferecer três pacotes dá ao cliente uma escolha **entre opções**, e não entre comprar ou não comprar. O pacote do meio costuma ser o que você quer vender; o de cima ancora o preço e atende quem precisa de mais; o de baixo captura quem não compraria nada." },
        {
          tabela: {
            cab: ["Pacote", "Para quem", "Como projetar"],
            linhas: [
              ["Essencial", "Quem está começando ou tem pouca verba", "Entrega o mínimo para ter resultado; sem os itens que geram mais custo para você."],
              ["**Padrão**", "O ICP central", "Entrega o resultado completo; é o seu pacote de referência."],
              ["Premium", "Quem quer mais velocidade, escala ou exclusividade", "Inclui mais volume, prioridade, acompanhamento; ancora o preço."],
            ],
          },
        },
        { p: "Regra de ouro: os pacotes se separam por **valor entregue**, nunca por funcionalidades aleatórias. Cada degrau precisa ter uma razão clara para existir." },
      ],
    },
    {
      h: "4. Setup mais recorrência",
      blocos: [
        { p: "Muitos modelos combinam uma cobrança inicial (**setup**, implantação, taxa de originação) com uma mensalidade. Isso protege o caixa no começo e cobre o custo de colocar o cliente para rodar." },
        { ul: [
          "O setup **paga o custo de aquisição e implantação**; a mensalidade paga a operação e gera a margem de longo prazo.",
          "Setup alto com mensalidade baixa atrai cliente que sai depois do primeiro ciclo. Setup baixo com mensalidade alta alonga o payback.",
          "Reporte **separado**: MRR é a mensalidade; setup é receita pontual.",
        ] },
        { destaque: { titulo: "Cuidado com o excedente de setup", texto: "Quando o setup cobrado passa muito do custo real, ele vira margem imediata, mas também vira atrito de venda. Quando o setup é subsidiado, a venda fica mais fácil, mas o payback piora. Decida conscientemente em qual lado ficar e alinhe a comissão a essa decisão." } },
      ],
    },
    {
      h: "5. Contrato e fluxo de caixa",
      blocos: [
        { p: "O formato de pagamento muda o caixa, o churn e o comportamento do time. Compare:" },
        {
          tabela: {
            cab: ["Formato", "Vantagem", "Cuidado"],
            linhas: [
              ["Mensal", "Barreira de entrada baixa; fácil de vender", "Churn alto e previsibilidade menor."],
              ["Semestral ou anual à vista", "Caixa antecipado; cliente comprometido", "Receita reconhecida ao longo do tempo; atenção a reembolso e à renovação."],
              ["Parcelado", "Facilita o fechamento de ticket alto", "Risco de inadimplência; defina quem assume."],
              ["Com fidelidade e multa", "Protege o investimento de implantação", "Aumenta a objeção; use com valor claro."],
            ],
          },
        },
        { p: "Comissão e metas precisam seguir a mesma lógica. Se o time ganha sobre o valor à vista e a empresa vive de recorrência, a venda de plano anual antecipado distorce o MRR do mês. A solução é **medir e remunerar o que a empresa precisa** (Aula 11)." },
        { pratica: { itens: [
          "**Acrópole**: planos de entrada, o plano padrão e implantação de CRM como serviço adicional. Veja quanto do recebido do mês é plano e quanto é implantação.",
          "**Galácticos**: setup mais recorrência. A carteira de recorrência cresce com cada venda; acompanhe quantos meses cada contrato cobre.",
          "**Finance**: o preço é a margem da operação e o deságio; defina a tabela por faixa de ticket e por risco.",
          "**Energy**: a receita é uma fatia da primeira fatura e uma recorrência depois; trate as duas como produtos separados no modelo.",
          "**MedSales**: escreva a oferta em uma frase e desenhe os 3 pacotes. Qual deles hoje você vende sempre?",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Reprecificar uma oferta",
    passos: [
      "Escolha uma oferta atual e escreva-a no formato da frase da seção 1.",
      "Estime o valor econômico anual que o cliente captura e calcule o preço-alvo de 10% a 30%.",
      "Monte os três pacotes (essencial, padrão, premium) e justifique cada degrau por valor entregue.",
      "Defina setup e mensalidade e calcule o payback com o seu CAC.",
      "Liste que objeções cada pacote reduz e quais cria.",
    ],
  },
  checklist: [
    "Sei escrever a oferta em uma frase com resultado, prazo, mecanismo, preço e garantia.",
    "Preciso por valor e sei estimar o valor econômico do cliente.",
    "Tenho três pacotes com lógica de degraus.",
    "Separo MRR de receita pontual em todo relatório.",
  ],
  leituras: [
    "*Monetizing Innovation*, Madhavan Ramanujam e Georg Tacke: preço desenhado antes do produto.",
    "*Pricing with Confidence*, Ronald Baker: preço por valor para serviços.",
    "*$100M Offers*, Alex Hormozi: como construir uma oferta difícil de recusar.",
  ],
};
