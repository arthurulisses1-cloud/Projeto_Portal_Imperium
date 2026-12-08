import { describe, expect, it } from "vitest";
import { agregar, enxugar, origemDaLista, primeiraLigacaoPorPessoa, type Ligacao } from "./esforco-3c";
import { contarAlosConexoes } from "./integracoes/tresc";

const bruta = (p: Record<string, unknown>) => ({
  call_date: "2026-11-10 10:15:00",
  agent: "Marcus Ryquelme",
  campaign: "Marcus Ryquelme",
  list: "Lista 1 - Ryquelme - Base Vorp - Base_Vorp_Pronta_3C_Plus.csv",
  status_id: 7,
  readable_status_text: "Finalizada",
  has_agent: true,
  speaking_with_agent_time: "00:01:10",
  qualification: "Conectado",
  is_conversion: false,
  is_dmc: false,
  number: "5585999999999",
  recording: "https://gravacao",
  ...p,
});

describe("esforço 3C Plus", () => {
  const brutas = [
    bruta({}),
    bruta({ speaking_with_agent_time: "00:00:20", qualification: "-" }),
    bruta({ agent: "Vinicius Ferreira", campaign: "Vinicius Ferreira", list: "Lista 1 - Vinicius - Advocacia (site #25).csv", call_date: "2026-11-11 14:00:00", is_conversion: true, is_dmc: true, speaking_with_agent_time: "00:03:00" }),
    // manual não atendida e falha: não são alô (regra do funil)
    bruta({ status_id: 5, readable_status_text: "Não Atendida", speaking_with_agent_time: "00:00:00" }),
    bruta({ status_id: 8, readable_status_text: "Falha", sip_cause: 480, speaking_with_agent_time: "00:00:00" }),
    // discador sem agente: ligação da campanha
    bruta({ agent: "-", has_agent: false, speaking_with_agent_time: "00:00:00", qualification: "-" }),
  ];
  const ligs: Ligacao[] = brutas.map(enxugar);

  it("não guarda telefone nem gravação", () => {
    expect(Object.keys(ligs[0])).not.toContain("number");
    expect(JSON.stringify(ligs)).not.toContain("5585999999999");
    expect(JSON.stringify(ligs)).not.toContain("gravacao");
  });

  it("alôs e conexões batem com a regra do funil (tresc.ts)", () => {
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", {}, 60);
    const funil = contarAlosConexoes(brutas as never, 60);
    expect(p.totais.alos).toBe(funil.alos);
    expect(p.totais.conexoes).toBe(funil.conexoes);
    expect(p.totais).toMatchObject({ ligacoes: 6, alos: 3, conexoes: 2, conversoes: 1, dmc: 1 });
    expect(p.porDia.map((d) => [d.dia, d.alos])).toEqual([["2026-11-10", 2], ["2026-11-11", 1]]);
    expect(p.porMotivoFalha).toEqual([{ nome: "Tocou e ninguém atendeu", ligacoes: 1 }]);
    expect(p.qualificacaoConexoes).toEqual([{ nome: "Conectado", ligacoes: 2 }]);
  });

  it("filtra por pré-vendas e mantém as opções do período", () => {
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", { agentes: ["Vinicius Ferreira"] }, 60);
    expect(p.totais).toMatchObject({ ligacoes: 1, alos: 1, conexoes: 1 });
    expect(p.porAgente.map((a) => a.agente)).toEqual(["Vinicius Ferreira"]);
    expect(p.opcoes.agentes).toEqual(["Marcus Ryquelme", "Vinicius Ferreira"]);
  });

  it("ranking por conexões, com mediana e média do tempo falado", () => {
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", {}, 60);
    const m = p.porAgente.find((a) => a.agente === "Marcus Ryquelme")!;
    expect(m).toMatchObject({ alos: 2, conexoes: 1, faladoTotal: 90, faladoMedio: 45, faladoMediano: 45 });
  });

  it("marca a origem da lista por B.U.", () => {
    expect(origemDaLista("vorp", "Lista 1 - Ryquelme - Base Vorp - x.csv")).toBe("Tráfego Pago");
    expect(origemDaLista("matchsales", "Lista 2 - Leonardo - Base Vorp - x.csv")).toBe("Tráfego Pago Vorp");
    expect(origemDaLista("matchsales", "[Reciclada] Lista 1 - Leonardo - Leads Perdidos Inbound Match Sales")).toBe("Tráfego Pago");
    expect(origemDaLista("vorp", "Lista 1 - Vinicius - Advocacia (site #25).csv")).toBeNull();
  });
});

