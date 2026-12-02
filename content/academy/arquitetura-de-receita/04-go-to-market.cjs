module.exports = {
  ordemRotulo: "Aula 04",
  nivel: "Nível 2 · Go-to-market",
  titulo: "Go-to-market (GTM)",
  subtitulo: "Como levar a oferta certa ao cliente certo pelo caminho certo",
  duracao: "55 min de leitura",
  resumo:
    "O que é uma estratégia de go-to-market e como escolhê-la. Apresenta os motions de aquisição (inbound, outbound, parcerias, eventos, indicação, produto), a regra de adequação entre ticket e complexidade, o canvas de GTM de uma página e como sequenciar um lançamento ou uma expansão.",
  objetivos: [
    "definir GTM e distingui-lo de plano de marketing e de plano de vendas",
    "escolher o motion de aquisição pela combinação de ticket, complexidade e ciclo",
    "montar o canvas de GTM de uma página",
    "sequenciar lançamento em 4 fases com critérios de avanço",
  ],
  secoes: [
    {
      h: "1. O que é GTM",
      blocos: [
        { p: "**Go-to-market** é o plano de como uma empresa leva uma oferta a um segmento de clientes e captura receita. Responde a seis perguntas: *para quem, com que oferta, com que mensagem, por qual canal, com que processo comercial e com que meta e orçamento.*" },
        { destaque: { titulo: "GTM não é lançamento", texto: "Lançamento acontece uma vez. GTM é o sistema contínuo de chegar ao mercado. Cada novo produto, segmento ou região pede um GTM próprio, e o GTM antigo precisa ser revisto sempre que o mercado ou a oferta mudam." } },
      ],
    },
    {
      h: "2. Os motions de aquisição",
      blocos: [
        { p: "*Motion* é o jeito repetível de gerar e fechar demanda. Cada um tem custo, velocidade e teto diferentes." },
        {
          tabela: {
            cab: ["Motion", "Como funciona", "Melhor quando", "Risco"],
            linhas: [
              ["**Inbound**", "Conteúdo, mídia paga e SEO atraem quem já procura", "Dor conhecida, busca ativa, ticket médio", "Depende de volume de busca e de tráfego pago."],
              ["**Outbound**", "Time prospecta ativamente contas do ICP", "Ticket alto, lista de alvos clara", "Exige processo, dados de contato e disciplina de cadência."],
              ["**Parcerias e canais**", "Terceiros indicam ou revendem", "Quem tem o cliente já confia em outro", "Perda de controle de mensagem; dependência do parceiro."],
              ["**Eventos e network**", "Presença onde o ICP se reúne", "Venda por confiança, ticket alto", "Custo por evento; difícil escalar."],
              ["**Indicação**", "Clientes e relacionamentos trazem novos", "Base satisfeita, boa retenção", "Cresce devagar se não houver programa ativo."],
              ["**Produto (PLG)**", "O próprio produto converte (teste, plano gratuito)", "Produto simples, ticket baixo, adoção individual", "Exige produto desenhado para isso."],
            ],
          },
        },
        { p: "A maioria dos negócios combina dois ou três motions. O erro comum é abrir todos ao mesmo tempo e não dominar nenhum. A regra é **dominar um, ligar o segundo, só então o terceiro**." },
      ],
    },
    {
      h: "3. Ajuste entre ticket, complexidade e motion",
      blocos: [
        { p: "O custo de adquirir um cliente precisa caber no que ele devolve. Por isso o motion segue o **valor do contrato** e a **complexidade da decisão**." },
        {
          tabela: {
            cab: ["Ticket anual do contrato", "Complexidade da decisão", "Motion típico", "Time de vendas"],
            linhas: [
              ["Até R$ 5 mil", "Baixa (uma pessoa decide)", "Produto, inbound de baixo toque", "Autoatendimento ou inside sales de alto volume"],
              ["R$ 5 a 50 mil", "Média", "Inbound e outbound combinados", "SDR + closer"],
              ["R$ 50 a 300 mil", "Alta (vários decisores)", "Outbound, parcerias, ABM", "Closer sênior, apoio técnico"],
              ["Acima de R$ 300 mil", "Muito alta, comitê", "ABM, relacionamento executivo", "Executivo de contas, equipe de apoio"],
            ],
          },
        },
        { destaque: { titulo: "Regra de bolso", texto: "Se o CAC do canal passa de cerca de **um terço do LTV**, o canal consome mais do que gera. Se o ciclo é mais longo que a paciência do caixa, troque o canal ou o ticket." } },
      ],
    },
    {
      h: "4. O canvas de GTM de uma página",
      blocos: [
        { p: "Antes de qualquer campanha, preencha uma página. Se não couber em uma página, ainda não está claro." },
        {
          tabela: {
            cab: ["Campo", "Pergunta"],
            linhas: [
              ["Segmento-alvo e ICP", "Quem exatamente? (Aula 03)"],
              ["Problema e valor", "Qual dor resolvemos e qual resultado entregamos?"],
              ["Oferta e preço", "O que está no pacote, por quanto e com que contrato?"],
              ["Mensagem central", "O que dizemos em uma frase e que prova usamos?"],
              ["Canais e motions", "Por onde chegamos? Em que ordem?"],
              ["Processo comercial", "Quais etapas, quem faz o quê, qual SLA?"],
              ["Metas e métricas", "Quanto de leads, reuniões, vendas e receita por mês?"],
              ["Orçamento e time", "Quanto gastamos e quem executa?"],
              ["Riscos e hipóteses", "O que precisa ser verdade para isso funcionar?"],
            ],
          },
        },
        { p: "O último campo é o mais valioso. GTM é um conjunto de **hipóteses**; escreva quais são e como vai testá-las." },
      ],
    },
    {
      h: "5. Sequenciando em quatro fases",
      blocos: [
        {
          tabela: {
            cab: ["Fase", "Objetivo", "Critério para avançar"],
            linhas: [
              ["1. Validação", "Provar que alguém paga pelo valor prometido", "5 a 10 clientes pagantes do mesmo perfil, com motivo de compra claro."],
              ["2. Repetição", "Provar que dá para vender de forma repetível", "Processo escrito, funil medido, resultados parecidos entre vendedores."],
              ["3. Escala", "Aumentar volume sem perder eficiência", "CAC estável ao crescer o investimento; payback dentro da meta."],
              ["4. Expansão", "Novos segmentos, produtos ou regiões", "Base retida (NRR acima da meta) e capacidade de operação sobrando."],
            ],
          },
        },
        { p: "Pular fases custa caro. Escalar uma venda que não repete só multiplica o desperdício. A pergunta de cada fase é: *\"posso explicar por que estamos ganhando?\"*. Se a resposta é \"sorte\" ou \"um vendedor específico\", ainda não é fase 2." },
        { pratica: { itens: [
          "**Acrópole**: combine inbound de tráfego e outbound dos SDRs. Meça o CAC e a conversão de cada canal separadamente, para não deixar o canal bom subsidiar o ruim.",
          "**Galácticos**: o motion é outbound com time de venda terceirizado ao cliente. O gargalo é a capacidade de entrega de reuniões; a escala depende de formar gente.",
          "**Finance**: relacionamento e parceiros que originam operação. O canal de indicação e o de parceiros merece programa formal (Aula 07).",
          "**Energy**: indicações e inside sales alimentam a conta. Trate a validação como etapa do GTM, não do pós-venda.",
          "**MedSales**: monte o canvas de uma página. Marque como hipótese o que você ainda não comprovou com número.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Canvas de GTM",
    passos: [
      "Preencha o canvas da seção 4 para um negócio ou segmento novo (ou para o que você quer expandir).",
      "Marque em cada campo se é **fato medido** ou **hipótese**.",
      "Escolha o motion principal e justifique pelo ticket e pela complexidade.",
      "Defina a fase em que está (1 a 4) e o critério para avançar.",
      "Liste os 3 testes mais baratos que validariam as hipóteses mais arriscadas.",
    ],
  },
  checklist: [
    "Sei descrever os 6 motions e quando cada um faz sentido.",
    "Escolho o canal pelo ticket e pela complexidade, não por moda.",
    "Tenho um canvas de GTM de uma página para cada negócio que lidero.",
    "Sei em que fase de GTM cada negócio está e o que falta para a próxima.",
  ],
  leituras: [
    "*Traction*, Gabriel Weinberg e Justin Mares: 19 canais de aquisição e como testá-los.",
    "*Crossing the Chasm*, Geoffrey Moore: entrada em mercado por nicho.",
    "*Blitzscaling* (partes sobre sequência de escala), Reid Hoffman: quando escalar e quando validar.",
  ],
};
