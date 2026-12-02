module.exports = {
  ordemRotulo: "Aula 03",
  nivel: "Nível 1 · Fundamentos",
  titulo: "Mercado, ICP e posicionamento",
  subtitulo: "Para quem vendemos, por que compram de nós e contra o que competimos",
  duracao: "50 min de leitura",
  resumo:
    "O primeiro bloco da máquina: tamanho de mercado (TAM, SAM, SOM), perfil de cliente ideal (ICP), segmentação, jobs to be done e posicionamento. Mostra como escolher o cliente certo muda CAC, ciclo, ticket e retenção, e como escrever um ICP que o time realmente usa.",
  objetivos: [
    "estimar TAM, SAM e SOM de um mercado com números defensáveis",
    "escrever um ICP com critérios mensuráveis, e não adjetivos",
    "diferenciar ICP, persona e comprador (decisor, influenciador, usuário)",
    "montar o posicionamento em 5 componentes e testá-lo",
  ],
  secoes: [
    {
      h: "1. Por que o cliente é a primeira decisão",
      blocos: [
        { p: "Todo o resto da arquitetura depende de **para quem** você vende. O cliente certo compra mais rápido, paga melhor, fica mais tempo e indica. O cliente errado consome o time inteiro: ciclo longo, desconto, suporte excessivo, churn." },
        { destaque: { titulo: "A regra dos 20 e 80", texto: "Em quase todo negócio, uma minoria de clientes gera a maior parte da margem e da retenção. Descubra quem são e **venda mais para quem se parece com eles**, em vez de tentar atender qualquer um que pareça interessado." } },
      ],
    },
    {
      h: "2. Tamanho de mercado: TAM, SAM e SOM",
      blocos: [
        {
          tabela: {
            cab: ["Sigla", "Significa", "Pergunta"],
            linhas: [
              ["TAM", "Mercado total endereçável", "Se todo mundo que poderia comprar comprasse, quanto seria?"],
              ["SAM", "Mercado que conseguimos atender", "Dentro do TAM, o que cabe na nossa oferta, geografia e canal?"],
              ["SOM", "Mercado que conseguimos conquistar", "Dentro do SAM, o que é realista em 12 a 24 meses?"],
            ],
          },
        },
        { p: "Duas formas de estimar. **De cima para baixo**: dados de mercado (número de empresas do perfil × valor médio). **De baixo para cima**: número de clientes que nosso time consegue atender × ticket. Sempre faça as duas e compare; a segunda costuma ser mais honesta." },
        { formula: "Exemplo de baixo para cima:\n12.000 empresas no perfil na região × 15% que já usam a solução-alvo = 1.800 elegíveis\n1.800 × ticket de R$ 18.000/ano = SAM de R$ 32,4 milhões por ano\nCapacidade de 6 vendedores × 3 contratos/mês × 12 meses = 216 contratos\n216 × R$ 18.000 = SOM de R$ 3,9 milhões por ano" },
        { p: "O SOM diz se a meta é **possível**. Se a meta do ano é maior que o SOM, ou você amplia o mercado ou revisa a meta." },
      ],
    },
    {
      h: "3. ICP: o cliente ideal, com critérios que se medem",
      blocos: [
        { p: "O ICP (*ideal customer profile*) descreve **a empresa** (ou a pessoa, em venda para consumidor) que mais se beneficia da oferta e mais retorna para você. Um bom ICP é uma **lista de filtros** que qualquer pessoa do time aplica da mesma forma." },
        {
          tabela: {
            cab: ["Ruim (adjetivo)", "Bom (critério mensurável)"],
            linhas: [
              ["Empresa que quer crescer", "Faturamento de R$ 1 a 5 milhões/ano, com 5 a 30 pessoas e time comercial de 2 ou mais pessoas"],
              ["Gestor aberto a tecnologia", "Decisor com acesso direto ao orçamento e CRM já em uso (ou plano de adotar nos próximos 90 dias)"],
              ["Segmento promissor", "Serviços B2B recorrentes nas regiões Norte e Nordeste, ticket de contrato acima de R$ 2.000/mês"],
            ],
          },
        },
        { h3: "Como descobrir o ICP com dados" },
        { ol: [
          "Liste os **melhores clientes**: maior margem, maior tempo de permanência, mais indicações.",
          "Liste os **piores**: maior churn, mais desconto, mais suporte.",
          "Compare as duas listas em porte, segmento, região, canal de origem, cargo do decisor e momento de compra.",
          "Escreva os 5 a 8 atributos que **mais separam** os dois grupos.",
          "Dê **pontos** a cada atributo e crie um corte: acima de X é ICP, entre Y e X é secundário, abaixo de Y não se prospecta.",
        ] },
      ],
    },
    {
      h: "4. Comprador, decisor, influenciador e usuário",
      blocos: [
        { p: "Venda B2B raramente é uma pessoa só. Mapeie os papéis no processo de compra:" },
        { ul: [
          "**Decisor econômico**: assina e libera o dinheiro.",
          "**Campeão**: quer a solução e defende dentro de casa. Sem ele, o contrato morre.",
          "**Influenciador técnico**: valida se funciona.",
          "**Bloqueador**: quem perde poder ou conforto com a mudança.",
          "**Usuário**: quem vai usar no dia a dia; determina a retenção.",
        ] },
        { p: "A **persona** descreve cada um desses papéis (objetivos, dores, objeções, linguagem). O ICP descreve a empresa; a persona descreve as pessoas dentro dela." },
      ],
    },
    {
      h: "5. Jobs to be done: o que o cliente contrata de verdade",
      blocos: [
        { p: "Clientes não compram produtos, **contratam soluções para um trabalho** que precisam fazer. A pergunta é: *qual progresso essa pessoa quer fazer na vida ou no negócio, e o que a impede hoje?*" },
        { ul: [
          "\"Quero um CRM\" costuma esconder \"quero parar de perder lead por falta de acompanhamento\".",
          "\"Quero crédito\" costuma esconder \"preciso do dinheiro antes de o ativo me pagar\".",
          "\"Quero energia mais barata\" costuma esconder \"quero reduzir um custo fixo sem trocar de infraestrutura\".",
        ] },
        { p: "Entender o *job* muda a mensagem, o preço e quem a gente prospecta. Também revela **concorrentes que você não listou**: a planilha, o funcionário que faz de cabeça, o \"deixar como está\"." },
      ],
    },
    {
      h: "6. Posicionamento em 5 componentes",
      blocos: [
        { p: "Posicionamento é o contexto que faz o cliente entender o seu valor. Siga a estrutura popularizada por April Dunford em *Obviously Awesome*:" },
        { ol: [
          "**Alternativas competitivas**: o que o cliente usaria se você não existisse? (inclui \"não fazer nada\")",
          "**Atributos únicos**: o que você tem que as alternativas não têm?",
          "**Valor**: que resultado esses atributos geram para o cliente?",
          "**Cliente que mais se importa**: quem valoriza mais esse valor? (liga com o ICP)",
          "**Categoria de mercado**: em que prateleira você quer ser comparado?",
        ] },
        { destaque: { titulo: "Teste do posicionamento", texto: "Explique para um estranho, em 15 segundos, para quem é, qual problema resolve e por que é diferente do que ele já conhece. Se ele repetir de volta com as próprias palavras, o posicionamento funciona." } },
        { pratica: { itens: [
          "**Acrópole**: a alternativa competitiva não é outro consultor, é \"continuar vendendo no improviso\". O valor é previsibilidade; o ICP é o time comercial que já vende mas não mede.",
          "**Galácticos**: o ICP é quem tem processo de vendas e precisa de gente de venda treinada; o posicionamento é de **time pronto**, não de plataforma.",
          "**Finance**: o cliente compra liquidez. A alternativa é esperar o pagamento; o valor é o tempo.",
          "**Energy**: o cliente compra redução de custo sem obra. Compare com o que já paga e mostre a economia em reais.",
          "**MedSales**: quem é o seu melhor cliente hoje? Escreva o ICP com 5 filtros mensuráveis.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "ICP pontuado do seu negócio",
    passos: [
      "Liste seus 10 melhores e seus 10 piores clientes.",
      "Compare em porte, segmento, região, origem e decisor.",
      "Escolha 6 atributos e dê pesos que somem 100 pontos.",
      "Aplique a pontuação a 20 leads atuais e veja quantos passariam no corte.",
      "Escreva o posicionamento nos 5 componentes e teste em 15 segundos com alguém de fora.",
    ],
  },
  checklist: [
    "Sei estimar TAM, SAM e SOM de baixo para cima.",
    "Meu ICP tem critérios que qualquer pessoa aplica igual.",
    "Conheço os papéis de decisor, campeão e bloqueador nas minhas vendas.",
    "Consigo dizer o job to be done do meu cliente em uma frase.",
  ],
  leituras: [
    "*Obviously Awesome*, April Dunford: posicionamento passo a passo.",
    "*Competing Against Luck*, Clayton Christensen: jobs to be done.",
    "*Crossing the Chasm*, Geoffrey Moore: foco em um segmento inicial.",
  ],
};
