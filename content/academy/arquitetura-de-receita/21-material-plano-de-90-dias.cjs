module.exports = {
  ordemRotulo: "Material 5",
  nivel: "Material de apoio",
  titulo: "Plano de 90 dias e templates de gestão",
  subtitulo: "Priorização, experimentos, SLA, cadência e rituais, prontos para usar",
  duracao: "Preencher",
  resumo: "Kit de implantação: tabela de priorização ICE, plano 30-60-90, registro de experimento de conversão, modelo de SLA entre marketing e vendas, modelo de handoff, agenda dos rituais e a lista de definições do dicionário de métricas.",
  secoes: [
    {
      h: "1. Priorização (ICE)",
      blocos: [
        { p: "Prioridade = Impacto × Confiança ÷ Esforço (cada item de 1 a 10). Rode com o time e ordene." },
        { formulario: { cab: ["Melhoria", "Impacto", "Confiança", "Esforço", "Prioridade"], linhas: 10 } },
      ],
    },
    {
      h: "2. Plano 30-60-90",
      blocos: [
        { formulario: { cab: ["Janela", "Entrega", "Dono", "Data", "Métrica de sucesso", "Risco"], linhas: 9 } },
        { p: "Preencha três linhas por janela: dias 16–30 (vitórias rápidas e dados), 31–60 (conversão e aquisição), 61–90 (estrutura e escala)." },
      ],
    },
    {
      h: "3. Registro de experimento de conversão",
      blocos: [
        { formulario: { cab: ["Hipótese", "Etapa e métrica", "Base atual", "Mudança testada", "Teste/controle", "Amostra e prazo", "Resultado", "Decisão"], linhas: 4 } },
      ],
    },
    {
      h: "4. SLA entre geração de demanda e vendas",
      blocos: [
        { tabela: { cab: ["Geração de demanda se compromete", "Vendas se compromete"], linhas: [
          ["Volume mensal de MQL: ____", "Primeira resposta em até ____ minutos (lead quente)"],
          ["Taxa mínima de aceite: ____%", "Mínimo de ____ tentativas em ____ dias"],
          ["Dados mínimos do lead: ____", "Devolutiva de todo lead rejeitado em ____ horas"],
          ["Revisão semanal dos rejeitados", "Registro do motivo em 100% das perdas"],
        ] } },
      ],
    },
    {
      h: "5. Handoff SDR → closer",
      blocos: [
        { formulario: { cab: ["Registro obrigatório antes da reunião", "Preenchido?"], linhas: 6 } },
        { p: "Itens: dor declarada · quem decide e quem influencia · contexto e eventos críticos · o que já foi prometido · expectativa do cliente para a reunião · número de contatos anteriores. Devolutiva do closer ao SDR em até 24 horas." },
      ],
    },
    {
      h: "6. Rituais",
      blocos: [
        { tabela: { cab: ["Ritual", "Frequência", "Duração", "Pauta fixa", "Dono"], linhas: [
          ["Compromisso do dia", "Diário", "10 min", "Prometido de hoje x cumprido de ontem", ""],
          ["Inspeção de pipeline", "Semanal", "45 min", "Parados, próximo passo, categoria de forecast", ""],
          ["Funil e canais", "Quinzenal", "60 min", "Conversão por etapa, CAC por canal, experimentos", ""],
          ["Resultado do mês", "Mensal", "90 min", "Meta x realizado, ganhos e perdas, retenção, decisões", ""],
          ["Estratégia", "Trimestral", "Meio dia", "ICP, oferta, preço, canais, estrutura, metas", ""],
        ] } },
      ],
    },
    {
      h: "7. Dicionário de métricas",
      blocos: [
        { formulario: { cab: ["Métrica", "Definição", "Fórmula", "Fonte oficial", "Dono", "Periodicidade"], linhas: 10 } },
      ],
    },
  ],
};