describe("utilização do pré-vendas", () => {
  it("tempo logado = esperando + falando; ativo soma o pós-ligação; filtrando pelos agentes", async () => {
    const { somarAtividade } = await import("./esforco-3c");
    const linhas = [
      { agenteId: 1, agente: "A", dia: "2026-11-10", esperando: 600, falando: 1200, pos: 300 },
      { agenteId: 2, agente: "B", dia: "2026-11-10", esperando: 100, falando: 50, pos: 10 },
    ];
    expect(somarAtividade(linhas, null)).toEqual({ esperando: 700, falando: 1250, pos: 310, logado: 1950, ativo: 2260 });
    expect(somarAtividade(linhas, new Set([1]))).toEqual({ esperando: 600, falando: 1200, pos: 300, logado: 1800, ativo: 2100 });
  });
});

describe("performance por pré-vendas e diagnóstico (versão nova do painel antigo)", () => {
  it("dono da campanha pelo nome", async () => {
    const { donoDaCampanha } = await import("./esforco-3c");
    const ag = ["Jorge Abudi", "Marcus Ryquelme", "Matheus", "Vinicius Ferreira"];
    expect(donoDaCampanha("Jorge Abudi - Rastreamento", ag)).toBe("Jorge Abudi");
    expect(donoDaCampanha("Matheus Mesquita", ag)).toBe("Matheus");
    expect(donoDaCampanha("Vinícius Ferreira", ag)).toBe("Vinicius Ferreira");
    expect(donoDaCampanha("Campanha Geral", ag)).toBeNull();
  });

  it("tentativa sem agente vai para o dono da campanha; filtro de pré-vendas leva as tentativas dele", async () => {
    const { agregar, enxugar } = await import("./esforco-3c");
    const b = (p: Record<string, unknown>) =>
      enxugar({ call_date: "2026-11-10 10:00:00", agent: "Marcus Ryquelme", agent_id: 1, campaign: "Marcus Ryquelme", campaign_id: 10, status_id: 7, has_agent: true, speaking_with_agent_time: "00:01:30", ...p });
    const ligs = [
      b({}),
      b({ agent: "-", agent_id: null, has_agent: false, status_id: 9, speaking_with_agent_time: "00:00:00" }),
      b({ agent: "-", agent_id: null, has_agent: false, status_id: 8, sip_cause: 603, speaking_with_agent_time: "00:00:00" }),
      b({ agent: "Jorge Abudi", agent_id: 2, campaign: "Jorge Abudi - Eventos", campaign_id: 11, speaking_with_agent_time: "00:00:20" }),
      b({ agent: "-", agent_id: null, has_agent: false, campaign: "Jorge Abudi - Eventos", campaign_id: 11, status_id: 5, speaking_with_agent_time: "00:00:00" }),
    ];
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-10", {}, 60);
    expect(p.porPreVendas.map((x) => [x.nome, x.ligacoes, x.alos, x.conexoes])).toEqual([
      ["Marcus Ryquelme", 3, 1, 1],
      ["Jorge Abudi", 2, 1, 0],
    ]);
    const diag = Object.fromEntries(p.porDiagnostico.map((d) => [d.id, d.ligacoes]));
    expect(diag).toMatchObject({ atendida: 2, caixa_postal: 1, recusada: 1, nao_atendida: 1 });
    const so = agregar("vorp", ligs, "2026-11-10", "2026-11-10", { agentes: ["Jorge Abudi"] }, 60);
    expect(so.totais).toMatchObject({ ligacoes: 2, alos: 1, conexoes: 0 });
  });
});

