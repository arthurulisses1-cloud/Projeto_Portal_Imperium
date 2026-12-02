module.exports = {
  ordemRotulo: "Aula 14",
  nivel: "Nível 5 · Avançado",
  titulo: "VaaS: vendas como serviço",
  subtitulo: "Operar a máquina comercial de outra empresa: modelo, preço, economia da operação e governança",
  duracao: "65 min de leitura",
  resumo:
    "VaaS (Vendas as a Service) é o modelo em que uma empresa entrega a função comercial como serviço: SDRs, BDRs, closers, processo, ferramentas e gestão, contratados por mensalidade, por resultado ou pelos dois. Cobre os tipos de VaaS, quando faz sentido para o cliente (construir ou contratar), modelos de preço, economia da operação (capacidade, utilização e margem), onboarding de 30 dias, governança com SLA e QBR, riscos e como escalar.",
  objetivos: [
    "explicar o que é VaaS e a diferença entre terceirizar prospecção, fechamento e o ciclo completo",
    "comparar o custo de VaaS com o de um time interno do ponto de vista do cliente",
    "escolher o modelo de preço (retainer, variável ou híbrido) e calcular a margem da operação",
    "desenhar o onboarding de 30 dias e a governança com SLA e revisão trimestral",
    "identificar os riscos do modelo e as formas de proteger a operação e o cliente",
  ],
  secoes: [
    {
      h: "1. O que é VaaS",
      blocos: [
        { p: "**VaaS** (*Vendas as a Service*, vendas como serviço) é o modelo em que uma empresa especializada assume **parte ou toda a função comercial** de outra: encontra as contas, prospecta, qualifica, agenda, conduz reuniões e, dependendo do contrato, fecha. O cliente paga pelo serviço, e não por montar, treinar e gerir um time próprio." },
        { p: "É a lógica do *software as a service* aplicada a vendas: **capacidade comercial pronta, previsível e contratada por assinatura ou por resultado**. Para o prestador, vira um negócio de **receita recorrente com operação intensiva em pessoas**; por isso a arquitetura de receita pesa tanto aqui." },
        { destaque: { titulo: "Duas arquiteturas ao mesmo tempo", texto: "No VaaS há **duas máquinas de receita**: a do cliente, que você opera e precisa fazer funcionar, e a sua, que vende o serviço ao cliente. A primeira define a retenção da segunda: se você não gera resultado para ele, ele sai." } },
      ],
    },
    {
      h: "2. Tipos de VaaS",
      blocos: [
        { tabela: { cab: ["Tipo", "O que entrega", "Responsabilidade do cliente", "Risco principal"], linhas: [
          ["**Prospecção (SDR/BDR as a service)**", "Lista, cadência e reuniões qualificadas agendadas", "Fechar as reuniões", "Qualidade da reunião: o cliente diz que o lead não presta."],
          ["**Fechamento (closer as a service)**", "Conduz reuniões e propostas dos leads do cliente", "Gerar os leads", "Dependência da qualidade do lead e da oferta do cliente."],
          ["**Ciclo completo (full-cycle)**", "Do alvo ao contrato assinado", "Oferta, entrega e contrato", "Responsabilidade pelo resultado inteiro; maior exposição."],
          ["**Liderança fracionada**", "Gestor comercial por poucas horas, processo e coaching", "Time próprio", "Impacto depende da disciplina do time do cliente."],
          ["**Tecnologia + operação**", "Automação, IA e dados somados ao time humano", "Aderência ao processo", "Expectativa de que a ferramenta substitua o processo."],
        ] } },
        { p: "Quanto mais perto do **ciclo completo**, maior o valor entregue, a margem possível e a **responsabilidade pelo resultado**. Quanto mais perto de apenas **prospecção**, mais fácil de vender e de escalar, e maior a disputa sobre quem é culpado quando o resultado não vem." },
      ],
    },
    {
      h: "3. Quando o VaaS faz sentido para o cliente",
      blocos: [
        { p: "O cliente decide entre **construir** o time interno, **contratar** VaaS ou combinar os dois. A comparação precisa ser feita em números:" },
        { formula: "Custo de um time interno (exemplo ilustrativo, por mês)\n  2 SDRs (salário + encargos + benefícios)     R$ 14.000\n  1 closer (fixo + variável médio)             R$ 12.000\n  1 gestor (fração de tempo)                    R$ 5.000\n  Ferramentas (CRM, discador, dados)            R$ 3.000\n  Recrutamento e treinamento (diluído)          R$ 2.000\n  Total                                         R$ 36.000/mês\n  Rampa de 3 a 4 meses antes de produzir pleno e risco de rotatividade\n\nVaaS equivalente                                R$ 22.000 a 30.000/mês\n  Operação em 2 a 4 semanas, gestão e ferramentas incluídas" },
        { tabela: { cab: ["Contrata VaaS quando", "Constrói interno quando"], linhas: [
          ["Precisa de resultado rápido e não pode esperar a rampa", "O comercial é o centro da cultura e do diferencial"],
          ["Ainda não sabe se o canal funciona e quer testar sem fixar custo", "O volume é alto e estável o bastante para diluir o custo fixo"],
          ["Não tem gestor comercial experiente", "Já tem gestão e processo maduros"],
          ["Quer flexibilidade para subir e descer o volume", "A oferta é complexa demais para ser vendida por quem é de fora"],
        ] } },
        { destaque: { titulo: "O fit do cliente de VaaS", texto: "Nem todo cliente é bom para o modelo. O melhor tem **oferta clara, ticket que paga o canal, decisor acessível e disposição de seguir o processo**. Cliente sem oferta definida ou que muda a mensagem toda semana vira churn." } },
      ],
    },
    {
      h: "4. Modelos de preço",
      blocos: [
        { tabela: { cab: ["Modelo", "Como cobra", "Vantagem", "Cuidado"], linhas: [
          ["**Retainer (fixo mensal)**", "Mensalidade por squad ou por capacidade", "Receita previsível; cobre o custo da operação", "O cliente cobra resultado sem risco do lado dele."],
          ["**Variável por resultado**", "Por reunião qualificada, por proposta ou por venda (success fee)", "Fácil de vender; alinhamento de interesse", "Risco de caixa para o prestador; disputa sobre a definição de resultado."],
          ["**Híbrido**", "Fixo que cobre o custo + variável por resultado", "Equilíbrio entre previsibilidade e alinhamento", "Exige contrato claro e métricas auditáveis."],
          ["**Setup + recorrência**", "Taxa de implantação + mensalidade", "Paga o esforço de entrada e prende o cliente", "Setup alto afasta; setup baixo alonga o payback."],
        ] } },
        { p: "A regra mais segura é o **híbrido**: o fixo cobre pelo menos o **custo variável da operação mais uma margem mínima**, e o variável premia o resultado. O prestador que vive só de success fee assume o risco de oferta, de lead e de decisão do cliente, sem controlar nenhum deles." },
        { h3: "Definição de resultado: o que mais gera conflito" },
        { ul: [
          "Escreva no contrato o que é **reunião qualificada** (decisor presente, perfil do ICP, reunião realizada) e quem aceita.",
          "Defina o que acontece com **no-show do cliente** e com reuniões remarcadas.",
          "Defina **quem é o dono do lead** depois de a reunião acontecer, e por quanto tempo vale a comissão de uma venda posterior.",
          "Registre tudo no CRM do cliente ou em um sistema comum, com acesso para os dois lados.",
        ] },
      ],
    },
    {
      h: "5. A economia da operação de VaaS",
      blocos: [
        { p: "Como toda operação de serviços, a margem depende de **capacidade, utilização e custo do talento**." },
        { formula: "Capacidade de um SDR = contatos por dia × dias úteis × taxa de conexão × taxa de reunião\n  (exemplo: 60 contatos/dia × 21 dias × 12% × 8% ≈ 12 reuniões agendadas/mês)\n\nCusto de um squad (2 SDRs + 1 closer + 0,25 gestor + ferramentas) ........ R$ 38.000/mês\nReceita do cliente (retainer híbrido) ................................ R$ 52.000/mês\nMargem de contribuição = (52.000 − 38.000) ÷ 52.000 = 27%\n\nUtilização: se a equipe só dedica 70% do tempo a clientes pagantes, a margem real cai." },
        { tabela: { cab: ["Alavanca", "Como mexe na margem"], linhas: [
          ["Produtividade por pessoa", "Cadência, lista e script melhores entregam mais reuniões com o mesmo custo."],
          ["Utilização", "Menos tempo ocioso entre entrada e saída de clientes."],
          ["Tecnologia e IA", "Automatiza lista, primeiro toque e registro; libera tempo de venda."],
          ["Preço", "Reajuste anual e pacotes por volume."],
          ["Mix de clientes", "Clientes de melhor fit exigem menos suporte e retêm mais."],
          ["Rotatividade de pessoas", "Cada saída custa a rampa de quem entra."],
        ] } },
        { destaque: { titulo: "O fantasma da rampa", texto: "Em VaaS, **cliente novo e pessoa nova** custam rampa ao mesmo tempo. Se o crescimento de clientes passa o ritmo de formação de gente, a qualidade cai e o churn sobe. Planeje a capacidade de **formar** pessoas, e não só de vender contratos." } },
        { h3: "Unit economics do prestador" },
        { p: "Aplique ao próprio VaaS as métricas da Aula 02: **ARPA** do cliente, margem, churn mensal, **CAC** (custo de vender o contrato de VaaS) e **LTV**. Como a operação é intensiva em pessoas, o **LTV precisa ser calculado sobre a margem de contribuição**, e não sobre a receita." },
      ],
    },
    {
      h: "6. Onboarding de 30 dias",
      blocos: [
        { tabela: { cab: ["Semana", "O que acontece", "Entrega"], linhas: [
          ["**1**", "Imersão: oferta, ICP, casos, concorrentes, objeções; acesso ao CRM e às ferramentas", "ICP validado por escrito e mapa da venda do cliente."],
          ["**2**", "Desenho: lista de contas, cadência, scripts, critérios de qualificação, regra de handoff", "Playbook v1 aprovado pelo cliente."],
          ["**3**", "Treino e simulação: roleplay de abertura e objeções com a equipe", "Equipe liberada para operar."],
          ["**4**", "Operação assistida: primeiras ligações e reuniões, ajustes diários", "Primeiras reuniões entregues e primeiro relatório."],
        ] } },
        { p: "Duas armadilhas: **começar a prospectar sem ICP e oferta aprovados** e **não alinhar quem recebe as reuniões**. Se o closer do cliente não está pronto, a melhor prospecção do mundo morre na reunião." },
      ],
    },
    {
      h: "7. Governança: SLA, relatórios e revisão trimestral",
      blocos: [
        { ul: [
          "**Painel compartilhado**: contatos, conexões, reuniões agendadas e realizadas, no-show, propostas, vendas e motivos de perda, atualizado diariamente.",
          "**Reunião semanal** de 30 minutos: resultados, leads rejeitados, ajustes de mensagem.",
          "**QBR (revisão trimestral)**: resultado contra meta, retorno do investimento do cliente, plano do próximo trimestre e expansão do escopo.",
          "**SLA do prestador**: volume mínimo de reuniões, prazo de primeira resposta, qualidade mínima (taxa de aceite).",
          "**SLA do cliente**: acesso, tempo de resposta a dúvidas, presença do closer, devolutiva de cada reunião em 24 horas.",
        ] },
        { p: "O QBR é o momento de **provar valor e renovar**. Chegue com o **retorno em reais**: reuniões, propostas, receita gerada, custo por reunião e comparação com a alternativa interna." },
      ],
    },
    {
      h: "8. Riscos do modelo e como se proteger",
      blocos: [
        { tabela: { cab: ["Risco", "Sinal", "Proteção"], linhas: [
          ["Oferta ou lead do cliente ruins", "Muita reunião, nenhuma venda", "Qualificar o cliente antes de assinar; revisão de oferta no onboarding."],
          ["Dependência de poucos clientes", "Um cliente vale mais de 25% da receita", "Teto de concentração e carteira diversificada."],
          ["Conflito sobre o que é resultado", "Cobranças em disputa", "Definições escritas e painel comum."],
          ["Rotatividade da equipe", "Queda de produtividade depois de saídas", "Trilha de carreira, comissão competitiva, banco de talentos."],
          ["Churn do cliente", "Redução de escopo e atraso de pagamento", "Saúde de conta e QBR (Aula 10)."],
          ["Dados e marca", "Cliente teme exposição da base", "Cláusulas de dados, LGPD, identidade clara na abordagem."],
        ] } },
        { h3: "Como escalar sem perder qualidade" },
        { ol: [
          "**Padronize o playbook** por tipo de cliente e por segmento, e não por cliente.",
          "**Forme em lote**: turmas de formação com trilha e simulação antes de entrar em operação.",
          "**Crie lideranças de squad** (um líder para 6 a 8 pessoas) antes de dobrar o número de clientes.",
          "**Meça a qualidade** da reunião pela taxa de proposta que ela gera, e não só pelo volume.",
          "**Use tecnologia** para o que é repetitivo (lista, registro, primeiro toque) e deixe a conversa para as pessoas.",
        ] },
        { pratica: { titulo: "Na prática: como pensar o VaaS no grupo (hipóteses para você validar)", itens: [
          "**Galácticos (Match Sales)**: pelo que vemos no portal, é uma operação de vendas entregue a clientes por executivos e BDRs, com setup mais recorrência. Responda: quem é o ICP do cliente, qual a margem por squad e qual a capacidade de formar pessoas?",
          "**Acrópole (Vorp)**: método, implantação de CRM e serviços comerciais. Onde ela se apoia no VaaS? Olhe o que cada plano entrega e quanto da operação é feita pela Vorp.",
          "**Finance e Energy**: usam a lógica de time de vendas próprio, mas a mesma matemática de capacidade e utilização vale. Compare o custo por conta ou por operação com o que um parceiro de VaaS cobraria.",
          "**MedSales**: seria bom candidato a VaaS (como cliente ou como operação)? Faça a comparação de custo da seção 3 com seus números.",
        ] } },
      ],
    },
  ],
  exercicio: {
    titulo: "Plano de uma operação de VaaS",
    passos: [
      "Escolha o tipo de VaaS (prospecção, fechamento ou ciclo completo) e o cliente-alvo.",
      "Calcule o custo de um time interno equivalente e o preço de VaaS que seria atraente para ele.",
      "Monte o modelo de preço (retainer, variável ou híbrido) e calcule a margem de contribuição de um squad.",
      "Defina a definição de resultado (reunião qualificada) e o SLA dos dois lados.",
      "Escreva o plano de onboarding de 30 dias com entregas semanais.",
      "Liste os 3 maiores riscos e uma proteção para cada.",
    ],
  },
  checklist: [
    "Sei explicar VaaS e os tipos de serviço (prospecção, fechamento, ciclo completo).",
    "Calculo a comparação entre time interno e VaaS.",
    "Escolho o modelo de preço pensando em previsibilidade, alinhamento e margem.",
    "Calculo capacidade, utilização e margem de um squad.",
    "Tenho onboarding de 30 dias e governança com SLA e QBR.",
  ],
  leituras: [
    "*Predictable Revenue*, Aaron Ross e Marylou Tyler: a especialização de papéis em prospecção, que é a base do modelo de SDR como serviço.",
    "*Built to Sell*, John Warrillow: como transformar um serviço em um negócio previsível e vendável.",
    "*The Challenger Sale*, Dixon e Adamson: o que seus vendedores precisam saber para vender para terceiros.",
  ],
};
