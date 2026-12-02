module.exports = {
  ordemRotulo: "Aula 07",
  nivel: "Nível 3 · Aquisição e conversão",
  titulo: "Arquitetura de demanda",
  subtitulo: "Gerar oportunidades suficientes, qualificadas e a um custo que compensa",
  duracao: "55 min de leitura",
  resumo:
    "Como desenhar a geração de demanda: portfólio de canais com CAC por canal, definição de lead, MQL e SQL, lead scoring, acordo entre marketing e vendas (SLA), outbound com cadência, programa de indicação e parcerias, e o método de testar canal novo sem queimar caixa.",
  objetivos: [
    "montar um portfólio de canais e medir CAC e payback por canal",
    "definir lead, MQL, SQL e oportunidade com critérios claros",
    "criar um SLA entre geração de demanda e vendas",
    "estruturar um programa de indicação e de parcerias",
    "testar um canal novo com orçamento e prazo definidos",
  ],
  secoes: [
    {
      h: "1. Demanda é portfólio, não canal",
      blocos: [
        { p: "Depender de um único canal é o maior risco de aquisição: uma mudança de algoritmo, de preço de mídia ou de pessoa-chave derruba o funil. Pense como em um portfólio de investimentos: **um canal principal, um secundário em crescimento e um ou dois experimentos**." },
        {
          tabela: {
            cab: ["Papel no portfólio", "Participação típica", "Característica"],
            linhas: [
              ["Canal-âncora", "50% a 70% das oportunidades", "Previsível, custo conhecido."],
              ["Canal em crescimento", "20% a 30%", "Resultado bom, ainda subindo."],
              ["Experimentos", "5% a 10%", "Orçamento pequeno, prazo curto, aprendizado alto."],
            ],
          },
        },
      ],
    },
    {
      h: "2. Meça cada canal com os mesmos números",
      blocos: [
        {
          tabela: {
            cab: ["Métrica", "Como calcular"],
            linhas: [
              ["Custo por oportunidade", "Custo total do canal ÷ oportunidades geradas"],
              ["CAC do canal", "Custo total do canal ÷ clientes ganhos vindos dele"],
              ["Taxa de ganho do canal", "Clientes ganhos ÷ oportunidades do canal"],
              ["Payback do canal", "CAC do canal ÷ (ARPA × margem do cliente)"],
              ["Qualidade", "Retenção e ticket dos clientes de cada canal"],
            ],
          },
        },
        { destaque: { titulo: "Cuidado: o canal barato que traz cliente ruim", texto: "Um canal com CAC baixo pode trazer cliente de ticket menor e churn alto. Sempre cruze o canal com **retenção e margem**, e não só com a venda." } },
      ],
    },
    {
      h: "3. Lead, MQL, SQL e oportunidade: as definições que evitam brigas",
      blocos: [
        { p: "Marketing diz que entregou muito lead; vendas diz que o lead não presta. Quase sempre o problema é **definição**. Escreva e assine entre as áreas:" },
        {
          tabela: {
            cab: ["Estágio", "Definição", "Quem dá o aceite"],
            linhas: [
              ["Lead", "Contato com dado válido que demonstrou algum interesse", "Geração de demanda"],
              ["MQL (qualificado por marketing)", "Lead que cumpre perfil do ICP **e** engajamento mínimo", "Geração de demanda, com pontuação"],
              ["SQL (qualificado por vendas)", "Lead com dor, decisor ou acesso a ele e interesse em conversar", "SDR, após o primeiro contato"],
              ["Oportunidade", "Reunião realizada, dor confirmada, critérios de decisão conhecidos", "Closer"],
            ],
          },
        },
        { p: "Cada estágio precisa ter **critério de entrada e de saída** escritos. Quem aceita o lead aceita responder dentro do SLA." },
        { h3: "Lead scoring" },
        { p: "Pontue por **perfil** (o quanto é parecido com o ICP) e por **comportamento** (quanto demonstrou interesse). Um lead de perfil perfeito e sem interesse e um lead de muito interesse e perfil errado não são iguais, e a pontuação mostra isso." },
        { formula: "Pontos de perfil:   segmento (30) + porte (25) + cargo do contato (25) + região (20) = 100\nPontos de interesse: pediu contato (40) + visitou preço (20) + abriu 3 e-mails (10) + evento (30)\nMQL = perfil ≥ 60 e interesse ≥ 30" },
      ],
    },
    {
      h: "4. SLA entre geração de demanda e vendas",
      blocos: [
        { p: "O **acordo de nível de serviço** protege as duas pontas:" },
        { ul: [
          "**Marketing se compromete** com volume, qualidade mínima (taxa de aceite) e informações completas do lead.",
          "**Vendas se compromete** com tempo de primeira resposta (por exemplo, até 5 minutos para lead de pedido de contato), número mínimo de tentativas e devolutiva sobre cada lead rejeitado.",
          "Os dois **revisam semanalmente** a taxa de aceite, os motivos de rejeição e os leads que ninguém tocou.",
        ] },
        { destaque: { titulo: "A regra do primeiro contato", texto: "A chance de qualificar um lead cai muito nas primeiras horas depois do pedido de contato. Medir e cobrar o tempo de primeira resposta é, em geral, a melhoria de conversão mais barata do funil." } },
      ],
    },
    {
      h: "5. Outbound: cadência e lista",
      blocos: [
        { p: "Outbound funciona quando há três coisas: **lista boa** (contas do ICP com contato do decisor), **cadência** (sequência de toques em canais variados) e **mensagem relevante** (que mostre que você entende o contexto da conta)." },
        {
          tabela: {
            cab: ["Elemento", "Prática"],
            linhas: [
              ["Lista", "Contas pontuadas pelo ICP; contatos verificados; renovação mensal."],
              ["Cadência", "8 a 12 toques em 3 a 4 semanas: ligação, mensagem, e-mail, rede social, alternando."],
              ["Mensagem", "Abertura personalizada, uma dor provável, uma pergunta simples, nunca a apresentação da empresa."],
              ["Métrica", "Contatos por dia, conexão, reunião agendada e comparecimento por SDR."],
            ],
          },
        },
        { p: "Separe **atividade** (ligações, mensagens) de **resultado** (reuniões realizadas). Cobre pelo resultado, acompanhe pela atividade." },
      ],
    },
    {
      h: "6. Indicação e parcerias: o canal subestimado",
      blocos: [
        { p: "O custo de uma venda indicada costuma ser o mais baixo e a retenção a mais alta, mas só acontece de forma **constante** se houver programa:" },
        { ol: [
          "**Peça no momento certo**: depois de um resultado visível do cliente, não na assinatura.",
          "**Facilite**: um link, um texto pronto, uma apresentação feita por você.",
          "**Reconheça**: agradecimento, benefício ou comissão de indicação com regra clara.",
          "**Meça**: indicações pedidas, recebidas e convertidas.",
        ] },
        { p: "Em **parcerias**, escolha quem já fala com o seu ICP e define o benefício dos dois lados: quem indica ganha pela indicação, quem revende ganha margem; documente quem atende, quem cobra e quem responde pelo resultado." },
        { pratica: { itens: [
          "**Acrópole**: separe os canais inbound, outbound e eventos, e compare o CAC e a retenção de cada um antes de decidir onde investir mais.",
          "**Galácticos**: a lista de contas e a cadência são o produto. Meça reuniões realizadas por SDR e por canal.",
          "**Finance**: a origem de operações por parceiros precisa de regra de comissão de indicação clara e de controle por parceiro.",
          "**Energy**: a indicação de clientes e o inside sales alimentam as contas; um SLA de primeira resposta e de retorno de conta faz diferença direta.",
          "**MedSales**: liste seus canais com custo e resultado. Qual é o canal-âncora e qual é o experimento?",
        ] } },
      ],
    },
    {
      h: "7. Como testar um canal novo sem queimar caixa",
      blocos: [
        { ol: [
          "Escreva a **hipótese**: \"se fizermos X para o ICP Y, esperamos Z oportunidades a custo de W\".",
          "Defina **orçamento máximo e prazo** (por exemplo, R$ 5.000 em 30 dias).",
          "Defina o **critério de sucesso e de parada** antes de começar.",
          "Rode, meça e decida: **escalar, ajustar ou matar**. Todo experimento termina com uma dessas três decisões.",
        ] },
      ],
    },
  ],
  exercicio: {
    titulo: "Portfólio de canais",
    passos: [
      "Liste todos os canais atuais com custo, oportunidades, ganhos, CAC e retenção.",
      "Defina quem é âncora, quem está em crescimento e quem é experimento.",
      "Escreva as definições de lead, MQL, SQL e oportunidade com critérios de entrada e saída.",
      "Proponha um SLA de duas colunas (o que cada lado se compromete a fazer).",
      "Desenhe um experimento de canal novo com orçamento, prazo e critério de parada.",
    ],
  },
  checklist: [
    "Conheço o CAC e a retenção de cada canal.",
    "Tenho definições escritas de MQL, SQL e oportunidade.",
    "Existe SLA de primeira resposta e alguém que o cobra.",
    "Tenho um programa de indicação com regra e métrica.",
    "Todo experimento de canal tem prazo e critério de parada.",
  ],
  leituras: [
    "*Predictable Revenue*, Aaron Ross: separação de papéis entre prospecção e fechamento.",
    "*Fanatical Prospecting*, Jeb Blount: disciplina de prospecção.",
    "*Account-Based Marketing*, Sangram Vajre: foco em contas e não em leads.",
  ],
};
