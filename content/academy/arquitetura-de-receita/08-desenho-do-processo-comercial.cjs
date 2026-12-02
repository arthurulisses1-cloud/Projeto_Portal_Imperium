module.exports = {
  ordemRotulo: "Aula 08",
  nivel: "Nível 3 · Aquisição e conversão",
  titulo: "Desenho do processo comercial",
  subtitulo: "Etapas, critérios de saída, handoffs e o mapa da venda",
  duracao: "55 min de leitura",
  resumo:
    "Como desenhar o funil de vendas como processo: etapas com critério de entrada e saída, qualificação (BANT, SPICED, MEDDICC), handoff entre SDR e closer, cadência de follow-up, proposta e fechamento, e como medir cada etapa. Inclui o mapa da venda como documento vivo.",
  objetivos: [
    "desenhar etapas de funil com critérios objetivos de saída",
    "escolher um método de qualificação adequado ao ticket",
    "definir o handoff entre SDR e closer sem perder informação",
    "estruturar a proposta e o follow-up até o fechamento",
    "montar o mapa da venda de um cliente",
  ],
  secoes: [
    {
      h: "1. Processo é o que torna a venda ensinável",
      blocos: [
        { p: "Sem processo, cada vendedor vende do seu jeito e a empresa só descobre o que funcionou olhando o resultado. Com processo, o gestor vê **onde** a venda trava, **quem** está fora do padrão e **o que** ensinar." },
        { destaque: { titulo: "Etapa é critério, não clima", texto: "Uma etapa de funil só vale se for definida por **o que o cliente fez ou confirmou**, e não por \"como o vendedor sente\". Mover uma oportunidade de etapa exige uma evidência." } },
      ],
    },
    {
      h: "2. Etapas com critérios de saída",
      blocos: [
        { p: "Um desenho comum de funil de vendas B2B, com critério de saída de cada etapa. Ajuste os nomes e os critérios à sua realidade:" },
        {
          tabela: {
            cab: ["Etapa", "Critério de saída (evidência)", "Dono"],
            linhas: [
              ["1. Lead qualificado", "Perfil do ICP e dor inicial confirmada em contato", "SDR"],
              ["2. Reunião agendada", "Data marcada com o decisor ou com quem leva ao decisor", "SDR"],
              ["3. Reunião realizada", "Descoberta feita: dor, impacto e critérios de decisão registrados", "Closer"],
              ["4. Proposta enviada", "Business case apresentado e preço acordado em princípio", "Closer"],
              ["5. Negociação", "Objeções tratadas, decisor e prazo de decisão confirmados", "Closer"],
              ["6. Ganho", "Contrato assinado e primeira cobrança confirmada", "Closer"],
              ["Perdido", "Motivo registrado com um dos motivos padrão", "Quem perdeu"],
            ],
          },
        },
        { p: "Duas regras: **toda etapa tem um dono e uma probabilidade média de ganho**, e **toda oportunidade perdida tem motivo padronizado**. O motivo de perda é a melhor fonte de aprendizado do negócio (Aula 09)." },
      ],
    },
    {
      h: "3. Qualificação: quanto, quando e como",
      blocos: [
        {
          tabela: {
            cab: ["Método", "Pergunta central", "Melhor para"],
            linhas: [
              ["BANT", "Orçamento, autoridade, necessidade, prazo", "Ticket baixo a médio, ciclo curto."],
              ["SPICED", "Situação, problema, impacto, evento crítico, decisão", "Venda consultiva de médio ticket."],
              ["MEDDICC", "Métricas, decisor econômico, critérios, processo, dor, campeão, concorrência", "Ticket alto, vários decisores."],
              ["GPCT/BANT-C", "Metas, planos, desafios, cronograma", "Equipes com forte pré-vendas."],
            ],
          },
        },
        { p: "Quanto mais caro e complexo o contrato, mais profunda a qualificação. **Qualificar cedo é gentileza**: tirar do funil quem não vai comprar libera o tempo do time para quem vai." },
        { destaque: { titulo: "Evento crítico", texto: "O melhor sinal de urgência é um **evento com data**: uma meta do trimestre, uma abertura de unidade, uma mudança de gestão, uma renovação de contrato com concorrente. Pergunte \"o que acontece se isso não estiver resolvido até quando?\"." } },
      ],
    },
    {
      h: "4. Handoff entre SDR e closer",
      blocos: [
        { p: "O momento mais frágil do funil é a passagem da conversa de uma pessoa para outra. Quando o closer repete as perguntas, o cliente percebe que ninguém o ouviu. Padronize:" },
        { ul: [
          "**Registro mínimo obrigatório** antes da reunião: dor, quem decide, contexto, o que já foi dito, expectativa do cliente.",
          "**Apresentação feita pelo SDR** (\"vou te apresentar a quem vai te ajudar a resolver isso\") e, se possível, presença do SDR no começo da reunião.",
          "**Devolutiva** do closer ao SDR em até 24 horas: a reunião foi boa? o lead tinha o perfil?",
          "**Reunião não realizada**: regra para reagendar, com limite de tentativas.",
        ] },
        { p: "A devolutiva fecha o ciclo de aprendizado. Sem ela, o SDR continua levando leads que o closer descarta." },
      ],
    },
    {
      h: "5. Cadência de follow-up",
      blocos: [
        { p: "A maior parte das vendas de ticket médio ou alto se decide **depois do primeiro contato**. O follow-up planejado é o que separa quem fecha de quem desaparece." },
        { ul: [
          "Toda reunião termina com **próximo passo, data e responsável** combinados com o cliente.",
          "Depois da proposta, a cadência típica é de 3 a 4 toques em 10 a 14 dias, **cada um com um motivo novo** (um caso, uma dúvida respondida, um prazo).",
          "Pare quando o cliente disser não com clareza; **volte quando o evento crítico mudar**.",
        ] },
      ],
    },
    {
      h: "6. Proposta e fechamento",
      blocos: [
        { ol: [
          "A proposta **repete o que o cliente disse** (dor, impacto, critério) antes de apresentar preço.",
          "Entrega o **business case** (Aula 06) e deixa claros escopo, prazo, preço e condições.",
          "Apresentada **em conversa**, e não só enviada por mensagem.",
          "Fechamento sempre com **pergunta de decisão**: \"o que falta para avançarmos?\".",
          "Contrato simples, assinatura e **primeira cobrança confirmada** antes de dar a venda por ganha.",
        ] },
      ],
    },
    {
      h: "7. O mapa da venda",
      blocos: [
        { p: "O **mapa da venda** é um documento de uma página, por cliente ou por segmento, que o time consulta na conversa: quem é o cliente, que medos e desejos ele tem, que números importam, que objeções esperar e como respondê-las. Ele conecta o discovery ao fechamento e padroniza a qualidade da conversa entre vendedores." },
        { tabela: { cab: ["Bloco do mapa", "Conteúdo"], linhas: [
          ["Quem é o cliente", "ICP, porte, decisor, contexto"],
          ["Medos e desejos", "O que ele teme perder e o que quer conquistar"],
          ["Números que importam", "Métricas que o cliente acompanha e que a venda deve mexer"],
          ["Exclusividades", "O que só você oferece, e a prova"],
          ["Objeções e respostas", "As cinco principais, com resposta e pergunta de volta"],
        ] } },
        { pratica: { itens: [
          "**Acrópole**: use os critérios de saída para evitar propostas enviadas sem decisor presente. Cada reunião realizada precisa de dor e impacto registrados.",
          "**Galácticos**: o handoff entre BDR e executivo é o centro; padronize o registro e a devolutiva em 24 horas.",
          "**Finance**: a qualificação é documental. Inclua na etapa os documentos mínimos para a operação seguir e reduza retrabalho.",
          "**Energy**: critérios de saída entre conta subida e validação precisam ser objetivos para evitar contas inviáveis.",
          "**MedSales**: escreva suas etapas com critério de saída. Quantas oportunidades hoje estão numa etapa sem evidência?",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Reescreva o seu funil",
    passos: [
      "Liste as etapas atuais do seu CRM.",
      "Para cada etapa, escreva o critério de saída com evidência e o dono.",
      "Revise 20 oportunidades abertas e mova as que não têm a evidência da etapa em que estão.",
      "Escreva o registro mínimo do handoff e a devolutiva.",
      "Monte um mapa da venda de uma página para o seu ICP.",
    ],
  },
  checklist: [
    "Cada etapa do funil tem critério de saída com evidência.",
    "Sei escolher BANT, SPICED ou MEDDICC pelo ticket.",
    "O handoff tem registro mínimo e devolutiva em 24 horas.",
    "Toda reunião termina com próximo passo, data e responsável.",
    "Existe um mapa da venda que o time consulta.",
  ],
  leituras: [
    "*The Challenger Sale*, Dixon e Adamson: como conduzir a conversa de venda consultiva.",
    "*Founding Sales*, Peter Kazanjy: construir processo comercial do zero.",
    "*Blueprints for a SaaS Sales Organization*, Jacco van der Kooij e Fernando Pereira: desenho de organização e processo de vendas.",
  ],
};
