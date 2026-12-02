module.exports = {
  ordemRotulo: "Material 3",
  nivel: "Material de apoio",
  titulo: "Templates: ICP, GTM, oferta e business case",
  subtitulo: "Quatro folhas em branco para preencher durante o módulo",
  duracao: "Preencher",
  resumo: "Folhas de trabalho para imprimir ou preencher no computador: ICP pontuado, canvas de GTM, frase de oferta com três pacotes, business case de uma página e portfólio de canais.",
  secoes: [
    {
      h: "1. ICP pontuado",
      blocos: [
        { p: "Escolha de 5 a 8 atributos, dê pesos que somem 100 e defina o corte. Aplique a 20 leads reais." },
        { formulario: { cab: ["Atributo (mensurável)", "Valor que pontua", "Peso (soma 100)"], linhas: 8 } },
        { p: "**Corte**: acima de ___ pontos = ICP · entre ___ e ___ = secundário · abaixo de ___ = não prospectar." },
      ],
    },
    {
      h: "2. Canvas de GTM (uma página)",
      blocos: [
        { formulario: { cab: ["Campo", "Resposta", "Fato ou hipótese?"], linhas: 9 } },
        { p: "Campos: segmento e ICP · problema e valor · oferta e preço · mensagem central · canais e motions · processo comercial · metas e métricas · orçamento e time · riscos e hipóteses." },
      ],
    },
    {
      h: "3. Oferta em uma frase e três pacotes",
      blocos: [
        { p: "**Frase**: Para [ICP] que [problema], entregamos [resultado] em [prazo], com [mecanismo], por [preço], com [garantia]." },
        { formulario: { cab: ["Pacote", "O que inclui", "Para quem", "Preço (setup + mensal)"], linhas: 3 } },
      ],
    },
    {
      h: "4. Business case de uma página",
      blocos: [
        { formulario: { cab: ["Bloco", "Conteúdo (com números do cliente)"], linhas: 6 } },
        { p: "Blocos: situação atual e custo de não agir · resultado desejado e prazo · solução em três linhas · retorno esperado (ganho, investimento, payback) com premissas · riscos e mitigação · próximos passos e datas." },
      ],
    },
    {
      h: "5. Portfólio de canais",
      blocos: [
        { formulario: { cab: ["Canal", "Custo/mês", "Oportunidades", "Ganhos", "CAC", "Retenção", "Papel (âncora/crescimento/experimento)"], linhas: 7 } },
      ],
    },
  ],
};