describe("tentativa do dono da campanha mesmo quando outro pré-vendas atende (regra do Dashboard)", () => {
  // Campanha do Jorge: o discador discou 3 vezes; uma o Vinícius atendeu (dez/2026: 12 assim em 03/12).
  const b = (p: Record<string, unknown>) =>
    enxugar({ call_date: "2026-12-03 10:00:00", agent: "-", agent_id: null, has_agent: false, campaign: "Jorge Abudi", campaign_id: 1, list: "Lista J", status_id: 9, speaking_with_agent_time: "00:00:00", ...p });
  const ligs = [
    b({}),
    b({ call_date: "2026-12-03 08:05:00", agent: "Vinicius Ferreira", agent_id: 2, has_agent: true, status_id: 7, speaking_with_agent_time: "00:02:00", qualification: "Sem interesse" }),
    b({ agent: "Jorge Abudi", agent_id: 3, has_agent: true, status_id: 7, speaking_with_agent_time: "00:00:30" }),
    b({ campaign: "Vinicius Ferreira", campaign_id: 2, list: "Lista V", call_date: "2026-12-03 09:00:00" }),
  ];

  it("tabela por pré-vendas: tentativas pela campanha, alôs e conexões por quem atendeu", () => {
    const p = agregar("vorp", ligs, "2026-12-03", "2026-12-03", {}, 60);
    expect(p.porPreVendas.map((x) => [x.nome, x.ligacoes, x.alos, x.conexoes])).toEqual([
      ["Vinicius Ferreira", 1, 1, 1],
      ["Jorge Abudi", 3, 1, 0],
    ]);
    expect(p.tentativasPorPessoaDia).toEqual({ "Jorge Abudi": { "2026-12-03": 3 }, "Vinicius Ferreira": { "2026-12-03": 1 } });
    // primeira tentativa: a das 08:05 é da campanha do Jorge, mesmo atendida pelo Vinícius
    expect(p.primeiraPorPessoaDia).toEqual({ "Jorge Abudi": { "2026-12-03": "08:05:00" }, "Vinicius Ferreira": { "2026-12-03": "09:00:00" } });
    expect(p.porPessoaDiaLista["Vinicius Ferreira"]["2026-12-03"]).toEqual({ "Lista J": { ligacoes: 0, alos: 1, conexoes: 1 }, "Lista V": { ligacoes: 1, alos: 0, conexoes: 0 } });
    expect(p.totais).toMatchObject({ ligacoes: 4, alos: 2, conexoes: 1 });
  });

  it("filtro de pré-vendas: as tentativas das campanhas dele e o que ele atendeu", () => {
    const jorge = agregar("vorp", ligs, "2026-12-03", "2026-12-03", { agentes: ["Jorge Abudi"] }, 60);
    expect(jorge.totais).toMatchObject({ ligacoes: 3, alos: 1, conexoes: 0 });
    const vini = agregar("vorp", ligs, "2026-12-03", "2026-12-03", { agentes: ["Vinicius Ferreira"] }, 60);
    expect(vini.totais).toMatchObject({ ligacoes: 1, alos: 1, conexoes: 1 });
    expect(vini.qualificacaoConexoes).toEqual([{ nome: "Sem interesse", ligacoes: 1 }]);
    expect(vini.porDiagnostico.find((d) => d.id === "caixa_postal")!.ligacoes).toBe(1);
    expect(vini.porDiagnostico.find((d) => d.id === "atendida")!.ligacoes).toBe(0);
  });
});

describe("tentativas por pré-vendas por dia", () => {
  it("soma por pessoa e dia, e o total do dia bate com as tentativas", async () => {
    const { agregar, enxugar } = await import("./esforco-3c");
    const b = (p: Record<string, unknown>) => enxugar({ call_date: "2026-11-10 10:00:00", agent: "-", has_agent: false, campaign: "Marcus Ryquelme", status_id: 9, speaking_with_agent_time: "00:00:00", ...p });
    const ligs = [
      b({ agent: "Marcus Ryquelme", agent_id: 1, has_agent: true, status_id: 7 }),
      b({}),
      b({ call_date: "2026-11-11 09:00:00" }),
      b({ campaign: "Jorge Abudi", agent: "Jorge Abudi", agent_id: 2, has_agent: true, status_id: 7 }),
    ];
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", {}, 60);
    expect(p.tentativasPorPessoaDia).toEqual({ "Marcus Ryquelme": { "2026-11-10": 2, "2026-11-11": 1 }, "Jorge Abudi": { "2026-11-10": 1 } });
    const total = Object.values(p.tentativasPorPessoaDia).reduce((s, d) => s + Object.values(d).reduce((a, n) => a + n, 0), 0);
    expect(total).toBe(p.totais.ligacoes);
  });
});

