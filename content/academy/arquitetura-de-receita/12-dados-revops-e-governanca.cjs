module.exports = {
  ordemRotulo: "Aula 12",
  nivel: "Nível 4 · Escala",
  titulo: "Dados, RevOps e governança",
  subtitulo: "Uma única verdade sobre os números, previsão confiável e ritual de gestão",
  duracao: "55 min de leitura",
  resumo:
    "Como estruturar a operação de receita: dicionário de métricas, qualidade de dados, stack, dashboards, forecast (commit, best case, pipeline), inspeção de pipeline e cadência de gestão (diária, semanal, mensal). Inclui a lista de 12 métricas que todo painel de receita precisa.",
  objetivos: [
    "montar um dicionário de métricas com uma definição única para cada número",
    "estruturar a qualidade dos dados do CRM",
    "construir um forecast com categorias e medir sua precisão",
    "definir os painéis e as reuniões da operação",
  ],
  secoes: [
    {
      h: "1. RevOps: operar a receita como um sistema",
      blocos: [
        { p: "**RevOps** (operações de receita) é a função que cuida do **processo, dos dados e das ferramentas** de marketing, vendas e sucesso, para que todos trabalhem sobre os mesmos números e os mesmos fluxos. Sem RevOps, cada área cria a própria planilha e a reunião vira disputa de versão." },
        { ul: [
          "**Processo**: etapas, critérios, SLAs, regras de roteamento de lead.",
          "**Dados**: definições, qualidade, integrações.",
          "**Ferramentas**: CRM, automação, discador, BI.",
          "**Análise**: painéis, forecast, diagnóstico.",
        ] },
      ],
    },
    {
      h: "2. Dicionário de métricas: uma verdade só",
      blocos: [
        { p: "O maior desperdício de reunião é discutir se o número está certo. Resolva escrevendo, para cada métrica, **definição, fórmula, fonte, dono e periodicidade**:" },
        { tabela: { cab: ["Métrica", "Definição", "Fonte", "Dono"], linhas: [
          ["Venda ganha", "Contrato assinado e primeira cobrança confirmada", "CRM + financeiro", "Closer"],
          ["Recebido do mês", "Dinheiro que entrou no mês, de qualquer origem", "Financeiro", "Finanças"],
          ["MRR novo", "Mensalidade dos contratos novos do mês", "CRM", "Receita"],
          ["Reunião realizada", "Reunião que aconteceu com o decisor ou quem leva a ele", "CRM", "Closer"],
          ["Churn", "Cliente que cancelou ou deixou de pagar por 2 ciclos", "Financeiro", "Sucesso"],
        ] } },
        { destaque: { titulo: "Regra da fonte única", texto: "Cada número tem **uma fonte oficial**. Se o CRM e o financeiro divergem, a decisão sobre qual vale vem antes do relatório, e não depois da briga." } },
      ],
    },
    {
      h: "3. Qualidade de dados",
      blocos: [
        { p: "Decisão boa exige dado confiável. Os problemas mais comuns e a regra para cada um:" },
        { tabela: { cab: ["Problema", "Efeito", "Controle"], linhas: [
          ["Campos obrigatórios vazios", "Análise por canal e motivo impossível", "Tornar o campo obrigatório na etapa certa."],
          ["Oportunidades abandonadas abertas", "Forecast inflado", "Limpeza semanal: sem atividade em X dias, fechar ou agir."],
          ["Duplicidade de contato", "Dois vendedores no mesmo lead", "Regra de duplicidade e dono único."],
          ["Etapa movida sem evidência", "Funil enganoso", "Critério de saída (Aula 08) e auditoria por amostragem."],
          ["Canal ou origem errados", "CAC por canal falso", "Lista fechada de origens e revisão mensal."],
        ] } },
      ],
    },
    {
      h: "4. Forecast: prever sem adivinhar",
      blocos: [
        { p: "Forecast é a previsão de receita do período. A prática mais robusta é classificar cada oportunidade por **categoria de confiança**:" },
        { tabela: { cab: ["Categoria", "Critério", "Probabilidade típica"], linhas: [
          ["**Commit**", "Decisor confirmou, proposta aceita, só falta assinar", "85% a 95%"],
          ["**Best case**", "Em negociação, sem bloqueio conhecido", "40% a 60%"],
          ["**Pipeline**", "Em avaliação inicial", "10% a 25%"],
          ["**Omitido**", "Sem atividade ou sem decisor", "Fora do forecast"],
        ] } },
        { formula: "Forecast do mês = Σ (valor da oportunidade × probabilidade da categoria)\nPrecisão do forecast = 1 − |previsto − realizado| ÷ realizado\nMeta de precisão: ±10% para o commit, ±20% para o total" },
        { p: "Compare o previsto com o realizado **todo mês** e descubra de que lado erra: quem sempre é otimista e quem esconde negócio. O forecast bom é aquele que vira confiável pela repetição." },
      ],
    },
    {
      h: "5. Painéis e as 12 métricas essenciais",
      blocos: [
        { ol: [
          "Receita recebida e meta, com **ritmo** esperado até hoje.",
          "MRR novo, MRR total e **NRR**.",
          "Oportunidades criadas e **cobertura de pipeline** (pipeline aberto ÷ meta restante, o ideal é 3x).",
          "**Taxa de conversão** por etapa.",
          "**Ciclo de vendas** médio e por etapa.",
          "**Ticket médio**.",
          "**CAC** e **payback** por canal.",
          "**LTV:CAC**.",
          "**Churn** de clientes e de receita.",
          "**Atividades** (reuniões agendadas e realizadas) por pessoa.",
          "**Acurácia de forecast**.",
          "**Motivos de perda** do mês.",
        ] },
        { p: "Tenha **três níveis de painel**: o executivo (as poucas métricas da empresa e de cada negócio), o de gestão (funil por etapa, por time e por canal) e o individual (o que cada pessoa controla)." },
        { destaque: { titulo: "Menos é mais", texto: "Um painel com 40 números esconde o que importa. Para cada reunião, escolha **uma métrica principal e três de apoio**, e saiba o que decidirá com cada uma." } },
      ],
    },
    {
      h: "6. Cadência de gestão",
      blocos: [
        { tabela: { cab: ["Ritual", "Frequência", "Pauta"], linhas: [
          ["Compromisso do dia", "Diário, 10 min", "O que cada um promete hoje; o que foi cumprido ontem."],
          ["Inspeção de pipeline", "Semanal, 45 min", "Oportunidades paradas, próximo passo, riscos, categoria de forecast."],
          ["Revisão de funil e canais", "Quinzenal", "Conversão por etapa, CAC por canal, experimentos em curso."],
          ["Revisão mensal de resultado", "Mensal, 90 min", "Meta x realizado, ganhos e perdas, retenção, decisões e ajustes."],
          ["Revisão trimestral de estratégia", "Trimestral", "ICP, oferta, preço, canais, estrutura e metas do próximo trimestre."],
        ] } },
        { pratica: { itens: [
          "**Todos os negócios**: o painel de metas do portal, o compromisso do dia e a gestão à vista são o cérebro desse ritual. Verifique se cada número tem definição e fonte única.",
          "**Acrópole e Galácticos**: o CRM é a fonte de oportunidades; o financeiro, a fonte do recebido. Documente a regra quando divergem.",
          "**Finance**: o funil de operações e o valor produzido precisam da mesma definição em CRM e financeiro.",
          "**Energy**: conta subida, validada e fechada são três estados diferentes; escreva a definição de cada um.",
          "**MedSales**: escreva o dicionário das suas 8 principais métricas e identifique quais hoje têm duas versões.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Dicionário e painel",
    passos: [
      "Escreva o dicionário de 10 métricas do seu negócio com definição, fonte e dono.",
      "Liste três campos do CRM com problema de qualidade e a regra para corrigi-los.",
      "Classifique o pipeline atual em commit, best case e pipeline e calcule o forecast.",
      "Monte o painel executivo com no máximo 8 números.",
      "Defina a agenda das reuniões da semana e do mês.",
    ],
  },
  checklist: [
    "Cada métrica tem definição, fonte e dono.",
    "Sei calcular cobertura de pipeline e acurácia de forecast.",
    "Meu CRM tem regras de qualidade e limpeza semanal.",
    "Tenho painéis em três níveis e rituais com pauta fixa.",
  ],
  leituras: [
    "Comunidades e blogs de RevOps, como RevOps Co-op e RevOps Squared: práticas de processo, dados e ferramentas.",
    "*Measure What Matters*, John Doerr: metas e resultados-chave.",
    "*Data Science for Business*, Provost e Fawcett: pensar em dados para decisão (capítulos iniciais).",
  ],
};
