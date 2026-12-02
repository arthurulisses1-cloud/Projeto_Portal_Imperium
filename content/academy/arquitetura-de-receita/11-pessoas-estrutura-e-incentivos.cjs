module.exports = {
  ordemRotulo: "Aula 11",
  nivel: "Nível 4 · Escala",
  titulo: "Pessoas, estrutura e incentivos",
  subtitulo: "Desenhar o time, a meta e a comissão para que o comportamento certo seja o que paga",
  duracao: "60 min de leitura",
  resumo:
    "Desenho de time comercial (SDR, BDR, closer, sucesso, liderança), capacity planning, quotas, ramp-up, plano de comissão e o princípio de que incentivo define comportamento. Inclui erros clássicos de comissão e o modelo de decisão para alinhar remuneração a MRR, caixa e retenção.",
  objetivos: [
    "montar o organograma comercial para a fase do negócio",
    "calcular capacidade e número de pessoas para uma meta",
    "definir quota e rampa de um vendedor novo",
    "desenhar um plano de comissão alinhado à estratégia",
    "identificar comportamentos que o incentivo atual está criando",
  ],
  secoes: [
    {
      h: "1. Incentivo é estratégia em forma de dinheiro",
      blocos: [
        { p: "Pessoas fazem o que a remuneração e a cobrança premiam. Se a comissão paga sobre o valor à vista, os vendedores empurram contrato anual antecipado; se paga sobre MRR, empurram recorrência; se paga sobre reunião marcada, marcam reuniões fáceis. O plano de comissão é **a estratégia traduzida em comportamento**." },
        { destaque: { titulo: "Pergunta de ouro", texto: "Para qualquer regra de comissão: *\"se um vendedor racional e egoísta seguir só esta regra, o resultado para a empresa é bom?\"* Se a resposta é não, o plano precisa mudar, e não o vendedor." } },
      ],
    },
    {
      h: "2. Papéis do time comercial",
      blocos: [
        { tabela: { cab: ["Papel", "Responsabilidade", "Métrica principal"], linhas: [
          ["SDR/BDR (pré-vendas)", "Prospectar e qualificar até a reunião realizada", "Reuniões realizadas qualificadas"],
          ["Closer/Executivo", "Conduzir descoberta, proposta e fechamento", "Receita nova e taxa de ganho"],
          ["Sucesso do cliente", "Onboarding, uso, renovação, expansão", "GRR, NRR, TTV"],
          ["Operações de receita", "Processo, dados, ferramentas, forecast", "Qualidade do dado e do forecast"],
          ["Liderança", "Contratar, treinar, inspecionar pipeline", "Atingimento do time e rotatividade"],
        ] } },
        { p: "A **divisão de papéis** (prospecção separada de fechamento) permite especialização e escala, mas cria a dependência do handoff (Aula 08). Em times pequenos, uma mesma pessoa faz mais de um papel; na escala, separe." },
      ],
    },
    {
      h: "3. Capacity planning: quantas pessoas para a meta",
      blocos: [
        { p: "Parta da meta e da capacidade **real** de cada papel, não do desejo:" },
        { formula: "Meta de receita nova do trimestre:  R$ 900.000\nQuota de um closer ramped (trimestre): R$ 150.000 × atingimento esperado 80% = R$ 120.000\nClosers necessários:  900.000 ÷ 120.000 = 7,5 → 8 closers\n\nCada closer precisa de 25 reuniões realizadas por mês\n8 closers × 25 = 200 reuniões realizadas/mês\nUm SDR entrega 30 reuniões realizadas/mês → 200 ÷ 30 = 6,7 → 7 SDRs" },
        { p: "Considere **rotatividade** (você perde de 15% a 30% do time por ano) e **rampa** (um vendedor novo leva de 3 a 6 meses para produzir no ritmo pleno). Contratar hoje é resolver a meta de dois a três trimestres adiante." },
        { tabela: { cab: ["Mês de casa", "% da quota esperada"], linhas: [["1", "0% a 10%"], ["2", "25%"], ["3", "50%"], ["4", "75%"], ["5 em diante", "100%"]] } },
      ],
    },
    {
      h: "4. Quotas e metas",
      blocos: [
        { ul: [
          "**Quota** é o que se espera de um vendedor pleno. Deve vir da **capacidade e do mercado**, não de dividir a meta da empresa por cabeça sem olhar a realidade.",
          "A regra de bolso é que **60% a 70% do time atinja a quota**. Se 100% atinge, a quota está fácil; se 30% atinge, está inalcançável ou a oferta não vende.",
          "Divida a quota em **atividades, oportunidades e receita**: o vendedor controla melhor a atividade; a empresa mede o resultado.",
          "Metas de esforço para pré-vendas (reuniões agendadas e realizadas) e metas de receita para fechamento mantêm cada papel responsável pelo que controla.",
        ] },
      ],
    },
    {
      h: "5. Plano de comissão: princípios",
      blocos: [
        { ol: [
          "**Simples**: o vendedor calcula a própria comissão de cabeça.",
          "**Alinhado ao que a empresa precisa**: receita recorrente, caixa e retenção.",
          "**Sob controle da pessoa**: premie o que ela influencia.",
          "**Justo na divisão entre papéis**: quem prospecta, quem fecha, quem lidera.",
          "**Estável**: mudar a regra a cada mês destrói a confiança.",
          "**Pago depois do dinheiro entrar**: comissão sobre recebimento reduz risco de inadimplência.",
        ] },
        { h3: "Variáveis que movem comportamento" },
        { tabela: { cab: ["Se você quer", "Comissione sobre", "Cuidado"], linhas: [
          ["Receita recorrente", "MRR do contrato", "Pode descuidar de setup e caixa."],
          ["Caixa rápido", "Valor recebido no mês", "Incentiva anual antecipado com desconto."],
          ["Retenção", "Parcela diferida por mês de permanência", "Complexidade de cálculo."],
          ["Qualidade de entrada", "Aceleradores para ICP e penalidade para fora do perfil", "Exige ICP bem definido."],
          ["Colaboração", "Divisão entre quem origina e quem fecha", "Precisa de regra de crédito clara."],
        ] } },
        { destaque: { titulo: "Erros clássicos", texto: "Comissão sobre venda sem validação do pagamento; teto de comissão que faz o melhor vendedor parar no meio do mês; regra que muda no meio do trimestre; crédito duplo sem regra; bônus tão difícil que ninguém acredita; plano tão complexo que ninguém entende." } },
      ],
    },
    {
      h: "6. Liderança e rituais",
      blocos: [
        { ul: [
          "**Reunião diária curta** de compromisso (o que cada um se compromete a fazer hoje) e revisão do dia anterior.",
          "**Inspeção semanal de pipeline**: oportunidades paradas, próximo passo de cada uma.",
          "**Revisão mensal** de resultado, ganhos e perdas, e ajuste de plano.",
          "**Coaching individual**: ouvir chamadas, dar uma melhoria por vez.",
        ] },
        { p: "O líder que só cobra resultado perde o time; o que só dá coaching perde o resultado. O papel é **dar clareza do que é bom, medir com honestidade e treinar o que falta**." },
        { pratica: { itens: [
          "**Acrópole**: comissão por papel (SDR, closer, gestão) com percentuais distintos para inbound e outbound; verifique se o canal mais barato é o que mais paga.",
          "**Galácticos**: comissão do executivo, do BDR e da gestão com regras para dupla; confirme que a regra de excedente de implantação não incentiva setup inflado.",
          "**Finance**: comissão sobre margem e deságio por papel; avalie se premia operações de maior risco.",
          "**Energy**: comissão sobre a primeira fatura e recorrência separada; confirme que o incentivo está ligado à conta validada.",
          "**MedSales**: desenhe a quota de um vendedor pleno e a rampa do novo; calcule quantas pessoas precisa para a meta do ano.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Capacidade e incentivo",
    passos: [
      "Calcule o número de closers e SDRs para a meta do próximo trimestre usando a seção 3.",
      "Inclua rotatividade e rampa e diga quando precisa contratar.",
      "Escreva sua regra de comissão atual e aplique a pergunta de ouro.",
      "Liste três comportamentos que ela cria que você não quer.",
      "Proponha um ajuste e simule o impacto em três cenários de venda.",
    ],
  },
  checklist: [
    "Sei calcular quantas pessoas preciso para a meta.",
    "Considero rampa e rotatividade no planejamento.",
    "Minha quota vem da capacidade e do mercado.",
    "Meu plano de comissão passa na pergunta de ouro.",
    "Tenho rituais diários, semanais e mensais com pauta fixa.",
  ],
  leituras: [
    "*Drive*, Daniel Pink: motivação além de dinheiro.",
    "*The Sales Acceleration Formula*, Mark Roberge: contratação e treinamento baseados em dados.",
    "*High Output Management*, Andy Grove: gestão por indicadores e rituais.",
  ],
};
