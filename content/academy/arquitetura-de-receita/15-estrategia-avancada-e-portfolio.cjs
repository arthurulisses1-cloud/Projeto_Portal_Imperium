module.exports = {
  ordemRotulo: "Aula 15",
  nivel: "Nível 5 · Avançado",
  titulo: "Estratégia avançada e portfólio de negócios",
  subtitulo: "Alocar atenção e capital entre negócios, construir vantagem e escalar sem perder margem",
  duracao: "60 min de leitura",
  resumo:
    "Visão de dono de portfólio: como decidir onde investir entre vários negócios (matriz de crescimento e retorno), construir vantagem competitiva (custo de troca, rede, marca, dados), ABM, programas de canal, expansão para novos segmentos, preço como alavanca de lucro e como evitar as armadilhas do crescimento.",
  objetivos: [
    "avaliar cada negócio do portfólio por crescimento, margem e retenção",
    "decidir alocação de capital e de liderança entre negócios",
    "identificar e construir vantagens competitivas sustentáveis",
    "estruturar ABM e programas de parceiros",
    "expandir para novos segmentos sem diluir o foco",
  ],
  secoes: [
    {
      h: "1. Pensar como dono de portfólio",
      blocos: [
        { p: "Quando existe mais de um negócio, a pergunta deixa de ser \"como vendemos mais\" e passa a ser **\"onde cada real e cada hora de liderança rendem mais\"**. Dinheiro e atenção são escassos; o desenho do portfólio é a decisão de alocação." },
        { destaque: { titulo: "A regra da atenção", texto: "Atenção de liderança é o recurso mais escasso. Um negócio mediano que consome 40% da atenção tira capacidade do que tem o maior potencial. Decida **por escrito** quanto tempo cada negócio merece." } },
      ],
    },
    {
      h: "2. Matriz do portfólio",
      blocos: [
        { p: "Avalie cada negócio em quatro eixos:" },
        { tabela: { cab: ["Eixo", "Medida", "Pergunta"], linhas: [
          ["Crescimento", "Crescimento de receita em 12 meses", "Está acelerando ou estagnado?"],
          ["Margem", "Margem de contribuição", "Cada real vendido deixa quanto?"],
          ["Retenção/recorrência", "GRR, NRR, % de receita recorrente", "A receita se repete?"],
          ["Potencial de mercado", "SOM restante e vantagem competitiva", "Há espaço e fôlego para crescer?"],
        ] } },
        { tabela: { cab: ["Perfil", "Característica", "Decisão"], linhas: [
          ["**Estrela**", "Alto crescimento, boa margem, mercado amplo", "Investir pesado: pessoas, caixa, liderança."],
          ["**Vaca leiteira**", "Crescimento baixo, margem alta, caixa estável", "Defender e extrair caixa para financiar as estrelas."],
          ["**Aposta**", "Crescimento promissor, margem ainda incerta", "Investir com marcos e prazo para provar."],
          ["**Abacaxi**", "Crescimento baixo e margem baixa", "Consertar com prazo curto, vender ou encerrar."],
        ] } },
        { p: "Uma classificação clara evita o erro mais comum: tratar todos os negócios com a mesma atenção por justiça interna." },
      ],
    },
    {
      h: "3. Vantagem competitiva: o que não se copia fácil",
      blocos: [
        { p: "Receita alta sem vantagem é receita que a concorrência disputa. Fontes duráveis de vantagem:" },
        { tabela: { cab: ["Fonte", "Como funciona", "Exemplo de construção"], linhas: [
          ["Custo de troca", "Sair custa tempo, dinheiro ou dados", "Integração, histórico, processo implantado."],
          ["Efeito de rede", "Cada novo participante torna o serviço melhor", "Plataforma com oferta e demanda."],
          ["Escala", "Custo unitário cai com o volume", "Operação centralizada, compra em volume."],
          ["Marca e confiança", "O cliente escolhe sem comparar tanto", "Casos, autoridade, comunidade."],
          ["Dados e aprendizado", "Quem opera mais aprende mais", "Base histórica que melhora a decisão."],
          ["Acesso privilegiado", "Canal, licença ou relacionamento difícil de replicar", "Parcerias exclusivas."],
        ] } },
        { destaque: { titulo: "Teste", texto: "Pergunte: *se um concorrente copiasse hoje o nosso produto e o nosso preço, por que o cliente ficaria conosco?* A resposta é a vantagem real. Se não houver resposta, a prioridade é construí-la." } },
      ],
    },
    {
      h: "4. ABM e venda para contas estratégicas",
      blocos: [
        { p: "No **account-based marketing/selling**, em vez de gerar leads amplos, o time escolhe **contas-alvo** (as que mais valem) e trabalha todas as frentes sobre elas." },
        { ol: [
          "**Escolha 20 a 50 contas** do ICP com maior valor potencial.",
          "**Mapeie o comitê de compra** (decisor, campeão, bloqueador, técnico).",
          "**Pesquise** o contexto: metas, eventos críticos, concorrentes.",
          "**Coordene** os toques: marketing, SDR, executivo e liderança, com mensagem alinhada.",
          "**Meça por conta**: engajamento, reuniões, avanço, receita.",
        ] },
        { p: "Funciona melhor com ticket alto e ciclo longo; é caro demais para ticket baixo." },
      ],
    },
    {
      h: "5. Programa de canal e parceiros",
      blocos: [
        { ul: [
          "**Tipos**: indicadores (trazem o lead), revendedores (vendem e entregam), integradores (implantam), afiliados (divulgam).",
          "**Regras claras**: comissão, exclusividade, quem atende o cliente, quem responde pelo resultado, padrão mínimo de qualidade.",
          "**Suporte ao parceiro**: material de venda, treinamento, contato direto com um responsável.",
          "**Gestão**: painel de parceiros com leads, vendas, retenção e qualidade; revisão trimestral e descadastro de quem não entrega.",
        ] },
        { p: "O risco é **depender** de poucos parceiros e perder o relacionamento com o cliente final. Mantenha a relação direta com o cliente e contratos que protejam a base." },
      ],
    },
    {
      h: "6. Expansão e as armadilhas do crescimento",
      blocos: [
        { p: "Expandir para novo segmento, produto ou região é válido quando o núcleo está **estável**: retenção boa, processo repetível, margem saudável e capacidade de gestão sobrando. Antes, perguntas de prontidão:" },
        { ol: [
          "O núcleo cresce sem depender de heróis?",
          "O novo segmento tem ICP, mensagem e canal próprios definidos?",
          "Quem vai liderar a expansão sem abandonar o núcleo?",
          "Qual é o experimento de menor custo para validar a demanda?",
        ] },
        { h3: "As armadilhas" },
        { ul: [
          "**Escalar o que não repete**: gastar em aquisição quando o fit não está provado.",
          "**Diluir o ICP** para bater meta de volume e piorar retenção.",
          "**Desconto estrutural** para sustentar crescimento: ele vira preço de referência.",
          "**Complexidade de oferta**: cada pacote novo exige treino, suporte e dado.",
          "**Dependência de um canal, de um cliente ou de uma pessoa**.",
        ] },
        { h3: "Preço como alavanca de lucro" },
        { p: "Um aumento de preço de 5%, sem perda de volume, aumenta o lucro muito mais do que 5% porque não traz custo adicional. Teste ajustes de preço **por segmento e por pacote** e meça o efeito na conversão e no churn." },
        { pratica: { itens: [
          "**Portfólio Vorp**: classifique Acrópole, Galácticos, Finance, Energy e MedSales como estrela, vaca leiteira, aposta ou abacaxi, com os números que você tem.",
          "**Vantagem**: o que cada negócio tem que não se copia? Custo de troca na recorrência, relacionamento, base de dados do CRM, rede de parceiros?",
          "**Atenção**: quantas horas por semana cada negócio recebe da liderança? Está de acordo com a classificação?",
          "**Expansão**: qual negócio já está pronto para um novo segmento e qual precisa primeiro arrumar o núcleo?",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Mapa do portfólio",
    passos: [
      "Monte a tabela de crescimento, margem, retenção e potencial de cada negócio.",
      "Classifique cada um como estrela, vaca leiteira, aposta ou abacaxi.",
      "Escreva a vantagem competitiva de cada negócio e uma ação para fortalecê-la.",
      "Defina a alocação de horas de liderança e de caixa por negócio para os próximos 90 dias.",
      "Escolha uma decisão difícil que o mapa recomenda (investir, defender, consertar ou encerrar) e escreva o critério.",
    ],
  },
  checklist: [
    "Classifico cada negócio pelo mesmo conjunto de eixos.",
    "Tenho clareza da vantagem competitiva de cada negócio.",
    "Sei quando ABM e programas de canal fazem sentido.",
    "Só expando quando o núcleo está estável.",
    "Testo preço por segmento e pacote.",
  ],
  leituras: [
    "*Playing to Win*, A. G. Lafley e Roger Martin: escolhas de estratégia em cascata.",
    "*7 Powers*, Hamilton Helmer: fontes de vantagem competitiva duráveis.",
    "*Good Strategy Bad Strategy*, Richard Rumelt: o núcleo de uma boa estratégia.",
    "*Blue Ocean Strategy*, W. Chan Kim e Renée Mauborgne: criar espaço de mercado novo.",
  ],
};