describe("listas ao longo do tempo por pré-vendas", () => {
  it("separa por pessoa, dia e lista, e bate com a tabela por pré-vendas", async () => {
    const { agregar, enxugar, SEM_LISTA } = await import("./esforco-3c");
    const b = (p: Record<string, unknown>) =>
      enxugar({ call_date: "2026-11-10 10:00:00", agent: "-", has_agent: false, campaign: "Marcus Ryquelme", list: "Lista X1", status_id: 9, speaking_with_agent_time: "00:00:00", ...p });
    const ligs = [
      b({}),
      b({ agent: "Marcus Ryquelme", has_agent: true, status_id: 7, speaking_with_agent_time: "00:01:30" }),
      b({ agent: "Marcus Ryquelme", has_agent: true, status_id: 7, speaking_with_agent_time: "00:00:10", list: "-" }),
      b({ call_date: "2026-11-11 09:00:00", list: "Lista X2" }),
    ];
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", {}, 60);
    expect(p.porPessoaDiaLista).toEqual({
      "Marcus Ryquelme": {
        "2026-11-10": { "Lista X1": { ligacoes: 2, alos: 1, conexoes: 1 }, [SEM_LISTA]: { ligacoes: 1, alos: 1, conexoes: 0 } },
        "2026-11-11": { "Lista X2": { ligacoes: 1, alos: 0, conexoes: 0 } },
      },
    });
    const linha = p.porPreVendas.find((x) => x.nome === "Marcus Ryquelme")!;
    const soma = Object.values(p.porPessoaDiaLista["Marcus Ryquelme"]).flatMap((d) => Object.values(d));
    expect([linha.ligacoes, linha.alos, linha.conexoes]).toEqual([
      soma.reduce((s, f) => s + f.ligacoes, 0),
      soma.reduce((s, f) => s + f.alos, 0),
      soma.reduce((s, f) => s + f.conexoes, 0),
    ]);
  });

  it("lista principal do dia vira faixa; dia sem ligação não corta a faixa; fim de semana só entra se discou", async () => {
    const { linhaDoTempoListas } = await import("./esforco-3c");
    const f = (ligacoes: number, alos = 0, conexoes = 0) => ({ ligacoes, alos, conexoes });
    // 05/11 qui (sem ligação, antes do primeiro dia: fica fora), 06 sex, 07 sáb, 08 dom, 09 seg, 10 ter, 11 qua, 12 qui
    const periodo = ["2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08", "2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12"];
    const t = linhaDoTempoListas(
      {
        "2026-11-06": { X1: f(100, 10, 1) },
        "2026-11-08": { X1: f(20, 2, 0) },
        // 09 sem ligação
        "2026-11-10": { X1: f(50, 5, 1), X2: f(10, 3, 2) },
        "2026-11-11": { X2: f(200, 50, 30) },
        "2026-11-12": { X2: f(150, 40, 20) },
      },
      periodo,
    );
    expect(t.dias.map((d) => [d.dia, d.lista, d.ligacoes])).toEqual([
      ["2026-11-06", "X1", 100],
      ["2026-11-08", "X1", 20],
      ["2026-11-09", null, 0],
      ["2026-11-10", "X1", 60],
      ["2026-11-11", "X2", 200],
      ["2026-11-12", "X2", 150],
    ]);
    expect(t.faixas).toEqual([
      { lista: "X1", inicio: 0, fim: 3 },
      { lista: "X2", inicio: 4, fim: 5 },
    ]);
    expect(t.listas).toEqual([
      { lista: "X2", dias: 3, ligacoes: 360, alos: 93, conexoes: 52 },
      { lista: "X1", dias: 3, ligacoes: 170, alos: 17, conexoes: 2 },
    ]);
    expect(linhaDoTempoListas({}, periodo)).toEqual({ dias: [], faixas: [], listas: [] });
  });
});

