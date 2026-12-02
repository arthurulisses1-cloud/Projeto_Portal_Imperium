module.exports = {
  ordemRotulo: "Aula 15",
  nivel: "Nível 5 · Avançado",
  titulo: "Implantação em 90 dias",
  subtitulo: "Auditar, priorizar e implantar a arquitetura de receita em um negócio, sem parar a operação",
  duracao: "55 min de leitura",
  resumo:
    "Passo a passo para implantar arquitetura de receita em um negócio existente: auditoria com scorecard dos 6 blocos, priorização por impacto e esforço, plano de 30-60-90 dias, gestão da mudança com o time e o painel de acompanhamento. Aplicável às equipes da Vorp e a clientes.",
  objetivos: [
    "conduzir uma auditoria de receita com scorecard e evidências",
    "priorizar melhorias por impacto, confiança e esforço",
    "montar um plano de 30-60-90 dias com donos e métricas",
    "conduzir a mudança com o time sem perder a operação",
    "definir os critérios de sucesso da implantação",
  ],
  secoes: [
    {
      h: "1. Princípio: melhorar rodando",
      blocos: [
        { p: "Ninguém pode parar de vender por três meses para redesenhar a máquina. A implantação é feita **com a operação rodando**: um diagnóstico rápido, poucas mudanças de alto impacto de cada vez e medição contínua." },
        { destaque: { titulo: "Três regras", texto: "1) Diagnosticar antes de prescrever. 2) No máximo **três mudanças grandes ao mesmo tempo**. 3) Toda mudança tem uma métrica de sucesso e uma data de revisão." } },
      ],
    },
    {
      h: "2. Dias 1 a 15: auditoria",
      blocos: [
        { p: "Objetivo: ter um retrato honesto do negócio nos 6 blocos, com números e evidências." },
        { ol: [
          "**Colete os dados** dos últimos 6 a 12 meses: vendas, funil por etapa, canais, churn, comissões, custos.",
          "**Entreviste** 5 a 8 pessoas (vendedores, SDRs, gestão, sucesso) e 5 clientes (3 ganhos, 2 perdidos).",
          "**Observe** 10 chamadas ou reuniões reais.",
          "**Preencha o scorecard** (Material 4) com nota de 0 a 5 em cada item, anotando a evidência de cada nota.",
          "**Apresente o retrato** ao dono ou ao comitê: três forças, três gargalos e o que não se sabe.",
        ] },
        { destaque: { titulo: "Cuidado: opinião não é evidência", texto: "Toda nota do scorecard precisa de um **número, um documento ou uma observação**. \"O time é bom\" não vale; \"o time de 6 closers tem taxa de ganho entre 22% e 28%\" vale." } },
      ],
    },
    {
      h: "3. Priorização: impacto, confiança e esforço",
      blocos: [
        { p: "Liste de 10 a 20 melhorias possíveis e pontue cada uma de 1 a 10:" },
        { formula: "Prioridade (ICE) = Impacto × Confiança ÷ Esforço\n\nImpacto    = quanto move a receita ou a margem\nConfiança  = quanto temos de evidência de que funciona\nEsforço    = tempo, dinheiro e energia do time" },
        { tabela: { cab: ["Melhoria", "Impacto", "Confiança", "Esforço", "Prioridade"], linhas: [
          ["SLA de primeira resposta de 5 minutos", "7", "9", "2", "31,5"],
          ["Reescrever o ICP e a lista de prospecção", "9", "7", "4", "15,8"],
          ["Novo plano de comissão", "8", "6", "8", "6,0"],
          ["Trocar o CRM", "6", "5", "10", "3,0"],
        ] } },
        { p: "As melhorias de **alto impacto e baixo esforço** viram os primeiros 30 dias. As de alto impacto e alto esforço viram projetos de 60 a 90 dias. As demais ficam no backlog." },
      ],
    },
    {
      h: "4. O plano de 30-60-90",
      blocos: [
        { tabela: { cab: ["Janela", "Foco", "Exemplos de entrega"], linhas: [
          ["**Dias 16 a 30**", "Vitórias rápidas e fundação de dados", "Definições de métricas, SLA, critérios de saída do funil, painel único, motivo de perda obrigatório."],
          ["**Dias 31 a 60**", "Conversão e aquisição", "ICP novo, cadência de prospecção, roteiro de descoberta, biblioteca de objeções, experimentos."],
          ["**Dias 61 a 90**", "Estrutura e escala", "Plano de comissão, quotas e rampa, rituais de gestão, modelo financeiro, onboarding e saúde de conta."],
        ] } },
        { p: "Para cada entrega, registre: **dono, data, métrica de sucesso, risco**. Reveja semanalmente em uma reunião de 30 minutos." },
      ],
    },
    {
      h: "5. Gestão da mudança",
      blocos: [
        { p: "A maior causa de fracasso em implantação é **resistência do time**, não erro técnico. Pessoas resistem ao que não entendem, ao que parece controle e ao que ameaça o ganho." },
        { ul: [
          "**Explique o porquê** com os números do diagnóstico, antes de apresentar a mudança.",
          "**Envolva** os melhores vendedores no desenho: eles viram defensores e melhoram a regra.",
          "**Comece com um piloto** (um time, um canal, um mês) e mostre resultado.",
          "**Treine** o que muda e dê material de apoio simples (uma página).",
          "**Proteja o ganho**: quando a mudança afeta comissão, simule e mostre o efeito antes de aplicar.",
          "**Comunique** o que foi feito e o que aprendemos, todo mês.",
        ] },
      ],
    },
    {
      h: "6. Medir o sucesso",
      blocos: [
        { tabela: { cab: ["Indicador", "Antes", "Meta em 90 dias"], linhas: [
          ["Conversão reunião → proposta", "(medir na auditoria)", "+5 a 10 pontos"],
          ["Tempo de primeira resposta", "(medir)", "< 5 minutos em lead quente"],
          ["Ciclo de vendas médio", "(medir)", "−15%"],
          ["Acurácia do forecast", "(medir)", "±15%"],
          ["Oportunidades com motivo de perda", "(medir)", "100%"],
          ["Churn dos clientes dos últimos 90 dias", "(medir)", "−1 ponto"],
        ] } },
        { p: "Ao fim dos 90 dias, refaça o scorecard. A diferença entre o antes e o depois é a prova da implantação." },
        { pratica: { itens: [
          "**Acrópole**: quick wins costumam estar em critérios de saída do funil, motivo de perda padronizado e SLA de lead de tráfego.",
          "**Galácticos**: o foco inicial é o handoff entre BDR e executivo e a validação da recorrência.",
          "**Finance**: documentos mínimos por etapa e funil por faixa de ticket.",
          "**Energy**: critérios para conta subida e acompanhamento da validação.",
          "**MedSales**: use este plano como roteiro do seu primeiro projeto de arquitetura de receita. A Aula 16 transforma isso no projeto final.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Auditoria e plano de 30-60-90",
    passos: [
      "Preencha o scorecard do Material 4 para um negócio com evidências.",
      "Liste 15 melhorias e pontue por ICE.",
      "Monte o plano com as três janelas, donos e métricas.",
      "Escreva o roteiro de comunicação ao time: porquê, o que muda, o que não muda e o que o time ganha.",
      "Defina a data de refazer o scorecard.",
    ],
  },
  checklist: [
    "Sei conduzir uma auditoria com evidências.",
    "Priorizo por impacto, confiança e esforço.",
    "Monto plano de 30-60-90 com donos e métricas.",
    "Conduzo a mudança com piloto e treino.",
    "Defino a meta de sucesso antes de começar.",
  ],
  leituras: [
    "*Switch*, Chip e Dan Heath: como conduzir mudança de comportamento.",
    "*Scaling Up*, Verne Harnish: rotinas de gestão para empresas em crescimento.",
    "*Sprint*, Jake Knapp: validar ideias rapidamente.",
  ],
};
