module.exports = {
  ordemRotulo: "Aula 01",
  nivel: "Nível 1 · Fundamentos",
  titulo: "O que é arquitetura de receita",
  subtitulo: "Por que receita é um sistema desenhado, e não o resultado de vender mais",
  duracao: "40 min de leitura",
  resumo:
    "Define arquitetura de receita como o desenho integrado de mercado, oferta, aquisição, conversão, retenção, pessoas, incentivos e dados. Apresenta o modelo dos 6 blocos, a diferença entre vender mais e projetar a máquina que vende, e o diagnóstico inicial de um negócio. Comece por aqui.",
  objetivos: [
    "explicar em uma frase o que é arquitetura de receita e como ela difere de vendas, marketing e RevOps",
    "descrever a máquina de receita nos 6 blocos e identificar em qual deles um negócio trava",
    "separar problema de volume, de conversão, de ticket e de retenção",
    "fazer o diagnóstico inicial de um negócio com a pergunta certa",
  ],
  secoes: [
    {
      h: "1. A ideia central",
      blocos: [
        { p: "Receita não é um evento, é um **resultado**. Ela sai de um conjunto de decisões que quase ninguém desenha de propósito: para quem vendemos, o que vendemos, por quanto, por qual canal, com qual processo, por quais pessoas, pagas de que jeito, medidas por quais números e mantidas por qual relacionamento depois da venda." },
        { p: "**Arquitetura de receita** é o desenho integrado dessas decisões, de modo que cada parte reforce as outras e o resultado seja **previsível, escalável e lucrativo**. Quem faz isso bem não depende de um vendedor excepcional nem de um mês de sorte: depende de um sistema." },
        { destaque: { titulo: "Definição de trabalho", texto: "Arquitetura de receita é o desenho do sistema que transforma mercado em receita recorrente e rentável: quem compramos como cliente, o que oferecemos, como chegamos até ele, como convertemos, como retemos e expandimos, com as pessoas, os incentivos e os dados que mantêm tudo funcionando." } },
        { p: "A palavra *arquitetura* importa. Um arquiteto não pergunta \"quantos tijolos assentamos hoje\", pergunta \"o que esta construção precisa suportar daqui a cinco anos\". Aqui a pergunta equivalente é: **que máquina de receita precisamos para chegar à meta, e onde ela vai quebrar primeiro quando crescer?**" },
      ],
    },
    {
      h: "2. O que arquitetura de receita não é",
      blocos: [
        {
          tabela: {
            cab: ["Disciplina", "Pergunta que responde", "Limite"],
            linhas: [
              ["Vendas", "Como fecho este cliente?", "Olha o contrato, não o sistema."],
              ["Marketing", "Como gero demanda e atenção?", "Para onde a demanda vai depois do clique?"],
              ["Customer Success", "Como o cliente tem resultado e fica?", "Sozinho, não resolve quem entrou errado."],
              ["RevOps", "Como operamos processo, dados e ferramentas?", "Executa o desenho, não decide a estratégia."],
              ["**Arquitetura de receita**", "**Que sistema gera a receita que queremos e como ele evolui?**", "Une as quatro acima sob uma única lógica."],
            ],
          },
        },
        { p: "Na prática, a arquitetura de receita é a camada que decide **onde cada disciplina entra, com que meta e com que dependência das outras**. Sem ela, marketing otimiza leads, vendas otimiza fechamento e CS otimiza satisfação, e ninguém otimiza a receita." },
      ],
    },
    {
      h: "3. Os 6 blocos da máquina de receita",
      blocos: [
        { p: "Para pensar com método, dividimos a máquina em seis blocos. Cada aula do módulo aprofunda um ou mais deles." },
        {
          tabela: {
            cab: ["Bloco", "Decide", "Sintoma de que está quebrado"],
            linhas: [
              ["1. Mercado e cliente", "ICP, segmentos, posicionamento, tamanho de mercado", "Muito lead, pouca venda; cliente que sai rápido; desconto para fechar."],
              ["2. Oferta e preço", "O que vendemos, em que pacote, por quanto e com qual contrato", "Ticket baixo, ciclo longo, comparação só por preço, caixa apertado apesar de vender."],
              ["3. Aquisição (GTM)", "Canais, motion, mensagens, parcerias", "CAC alto, dependência de um canal, pico e vale de pipeline."],
              ["4. Conversão", "Processo comercial, qualificação, proposta, fechamento", "Funil vaza em uma etapa, forecast que erra, vendedores com resultados muito diferentes."],
              ["5. Retenção e expansão", "Onboarding, sucesso, renovação, upsell", "Churn alto, receita nova só repõe a que saiu, NRR abaixo de 100%."],
              ["6. Pessoas, incentivos e dados", "Estrutura, comissão, rituais, métricas, ferramentas", "Time faz o que paga e não o que a empresa precisa; ninguém confia nos números."],
            ],
          },
        },
        { destaque: { titulo: "Regra do elo mais fraco", texto: "A máquina rende o que o bloco mais fraco permite. Dobrar o investimento em aquisição quando o problema é retenção só faz o balde vazar mais depressa. Antes de acelerar, ache o gargalo." } },
      ],
    },
    {
      h: "4. Quatro tipos de problema de receita",
      blocos: [
        { p: "Quase toda queixa de \"vendemos pouco\" é uma destas quatro, e cada uma pede uma solução diferente." },
        {
          tabela: {
            cab: ["Problema", "Como aparece", "Onde olhar"],
            linhas: [
              ["**Volume**: pouca oportunidade entrando", "Funil seco, agenda vazia", "Aquisição, canais, ICP, capacidade de prospecção"],
              ["**Conversão**: oportunidades que não fecham", "Muita proposta, poucos contratos", "Qualificação, discovery, proposta, objeções, preço"],
              ["**Ticket**: fecha, mas pequeno", "Receita por cliente baixa, desconto frequente", "Oferta, packaging, preço, segmento atendido"],
              ["**Retenção**: o cliente não permanece nem cresce", "Churn, renovação fraca", "Onboarding, fit do ICP, sucesso do cliente, produto"],
            ],
          },
        },
        { formula: "Receita = Oportunidades × Taxa de conversão × Ticket médio × Duração (retenção)\n         ———————————————————————————————————————————————\n                  tudo dentro de um período de tempo" },
        { p: "Essa multiplicação é a primeira ferramenta de diagnóstico: se um fator está 30% abaixo do que deveria, ele sozinho derruba a receita em 30%, e melhorar outro fator em 10% quase não compensa. Você vai usá-la em quase toda aula." },
      ],
    },
    {
      h: "5. Receita previsível versus receita heróica",
      blocos: [
        { ul: [
          "**Receita heróica**: depende de pessoas excepcionais, de relacionamento do dono e de esforço extra no fim do mês. Funciona até o herói sair ou cansar.",
          "**Receita projetada**: cada etapa tem entrada, saída, responsável, meta e métrica. Se a meta do mês é X, você sabe quantas oportunidades precisa abrir hoje para chegar lá.",
        ] },
        { p: "O objetivo do módulo é levar você da primeira à segunda. Não por burocracia, mas porque só o que é previsível pode ser melhorado de forma sistemática e delegado." },
      ],
    },
    {
      h: "6. Diagnóstico inicial: as 7 perguntas",
      blocos: [
        { ol: [
          "Quem exatamente é o cliente que mais gera receita lucrativa e permanece? (se a resposta é \"todo mundo\", o bloco 1 está quebrado)",
          "O que esse cliente compra e por que paga o que paga? (bloco 2)",
          "De onde vêm hoje as oportunidades e quanto custa cada canal? (bloco 3)",
          "Qual é a taxa de conversão de cada etapa e onde mais se perde? (bloco 4)",
          "Quantos clientes ficam, crescem ou saem a cada ciclo? (bloco 5)",
          "O que o time ganha por fazer o quê? Isso é o que a empresa precisa? (bloco 6)",
          "Se a meta subir 50%, o que quebra primeiro?",
        ] },
        { pratica: { itens: [
          "**Acrópole (Vorp)**: venda de método e implantação de CRM com mensalidade. A pergunta crítica é de fit do ICP: quem recebe a implantação e continua pagando? Olhe retenção por perfil de cliente.",
          "**Galácticos (Match Sales)**: setup mais recorrência. A receita do mês mistura venda nova e carteira; separe as duas para não confundir crescimento com herança.",
          "**Vorp Finance**: receita ligada a operações de crédito. O ticket e a margem pesam mais que o volume; confira onde o valor por operação cai.",
          "**Maximus Energy**: receita ligada a kWh fechados e à fatura. O gargalo costuma ser a validação, não a prospecção; meça a perda entre conta subida e conta validada.",
          "**MedSales**: aplique as 7 perguntas e anote onde você não consegue responder com um número. Essas lacunas são o seu primeiro plano de trabalho.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Mapa de gargalos do seu negócio",
    passos: [
      "Escolha um negócio (Acrópole, Galácticos, Finance, Energy ou MedSales).",
      "Responda às 7 perguntas em uma página, com números quando tiver e \"não sei\" quando não tiver.",
      "Classifique o problema principal em volume, conversão, ticket ou retenção e justifique com um número.",
      "Escreva a hipótese: \"se melhorarmos X em Y%, a receita sobe Z%\" usando a multiplicação da seção 4.",
      "Guarde este mapa: você o refaz no fim do módulo para medir o quanto seu olhar mudou.",
    ],
  },
  checklist: [
    "Sei definir arquitetura de receita sem usar a palavra vendas.",
    "Consigo nomear os 6 blocos e um sintoma de cada.",
    "Sei separar problema de volume, conversão, ticket e retenção.",
    "Tenho uma hipótese numérica para o gargalo do meu negócio.",
  ],
  leituras: [
    "Winning by Design (Jacco van der Kooij): material sobre *Revenue Architecture* e o funil em formato de gravata-borboleta (*bowtie*).",
    "*Good Strategy Bad Strategy*, Richard Rumelt: como separar estratégia de lista de desejos.",
    "*The Goal*, Eliyahu Goldratt: a lógica do gargalo, que usaremos na Aula 09.",
  ],
};