describe("período pedido na página", () => {
  it("atalho sozinho, datas sozinhas e o atalho que vem junto do formulário", async () => {
    const { periodoPedido } = await import("./esforco-3c");
    const hoje = "2026-11-22";
    expect(periodoPedido({}, hoje)).toEqual({ atalho: "hoje", de: hoje, ate: hoje });
    expect(periodoPedido({ p: "7" }, hoje)).toEqual({ atalho: "7", de: "2026-11-16", ate: hoje });
    expect(periodoPedido({ p: "ontem" }, hoje)).toEqual({ atalho: "ontem", de: "2026-11-21", ate: "2026-11-21" });
    expect(periodoPedido({ de: "2026-11-01", ate: "2026-11-22" }, hoje)).toEqual({ atalho: "", de: "2026-11-01", ate: "2026-11-22" });
    // Estava em "Hoje", trocou as datas e clicou em Atualizar/Aplicar: valem as datas.
    expect(periodoPedido({ p: "hoje", de: "2026-11-01", ate: "2026-11-22" }, hoje)).toEqual({ atalho: "", de: "2026-11-01", ate: "2026-11-22" });
    // Não mexeu nas datas: continua no atalho.
    expect(periodoPedido({ p: "7", de: "2026-11-16", ate: hoje }, hoje)).toEqual({ atalho: "7", de: "2026-11-16", ate: hoje });
    // Só a data inicial: um dia; atalho desconhecido ou data inválida: hoje.
    expect(periodoPedido({ de: "2026-11-05" }, hoje)).toEqual({ atalho: "", de: "2026-11-05", ate: "2026-11-05" });
    expect(periodoPedido({ p: "xyz", de: "05/11" }, hoje)).toEqual({ atalho: "hoje", de: hoje, ate: hoje });
  });
});

describe("horário da primeira ligação", () => {
  const ligs = [
    bruta({ call_date: "2026-11-10 09:12:30" }),
    // tentativa do discador sem agente, mais cedo: conta para o dono da campanha
    bruta({ call_date: "2026-11-10 08:47:05", agent: "-", has_agent: false, speaking_with_agent_time: "00:00:00" }),
    bruta({ call_date: "2026-11-11 10:00:00" }),
    bruta({ call_date: "2026-11-11 08:30:00", agent: "Vinicius Ferreira", campaign: "Vinicius Ferreira" }),
    // campanha sem dono: fica de fora
    bruta({ call_date: "2026-11-11 07:00:00", agent: "-", has_agent: false, campaign: "Campanha Geral" }),
  ].map(enxugar);

  it("pega a tentativa mais cedo de cada pré-vendas por dia, incluindo as do discador", () => {
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", {}, 60);
    expect(p.primeiraPorPessoaDia).toEqual({
      "Marcus Ryquelme": { "2026-11-10": "08:47:05", "2026-11-11": "10:00:00" },
      "Vinicius Ferreira": { "2026-11-11": "08:30:00" },
    });
  });

  it("resume média, mediana, mais cedo e mais tarde, e ordena de quem começa mais cedo", () => {
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", {}, 60);
    const r = primeiraLigacaoPorPessoa(p.primeiraPorPessoaDia);
    expect(r.map((x) => x.nome)).toEqual(["Vinicius Ferreira", "Marcus Ryquelme"]);
    const marcus = r[1];
    expect(marcus.dias).toBe(2);
    expect(marcus.maisCedo).toBe(8 * 3600 + 47 * 60 + 5);
    expect(marcus.maisTarde).toBe(10 * 3600);
    expect(marcus.media).toBe(Math.round((8 * 3600 + 47 * 60 + 5 + 10 * 3600) / 2));
  });

  it("respeita o filtro de pré-vendas", () => {
    const p = agregar("vorp", ligs, "2026-11-10", "2026-11-11", { agentes: ["Vinicius Ferreira"] }, 60);
    expect(Object.keys(p.primeiraPorPessoaDia)).toEqual(["Vinicius Ferreira"]);
  });
});

