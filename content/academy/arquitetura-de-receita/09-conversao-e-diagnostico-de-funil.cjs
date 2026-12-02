module.exports = {
  ordemRotulo: "Aula 09",
  nivel: "Nível 3 · Aquisição e conversão",
  titulo: "Conversão e diagnóstico de funil",
  subtitulo: "Achar o gargalo, testar melhorias e aprender com ganhos e perdas",
  duracao: "55 min de leitura",
  resumo:
    "Método para melhorar conversão: medir taxa por etapa, achar o gargalo pela Teoria das Restrições, separar problema de processo de problema de pessoa, rodar experimentos, fazer análise de ganhos e perdas e tratar objeções com método. Inclui uma árvore de diagnóstico e um modelo de experimento.",
  objetivos: [
    "medir o funil por etapa, por canal, por vendedor e por período",
    "achar o gargalo e distinguir sintoma de causa",
    "rodar um experimento de conversão com hipótese, amostra e critério",
    "conduzir análise de ganhos e perdas que vira ação",
    "montar a biblioteca de objeções do time",
  ],
  secoes: [
    {
      h: "1. Medir antes de mexer",
      blocos: [
        { p: "Para melhorar conversão é preciso enxergá-la. Cada etapa do funil precisa de três números: **entrada, saída e tempo**. Com eles você calcula a taxa de conversão e o tempo médio de cada etapa." },
        {
          tabela: {
            cab: ["Visão", "Pergunta", "Exemplo de achado"],
            linhas: [
              ["Por etapa", "Onde mais se perde?", "Só 35% das reuniões viram proposta."],
              ["Por canal", "Que origem converte melhor?", "Indicação converte 3x o tráfego pago."],
              ["Por vendedor", "Quem está fora do padrão?", "Um closer perde 60% depois da proposta."],
              ["Por segmento", "Quem compra mais fácil?", "Serviços B2B fecham em metade do tempo."],
              ["Por período", "Estamos melhorando?", "A conversão caiu no último mês."],
            ],
          },
        },
        { destaque: { titulo: "Cuidado com amostras pequenas", texto: "Com 10 oportunidades por vendedor, uma diferença de 2 vendas muda a taxa em 20 pontos. Compare grupos e períodos maiores antes de concluir que alguém é bom ou ruim." } },
      ],
    },
    {
      h: "2. Teoria das Restrições: ache o gargalo",
      blocos: [
        { p: "Eliyahu Goldratt, em *A Meta*, mostra que em qualquer sistema **uma restrição limita o resultado total**. Melhorar o que não é a restrição não aumenta o resultado." },
        { ol: [
          "**Identifique** a restrição (a etapa onde a oportunidade mais se acumula ou se perde).",
          "**Explore** a restrição: tire dela tudo o que não é essencial.",
          "**Subordine** o resto do sistema ao ritmo da restrição.",
          "**Eleve** a restrição: invista nela (gente, processo, ferramenta).",
          "**Repita**: depois de eliminada, a restrição se move para outra etapa.",
        ] },
        { p: "Se o gargalo é a **capacidade de reunião** do closer, mais leads só aumentam a fila. Se é a **proposta**, mais reuniões só aumentam a pilha de propostas paradas." },
      ],
    },
    {
      h: "3. Árvore de diagnóstico",
      blocos: [
        { p: "Quando uma etapa tem conversão baixa, percorra as causas em ordem:" },
        {
          tabela: {
            cab: ["Camada", "Pergunta", "Sinal"],
            linhas: [
              ["1. Entrada", "As oportunidades que chegam à etapa são do ICP?", "Se não, o problema está antes (qualificação, canal)."],
              ["2. Processo", "O critério de saída está sendo cumprido?", "Se não, treine o critério."],
              ["3. Habilidade", "Quem converte bem faz algo diferente?", "Grave e compare chamadas de quem converte e de quem não."],
              ["4. Oferta", "O preço, o pacote ou o prazo travam?", "Os motivos de perda concentram-se em preço ou escopo."],
              ["5. Tempo", "A demora para agir mata a oportunidade?", "O ciclo mais longo perde mais."],
            ],
          },
        },
        { p: "Resista à explicação preguiçosa de que \"o lead está ruim\" ou \"o vendedor é fraco\". Passe pelas cinco camadas antes de concluir." },
      ],
    },
    {
      h: "4. Experimentos de conversão",
      blocos: [
        { p: "Melhoria de conversão é método científico simples. Um bom experimento tem:" },
        { ul: [
          "**Hipótese**: \"se mudarmos X, a conversão da etapa Y sobe de A para B, porque Z\".",
          "**Uma mudança por vez**, para saber o que causou o efeito.",
          "**Grupo de controle**: parte do time ou das oportunidades continua como antes.",
          "**Amostra e prazo** definidos antes de começar (por exemplo, 40 oportunidades em 3 semanas).",
          "**Decisão**: adotar, ajustar ou descartar, registrada.",
        ] },
        { formula: "Modelo de registro:\nHipótese:\nEtapa e métrica:\nBase atual:\nMudança testada:\nGrupo teste / controle:\nAmostra e prazo:\nResultado:\nDecisão:" },
        { p: "Bons candidatos: o roteiro de abertura, o horário de ligação, a forma de apresentar preço, o conteúdo enviado depois da reunião, o tempo até a primeira resposta." },
      ],
    },
    {
      h: "5. Análise de ganhos e perdas",
      blocos: [
        { p: "Toda oportunidade encerrada é uma pesquisa de mercado gratuita, se o motivo for registrado direito. Faça a revisão **mensal**:" },
        { ol: [
          "Agrupe as perdas por **motivo padronizado** (preço, sem decisão, concorrente, momento, fora do perfil, sem resposta).",
          "Cruze o motivo com **etapa**, **canal**, **segmento** e **vendedor**.",
          "Entreviste **5 clientes ganhos** e **5 perdidos** (ligação de 15 minutos): por que compraram ou não?",
          "Transforme cada padrão em **ação** com dono e prazo (ajustar ICP, mudar oferta, treinar objeção).",
        ] },
        { destaque: { titulo: "Perda sem motivo é dado jogado fora", texto: "Quando a maior parte das perdas está sem motivo preenchido, ou como \"outros\", o negócio perde a chance de aprender. Torne o motivo obrigatório e padronizado." } },
      ],
    },
    {
      h: "6. Objeções: método, não improviso",
      blocos: [
        { p: "Toda objeção cai em poucas famílias. Monte uma **biblioteca** com a resposta que funcionou:" },
        {
          tabela: {
            cab: ["Família", "Exemplo", "O que está por trás"],
            linhas: [
              ["Preço", "\"Está caro\"", "Falta de valor percebido ou de orçamento."],
              ["Tempo", "\"Agora não é o momento\"", "Falta de urgência ou de prioridade."],
              ["Confiança", "\"Preciso pensar\", \"Nunca ouvi falar\"", "Falta de prova ou de relacionamento."],
              ["Concorrência", "\"Já uso outra coisa\"", "Falta de diferenciação ou custo de troca."],
              ["Autoridade", "\"Preciso falar com sócio\"", "Falta de decisor na conversa."],
            ],
          },
        },
        { p: "Sequência de resposta: **acolher**, **perguntar para entender a causa real**, **responder com prova** e **propor o próximo passo**. Em muitas objeções, a pergunta de volta (\"o que faria isso valer para você?\") revela se é objeção real ou cortina de fumaça." },
        { pratica: { itens: [
          "**Acrópole**: use os motivos de perda e as reuniões que não viram proposta para refinar o ICP e a descoberta.",
          "**Galácticos**: separe perda por falta de comparecimento de perda por falta de interesse; cada uma pede ação diferente.",
          "**Finance**: cruze as perdas por faixa de ticket e por risco de operação para ajustar a política.",
          "**Energy**: estude os motivos de perda de conta (consumo baixo, perfil, sem retorno) e ajuste a lista e a abordagem.",
          "**MedSales**: escolha uma etapa com a menor taxa e rode a árvore de diagnóstico completa.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Diagnóstico e primeiro experimento",
    passos: [
      "Monte o funil dos últimos 90 dias com taxa e tempo por etapa.",
      "Identifique a restrição e confirme com a árvore de diagnóstico.",
      "Escreva um experimento no modelo da seção 4 para a etapa restrita.",
      "Faça a análise de perdas dos últimos 60 dias e liste três ações.",
      "Monte a biblioteca com as cinco objeções mais frequentes e a melhor resposta de cada uma.",
    ],
  },
  checklist: [
    "Meço entrada, saída e tempo de cada etapa.",
    "Sei qual é a restrição do funil hoje.",
    "Rodo experimentos com hipótese, controle e decisão.",
    "Faço análise de ganhos e perdas todo mês.",
    "Tenho biblioteca de objeções com respostas testadas.",
  ],
  leituras: [
    "*A Meta* (*The Goal*), Eliyahu Goldratt: Teoria das Restrições em formato de romance.",
    "*Never Split the Difference*, Chris Voss: perguntas calibradas para objeções.",
    "*Hacking Growth*, Sean Ellis e Morgan Brown: ciclo de experimentos de crescimento.",
  ],
};
