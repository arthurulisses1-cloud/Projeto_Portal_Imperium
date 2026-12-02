module.exports = {
  ordemRotulo: "Material 4",
  nivel: "Material de apoio",
  titulo: "Scorecard de maturidade de receita",
  subtitulo: "30 perguntas em 6 blocos para auditar um negócio, de 0 a 150 pontos",
  duracao: "Auditoria de 2 a 3 horas",
  resumo: "Instrumento de auditoria da arquitetura de receita com 30 itens em 6 blocos (mercado, oferta, aquisição, conversão, retenção, pessoas e dados), escala de 0 a 5 por item, regra de evidência e interpretação do resultado total. Use no início e no fim da implantação de 90 dias.",
  secoes: [
    {
      h: "Como usar",
      blocos: [
        { ol: [
          "Dê nota de **0 a 5** a cada item: 0 = não existe; 1 = existe na cabeça de alguém; 2 = existe parcialmente; 3 = existe e é usado às vezes; 4 = é usado e medido; 5 = é usado, medido e melhorado continuamente.",
          "Para cada nota, **anote a evidência** (número, documento ou observação). Nota sem evidência vale 0.",
          "Some os pontos de cada bloco (máximo 25) e o total (máximo 150).",
          "Refaça a cada 90 dias.",
        ] },
      ],
    },
    {
      h: "Bloco 1 · Mercado e cliente (máx. 25)",
      blocos: [
        { formulario: { cab: ["Item", "Nota 0 a 5", "Evidência"], itens: ["(1) ICP escrito com critérios mensuráveis", "(2) lista dos melhores e piores clientes analisada", "(3) personas de decisor, campeão e usuário", "(4) posicionamento testado", "(5) tamanho de mercado (TAM, SAM, SOM) estimado"] } },
      ],
    },
    {
      h: "Bloco 2 · Oferta e preço (máx. 25)",
      blocos: [
        { formulario: { cab: ["Item", "Nota 0 a 5", "Evidência"], itens: ["(6) oferta escrita em uma frase", "(7) pacotes com lógica de degraus", "(8) preço baseado em valor", "(9) setup e recorrência separados nos relatórios", "(10) contrato e fluxo de pagamento alinhados ao caixa"] } },
      ],
    },
    {
      h: "Bloco 3 · Aquisição (máx. 25)",
      blocos: [
        { formulario: { cab: ["Item", "Nota 0 a 5", "Evidência"], itens: ["(11) canvas de GTM escrito", "(12) CAC e retenção por canal", "(13) portfólio com canal-âncora e experimentos", "(14) definições de lead, MQL, SQL e SLA", "(15) programa de indicação ou de parceiros"] } },
      ],
    },
    {
      h: "Bloco 4 · Conversão (máx. 25)",
      blocos: [
        { formulario: { cab: ["Item", "Nota 0 a 5", "Evidência"], itens: ["(16) etapas com critérios de saída", "(17) conversão e tempo por etapa medidos", "(18) qualificação padronizada e handoff", "(19) motivo de perda padronizado e revisado", "(20) experimentos de conversão em curso"] } },
      ],
    },
    {
      h: "Bloco 5 · Retenção e expansão (máx. 25)",
      blocos: [
        { formulario: { cab: ["Item", "Nota 0 a 5", "Evidência"], itens: ["(21) GRR e NRR calculados", "(22) coortes de retenção", "(23) onboarding com marcos e TTV medido", "(24) índice de saúde de conta", "(25) processo de renovação e de expansão"] } },
      ],
    },
    {
      h: "Bloco 6 · Pessoas, incentivos e dados (máx. 25)",
      blocos: [
        { formulario: { cab: ["Item", "Nota 0 a 5", "Evidência"], itens: ["(26) capacidade calculada para a meta", "(27) quotas e rampa definidas", "(28) comissão alinhada à estratégia", "(29) dicionário de métricas e painéis em três níveis", "(30) forecast com categorias e rituais de gestão"] } },
      ],
    },
    {
      h: "Interpretação",
      blocos: [
        { tabela: { cab: ["Total", "Nível", "Leitura"], linhas: [
          ["0 a 50", "Improviso", "Receita depende de pessoas e de sorte. Comece por ICP, dicionário de métricas e critérios de funil."],
          ["51 a 90", "Em construção", "Há partes boas, mas desconectadas. Priorize o bloco de menor nota."],
          ["91 a 125", "Estruturado", "Processo e medição existem. O ganho agora está em experimentos, retenção e incentivos."],
          ["126 a 150", "Previsível", "Máquina madura. Foco em portfólio, vantagem competitiva e expansão."],
        ] } },
        { destaque: { titulo: "Regra do bloco mais fraco", texto: "O total mostra o nível; o **bloco de menor nota** mostra o que fazer primeiro (Aula 01: a máquina rende o que o elo mais fraco permite)." } },
        { tabela: { cab: ["Bloco", "Nota (0 a 25)", "Prioridade para os próximos 90 dias"], linhas: [
          ["1 · Mercado e cliente", "", ""], ["2 · Oferta e preço", "", ""], ["3 · Aquisição", "", ""],
          ["4 · Conversão", "", ""], ["5 · Retenção e expansão", "", ""], ["6 · Pessoas, incentivos e dados", "", ""],
        ] } },
      ],
    },
  ],
};