describe("tempo logado por dia", () => {
  it("soma esperando e falando por pré-vendas e dia, sem o pós-ligação", async () => {
    const { tempoPorPessoaDia } = await import("./esforco-3c");
    const linhas = [
      { agenteId: 1, agente: "Marcus", dia: "2026-11-10", esperando: 1800, falando: 600, pos: 900 },
      { agenteId: 1, agente: "Marcus", dia: "2026-11-10", esperando: 1200, falando: 300, pos: 400 },
      { agenteId: 1, agente: "Marcus", dia: "2026-11-11", esperando: 100, falando: 0, pos: 50 },
      { agenteId: 2, agente: "Jorge", dia: "2026-11-10", esperando: 500, falando: 200, pos: 0 },
      { agenteId: 2, agente: "Jorge", dia: "2026-11-12", esperando: 0, falando: 0, pos: 300 },
      { agenteId: null, agente: null, dia: "2026-11-10", esperando: 999, falando: 999, pos: 0 },
    ];
    expect(tempoPorPessoaDia(linhas, null)).toEqual({
      Marcus: { "2026-11-10": { esperando: 3000, falando: 900, agendamentos: 0 }, "2026-11-11": { esperando: 100, falando: 0, agendamentos: 0 } },
      Jorge: { "2026-11-10": { esperando: 500, falando: 200, agendamentos: 0 } },
    });
    expect(Object.keys(tempoPorPessoaDia(linhas, new Set(["Jorge"])))).toEqual(["Jorge"]);
  });

  it("soma os agendamentos do Outbound de cada pré-vendas pelo usuário do Pipefácil", async () => {
    const { tempoPorPessoaDia, nomesDosAgentes, somarAgendamentos } = await import("./esforco-3c");
    const linhas = [
      { agenteId: 1, agente: "Marcus", dia: "2026-11-10", esperando: 1800, falando: 600, pos: 0 },
      { agenteId: 2, agente: "Jorge", dia: "2026-11-10", esperando: 500, falando: 200, pos: 0 },
    ];
    const funil = [
      { data: "2026-11-10", etapa: "pv:u1:reunioes_agendadas", quantidade: 2 },
      { data: "2026-11-10", etapa: "pv:u1:reunioes_realizadas", quantidade: 5 },
      { data: "2026-11-12", etapa: "pv:u2:reunioes_agendadas", quantidade: 1 },
      { data: "2026-11-10", etapa: "pv:u9:reunioes_agendadas", quantidade: 4 },
      { data: "2026-11-10", etapa: "reunioes_agendadas", quantidade: 7 },
    ];
    const r = somarAgendamentos(tempoPorPessoaDia(linhas, null), funil, { 1: "u1", 2: "u2" }, nomesDosAgentes(linhas), null);
    expect(r.Marcus["2026-11-10"]).toEqual({ esperando: 1800, falando: 600, agendamentos: 2 });
    expect(r.Jorge["2026-11-12"]).toEqual({ esperando: 0, falando: 0, agendamentos: 1 });
    const so = somarAgendamentos(tempoPorPessoaDia(linhas, new Set(["Marcus"])), funil, { 1: "u1", 2: "u2" }, nomesDosAgentes(linhas), new Set(["Marcus"]));
    expect(Object.keys(so)).toEqual(["Marcus"]);
  });

  it("divide o período em meses", async () => {
    const { mesesDoPeriodo } = await import("./esforco-3c");
    expect(mesesDoPeriodo("2026-11-01", "2026-12-04")).toEqual([
      ["2026-11-01", "2026-11-30"],
      ["2026-12-01", "2026-12-04"],
    ]);
    expect(mesesDoPeriodo("2026-12-15", "2027-02-10")).toEqual([
      ["2026-12-15", "2026-12-31"],
      ["2027-01-01", "2027-01-31"],
      ["2027-02-01", "2027-02-10"],
    ]);
  });
});
