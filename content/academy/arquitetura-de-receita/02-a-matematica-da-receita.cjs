module.exports = {
  ordemRotulo: "Aula 02",
  nivel: "Nível 1 · Fundamentos",
  titulo: "A matemática da receita",
  subtitulo: "MRR, CAC, LTV, payback, churn e a lógica de trabalhar a meta de trás para frente",
  duracao: "50 min de leitura",
  resumo:
    "As métricas que todo arquiteto de receita domina: MRR e ARR, ticket, CAC, LTV, payback, margem, churn, NRR e velocidade de vendas. Ensina o método da receita reversa: partir da meta e descobrir quantas oportunidades, reuniões e leads são necessários, com exemplo numérico completo.",
  objetivos: [
    "calcular MRR, ARR, CAC, LTV, payback e churn sem consultar nada",
    "ler a saúde de um negócio por LTV:CAC, payback e NRR",
    "fazer a receita reversa: da meta até o número de leads por dia",
    "usar a fórmula de velocidade de vendas para saber qual alavanca rende mais",
  ],
  secoes: [
    {
      h: "1. Receita recorrente e receita pontual",
      blocos: [
        { p: "O primeiro cuidado é separar o que **repete** do que **acontece uma vez**. Um negócio com 70% de receita recorrente é muito mais previsível que outro com o mesmo faturamento todo em projetos." },
        { ul: [
          "**MRR** (*monthly recurring revenue*): receita recorrente mensal. Soma das mensalidades ativas.",
          "**ARR**: MRR × 12. Útil para planos anuais e para comparar negócios.",
          "**Receita pontual**: setup, implantação, projeto, taxa de originação. Conta como receita, mas não entra no MRR.",
          "**Recebido (caixa)** é diferente de **receita reconhecida**: um contrato anual pago à vista gera caixa hoje e receita ao longo do ano.",
        ] },
        { destaque: { titulo: "Cuidado clássico", texto: "Somar setup com mensalidade e chamar de MRR esconde a verdade. Sempre apresente os dois números separados: **MRR (o que repete)** e **receita pontual (o que não repete)**." } },
      ],
    },
    {
      h: "2. As métricas essenciais",
      blocos: [
        {
          tabela: {
            cab: ["Métrica", "Fórmula", "O que diz"],
            linhas: [
              ["Ticket médio (ACV)", "Receita de novos contratos ÷ nº de contratos", "O tamanho típico de um negócio fechado."],
              ["ARPA", "MRR ÷ clientes ativos", "Receita mensal média por cliente."],
              ["Taxa de conversão da etapa", "Quem passou ÷ quem entrou", "Onde o funil vaza."],
              ["CAC", "(Custo de marketing + custo de vendas) ÷ clientes novos", "Quanto custa conquistar um cliente."],
              ["Churn de clientes", "Clientes perdidos no período ÷ clientes no início", "Quantos saem."],
              ["Churn de receita (MRR)", "MRR perdido ÷ MRR no início", "Quanto dinheiro sai."],
              ["LTV", "ARPA × margem bruta ÷ churn mensal", "Quanto um cliente deixa de margem na vida inteira."],
              ["Payback do CAC", "CAC ÷ (ARPA × margem bruta)", "Em quantos meses o cliente devolve o que custou."],
              ["NRR", "(MRR inicial + expansão − contração − churn) ÷ MRR inicial", "Se a base atual cresce ou encolhe sozinha."],
              ["Margem de contribuição", "Receita − custos variáveis ÷ receita", "Quanto sobra para pagar a estrutura."],
            ],
          },
        },
        { h3: "Faixas de referência" },
        { ul: [
          "**LTV:CAC** de 3:1 ou mais costuma indicar um bom negócio; abaixo de 1,5:1 há risco de queimar caixa a cada cliente novo.",
          "**Payback** abaixo de 12 meses é confortável em recorrência; acima de 18 exige capital para sustentar o crescimento.",
          "**NRR** acima de 100% significa que a base cresce mesmo sem cliente novo; abaixo de 90% a venda nova só repõe o que saiu.",
        ] },
        { p: "Essas faixas vêm de negócios de software por assinatura e servem de bússola, não de lei. Cada negócio do grupo (consultoria, serviço financeiro, energia) tem uma curva própria. Calibre com seus dados." },
      ],
    },
    {
      h: "3. Exemplo numérico completo",
      blocos: [
        { p: "Imagine um negócio de recorrência com os números abaixo (ilustrativos):" },
        { formula: "ARPA = R$ 1.200/mês        margem bruta = 70%\nChurn mensal = 3%          CAC = R$ 7.000\n\nLTV    = 1.200 × 0,70 ÷ 0,03 = R$ 28.000\nLTV:CAC = 28.000 ÷ 7.000 = 4,0\nPayback = 7.000 ÷ (1.200 × 0,70) = 8,3 meses" },
        { p: "O negócio é saudável. Agora veja o que acontece se o churn subir de 3% para 6% ao mês: o LTV cai para R$ 14.000 e o LTV:CAC para 2,0. **Dobrar o churn derrubou pela metade o valor do cliente sem mudar uma venda.** Por isso retenção é parte da arquitetura de receita, e não assunto do pós-venda." },
      ],
    },
    {
      h: "4. Receita reversa: da meta ao funil",
      blocos: [
        { p: "O método mais útil do módulo. Em vez de perguntar \"quanto vamos vender\", pergunte **\"o que precisa acontecer para chegarmos lá\"**, etapa por etapa, de trás para frente." },
        { formula: "Meta de receita nova do mês            R$ 100.000\n÷ ticket médio                         R$ 5.000   → 20 contratos\n÷ taxa de fechamento (proposta→venda)  25%        → 80 propostas\n÷ taxa (reunião realizada→proposta)    50%        → 160 reuniões realizadas\n÷ taxa de comparecimento               70%        → 229 reuniões agendadas\n÷ taxa (lead qualificado→agendada)     30%        → 762 leads qualificados\n÷ 22 dias úteis                                   → 35 leads qualificados por dia" },
        { p: "Com esse desenho, a conversa deixa de ser \"precisamos vender mais\" e vira \"precisamos de 35 leads qualificados por dia e de 10 reuniões agendadas por dia\". É um número que o time consegue acompanhar de manhã e corrigir à tarde." },
        { destaque: { titulo: "Teste de realidade", texto: "Depois da receita reversa, pergunte se o time e os canais atuais **conseguem** gerar esse volume. Se a capacidade de prospecção é de 20 leads por dia, o problema da meta não é de esforço, é de **capacidade**, e a solução é estrutural (mais gente, outro canal, outra conversão)." } },
      ],
    },
    {
      h: "5. Velocidade de vendas: qual alavanca rende mais?",
      blocos: [
        { formula: "Velocidade = (Oportunidades × Taxa de vitória × Ticket médio) ÷ Duração do ciclo" },
        { p: "A velocidade mede quanto dinheiro novo o funil gera **por dia**. São quatro alavancas, e como entram multiplicando ou dividindo, uma melhoria de 20% em qualquer uma delas tem efeito parecido. O que muda é o **custo e a facilidade** de cada uma:" },
        {
          tabela: {
            cab: ["Alavanca", "Como mexer", "Dificuldade típica"],
            linhas: [
              ["Oportunidades", "Mais prospecção, novo canal, mais indicação", "Média: custa caixa e gente."],
              ["Taxa de vitória", "Qualificação melhor, discovery, tratamento de objeção, proposta", "Média: exige treino e processo."],
              ["Ticket médio", "Packaging, upsell, preço por valor, outro segmento", "Alta: mexe na oferta."],
              ["Ciclo de vendas", "Cadência, próximos passos fixos, prova social, simplificar contrato", "Baixa a média: costuma render rápido."],
            ],
          },
        },
        { pratica: { itens: [
          "**Acrópole**: o ciclo e a presença do decisor na reunião mandam no resultado. Meça dias entre reunião e proposta.",
          "**Galácticos**: separe MRR novo de MRR herdado antes de calcular qualquer velocidade.",
          "**Finance**: o ticket depende do valor da operação; trate a faixa de ticket como segmento, não como média.",
          "**Energy**: ciclo é o tempo entre conta subida e validação; cada dia a menos antecipa receita.",
          "**MedSales**: calcule a velocidade com seus números atuais, mesmo que estimados, e veja qual alavanca você sentiu mais difícil de mexer.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Receita reversa do seu negócio",
    passos: [
      "Pegue a meta de receita nova do próximo mês.",
      "Monte a tabela da seção 4 com as taxas reais (ou melhores estimativas) de cada etapa.",
      "Descubra o número de leads qualificados e de reuniões agendadas por dia útil.",
      "Compare com o que o time realmente faz hoje e escreva a diferença.",
      "Calcule LTV, CAC e payback do seu negócio e diga se o crescimento é saudável.",
    ],
  },
  checklist: [
    "Sei a diferença entre MRR, receita pontual e caixa.",
    "Calculo LTV, CAC, payback e NRR de cabeça com os dados na mão.",
    "Faço a receita reversa em uma folha de papel.",
    "Sei qual alavanca da velocidade é a mais barata de mexer no meu negócio.",
  ],
  leituras: [
    "*Predictable Revenue*, Aaron Ross e Marylou Tyler: o modelo de prospecção por papéis.",
    "*The Sales Acceleration Formula*, Mark Roberge: como tratar vendas com dados.",
    "David Skok, \"SaaS Metrics 2.0\": referência sobre CAC, LTV e payback (busque pelo título).",
  ],
};
