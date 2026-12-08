import { describe, expect, it } from "vitest";
import { CRM_POR_NEGOCIO, TRESC_POR_NEGOCIO } from "./config";
import { calcularFunilUnico, calcularRealizadoCrm, contarPorDia, dataBR, detalharVisoes, ehMql, leadsDoRealizado, rankingPreVendas, vendasGanhas, type DealCrm, type EventoCrm } from "./realizado";
import { contarAlosConexoes, segundos } from "./tresc";
import { canalDoDeal, tipoDeContrato, valorDaImplantacao } from "./run";
import { aplicarLeads, aplicarRealizado, leadsPorQualificacao, montarFunisDaVisao, etapasIntegradas, funilUnicoDoNegocio, funisDoMes } from "../funil-negocio";
import { ganhosDoMes } from "../recebido-crm";

const cfg = CRM_POR_NEGOCIO.vorp;
const ST = {
  agendadaOut: "722cd95f-5518-4fcf-8229-3bb4aea55a7d",
  ganhoOut: "966ae249-0035-4120-ba6d-a3ff6db881ad",
  conectadoIn: "cmq9hpng3008r40mzimnpkyaq",
  realizadaVendas: "cmq9wwt8l024541npexvflx5e",
  propostaApresentada: "fdd8ac8c-c615-4cbd-8da7-86010918f646",
  ganhoVendas: "cmq9wwt8l024a41npns90puld",
  entradaOut: "badae364-589d-46ca-a54b-c4ef85780cd0",
};

function deal(p: Partial<DealCrm> & { deal_id: string }): DealCrm {
  return {
    canal: "outbound",
    faturamento: null,
    cargo: null,
    status: "open",
    stage_id: null,
    valor: 0,
    mrr: null,
    nome: null,
    empresa: null,
    produtos: null,
    responsavel_user_id: null,
    closer_user_id: null,
    sdr_user_id: null,
    criado_em: null,
    fechado_em: null,
    ...p,
  };
}
const ev = (deal_id: string, stage_id: string, ocorrido_em: string): EventoCrm => ({ deal_id, stage_id, ocorrido_em });
const total = (r: ReturnType<typeof calcularRealizadoCrm>, canal: string, etapa: string) =>
  r.filter((x) => x.canal === canal && x.etapa === etapa).reduce((s, x) => s + x.quantidade, 0);

describe("3C Plus", () => {
  it("alô = atendida com BDR; conexão = 60s ou mais falando com o BDR", () => {
    const r = contarAlosConexoes(
      [
        { call_date: "", agent: "A", has_agent: true, speaking_with_agent_time: "00:01:25" },
        { call_date: "", agent: "A", has_agent: true, speaking_with_agent_time: "00:00:59" },
        { call_date: "", agent: "-", has_agent: false, speaking_with_agent_time: "00:00:00" },
      ],
      60,
    );
    expect(r).toEqual({ alos: 2, conexoes: 1 });
    expect(segundos("01:00:01")).toBe(3601);
  });

  it("ligação manual que ninguém atendeu (Falha / Não Atendida) não é alô", () => {
    const r = contarAlosConexoes(
      [
        { call_date: "", agent: "A", has_agent: true, status_id: 8, speaking_with_agent_time: "00:00:00" },
        { call_date: "", agent: "A", has_agent: true, status_id: 5, speaking_with_agent_time: "00:00:00" },
        { call_date: "", agent: "A", has_agent: true, status_id: 7, speaking_with_agent_time: "00:00:03" },
        { call_date: "", agent: "A", has_agent: true, status_id: 4, speaking_with_agent_time: "00:01:10" },
      ],
      60,
    );
    expect(r).toEqual({ alos: 2, conexoes: 1 });
  });
});

describe("realizado do CRM", () => {
  it("conta no dia em que o lead chegou pela 1ª vez na etapa ou além (pulo de etapa também conta)", () => {
    const deals = [deal({ deal_id: "a", status: "won" })];
    const eventos = [
      ev("a", ST.entradaOut, "2026-11-09T21:40:24Z"),
      ev("a", ST.agendadaOut, "2026-11-09T21:50:33Z"),
      ev("a", ST.ganhoOut, "2026-11-11T13:50:32Z"),
      ev("a", ST.realizadaVendas, "2026-11-11T13:50:34Z"),
      ev("a", ST.ganhoVendas, "2026-11-20T15:00:00Z"), // pulou a proposta
    ];
    const r = calcularRealizadoCrm(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    expect(total(r, "outbound", "reunioes_agendadas")).toBe(1);
    expect(total(r, "outbound", "reunioes_realizadas")).toBe(1);
    expect(total(r, "outbound", "propostas")).toBe(1);
    expect(total(r, "outbound", "vendas")).toBe(1);
    expect(r.find((x) => x.etapa === "reunioes_realizadas")?.data).toBe("2026-11-11");
  });

  it("etapa alcançada em outro mês não conta de novo", () => {
    const deals = [deal({ deal_id: "b" })];
    const eventos = [ev("b", ST.agendadaOut, "2026-10-30T12:00:00Z"), ev("b", ST.ganhoOut, "2026-11-03T12:00:00Z")];
    const r = calcularRealizadoCrm(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    expect(total(r, "outbound", "reunioes_agendadas")).toBe(0);
    expect(total(r, "outbound", "reunioes_realizadas")).toBe(1);
  });

  it("inbound é o canal Tráfego Pago: leads, MQL e conectados", () => {
    const deals = [
      deal({ deal_id: "c", canal: "trafego", criado_em: "2026-11-05T13:00:00Z", faturamento: "entre_400_mil_e_1_milhao", cargo: "ceo_diretor_executivo" }),
      deal({ deal_id: "d", canal: "trafego", criado_em: "2026-11-05T13:00:00Z", faturamento: "entre_30_e_100_mil", cargo: "proprietario" }),
      deal({ deal_id: "e", canal: "social_selling", criado_em: "2026-11-05T13:00:00Z" }),
    ];
    const r = calcularRealizadoCrm(deals, [ev("c", ST.conectadoIn, "2026-11-06T13:00:00Z")], cfg, "2026-11-01", "2026-12-01");
    expect(total(r, "inbound", "leads")).toBe(2);
    expect(total(r, "inbound", "mql")).toBe(1);
    expect(total(r, "inbound", "conectados")).toBe(1);
    expect(r.some((x) => x.canal === "outbound")).toBe(false);
  });

  it("MQL: faturamento a partir de 100 mil e cargo de gerente para cima", () => {
    expect(ehMql({ faturamento: "entre_100_e_200_mil", cargo: "gerente" }, cfg)).toBe(true);
    expect(ehMql({ faturamento: "entre_100_e_200_mil", cargo: "supervisor" }, cfg)).toBe(false);
    expect(ehMql({ faturamento: "entre_30_e_100_mil", cargo: "socio" }, cfg)).toBe(false);
  });

  it("data no fuso de Brasília", () => {
    expect(dataBR("2026-11-12T01:30:00Z")).toBe("2026-11-11");
  });

  it("canal vazio: formulário/anúncio vira Tráfego Pago; o resto fica de fora", () => {
    expect(canalDoDeal({ properties: { canal_origem: "outbound" }, tags: [] })).toBe("outbound");
    expect(canalDoDeal({ properties: {}, tags: [{ name: "FORMS FACEBOOK" }] })).toBe("trafego");
    expect(canalDoDeal({ properties: {}, tags: [{ name: "MARKETING" }] })).toBeNull();
  });
});

describe("regras de correção da Acrópole (auditoria 16/11)", () => {
  const P4 = "cmq9wwt6u024441npj37o5f2y";
  const PROPOSTA_PENDENTE = "21f92e96-e550-4c9d-b3c8-5fda04341cf0";
  const PERDA_VENDAS = "cmq9wwt8l024b41npg4os2gru";
  const NO_SHOW_OUT = "7a9b0a1a-d5d5-44fb-91c8-2c13488df211";
  const evt = (deal_id: string, stage_id: string, ocorrido_em: string, tipo = "STAGE_CHANGED", pipeline_id: string | null = null): EventoCrm => ({
    deal_id,
    stage_id,
    ocorrido_em,
    tipo,
    pipeline_id,
  });

  it("proposta que volta para Proposta Pendente deixa de contar; se voltar para proposta, conta na volta", () => {
    const deals = [deal({ deal_id: "p1" }), deal({ deal_id: "p2" })];
    const r = calcularRealizadoCrm(
      deals,
      [
        evt("p1", ST.realizadaVendas, "2026-11-09T17:48:00Z"),
        evt("p1", ST.propostaApresentada, "2026-11-09T17:50:00Z"),
        evt("p1", PROPOSTA_PENDENTE, "2026-11-11T13:42:00Z"),
        evt("p2", ST.realizadaVendas, "2026-11-09T17:48:00Z"),
        evt("p2", ST.propostaApresentada, "2026-11-10T17:50:00Z"),
        evt("p2", PROPOSTA_PENDENTE, "2026-11-11T13:42:00Z"),
        evt("p2", ST.propostaApresentada, "2026-11-18T13:00:00Z"),
      ],
      cfg,
      "2026-11-01",
      "2026-12-01"
    );
    expect(total(r, "outbound", "propostas")).toBe(1);
    expect(r.find((x) => x.etapa === "propostas")?.data).toBe("2026-11-18");
    expect(total(r, "outbound", "reunioes_realizadas")).toBe(2);
  });

  it("perder depois da proposta não desfaz a proposta (Perda é neutra)", () => {
    const r = calcularRealizadoCrm(
      [deal({ deal_id: "p3" })],
      [evt("p3", ST.propostaApresentada, "2026-11-12T14:00:00Z"), evt("p3", PERDA_VENDAS, "2026-11-16T14:00:00Z")],
      cfg,
      "2026-11-01",
      "2026-12-01"
    );
    expect(total(r, "outbound", "propostas")).toBe(1);
  });

  it("realizada devolvida para No Show deixa de contar; o agendamento continua", () => {
    const r = calcularRealizadoCrm(
      [deal({ deal_id: "n1" })],
      [evt("n1", ST.agendadaOut, "2026-11-05T13:00:00Z"), evt("n1", ST.ganhoOut, "2026-11-06T13:00:00Z"), evt("n1", NO_SHOW_OUT, "2026-11-06T15:00:00Z")],
      cfg,
      "2026-11-01",
      "2026-12-01"
    );
    expect(total(r, "outbound", "reunioes_agendadas")).toBe(1);
    expect(total(r, "outbound", "reunioes_realizadas")).toBe(0);
  });

  it("lead criado direto no Funil de Vendas (WhatsApp) não conta reunião realizada pela criação", () => {
    const r = calcularRealizadoCrm(
      [deal({ deal_id: "w1" })],
      [
        evt("w1", ST.realizadaVendas, "2026-11-05T21:11:00Z", "DEAL_CREATED", P4),
        evt("w1", ST.agendadaOut, "2026-11-05T22:18:00Z"),
        evt("w1", ST.ganhoOut, "2026-11-06T19:17:00Z"),
      ],
      cfg,
      "2026-11-01",
      "2026-12-01"
    );
    expect(r.find((x) => x.etapa === "reunioes_agendadas")?.data).toBe("2026-11-05");
    expect(r.find((x) => x.etapa === "reunioes_realizadas")?.data).toBe("2026-11-06");
  });

  it("Galáticos: só voltar para Reunião Agendada ou No Show desfaz a realizada", () => {
    const ms = CRM_POR_NEGOCIO.matchsales;
    expect(ms.regressaoDesfaz).toBeFalsy();
    expect(ms.pipelinesSemNivelNaCriacao).toBeUndefined();
    const M = {
      agendadaOut: "7184f5de-b7d6-4271-8dee-b7fcf29cf93f",
      realizadaOut: "8e2ee4e7-e369-4d57-b9c7-26370d9d48d0",
      agendadaIn: "a4252513-8bce-41cd-9fe1-43af1d1cb12f",
      propostaIn: "d40dee61-af9a-459e-8220-0887456a4346",
      followUpIn: "44da3e0a-3f86-4e4a-8d1d-8c52c41db97e",
    };
    const contar = (eventos: EventoCrm[], canal: string) =>
      calcularRealizadoCrm([deal({ deal_id: "m1", canal })], eventos, ms, "2026-11-01", "2026-12-01").map((x) => x.etapa).sort();
    // Realizada marcada por engano e devolvida para Reunião Agendada um minuto depois: não conta.
    expect(
      contar([ev("m1", M.agendadaOut, "2026-11-07T12:20:00Z"), ev("m1", M.realizadaOut, "2026-11-13T13:06:00Z"), ev("m1", M.agendadaOut, "2026-11-13T13:07:00Z")], "outbound"),
    ).toEqual(["reunioes_agendadas"]);
    // Proposta que vai para Follow Up (acompanhamento depois da proposta) continua contando.
    expect(
      contar([ev("m1", M.agendadaIn, "2026-11-08T20:25:00Z"), ev("m1", M.propostaIn, "2026-11-09T18:18:00Z"), ev("m1", M.followUpIn, "2026-11-12T13:11:00Z")], "trafego"),
    ).toEqual(["conectados", "propostas", "reunioes_agendadas", "reunioes_realizadas"]);
  });

  it("Galáticos: lead perdido como Duplicado sai do funil (conta só o original)", () => {
    const ms = CRM_POR_NEGOCIO.matchsales;
    const conectados = "626eef2e-4d84-49ab-ac8b-4d59d1cea87b";
    const mql = { faturamento: "acima_de_500_mil", tamanho_time: "entre_2_e_5_vendedores", canal: "trafego", criado_em: "2026-11-07T13:00:00Z" };
    const deals = [deal({ deal_id: "orig", ...mql }), deal({ deal_id: "dup", ...mql, status: "lost", motivo_perda: "Duplicado" })];
    const eventos = [ev("orig", conectados, "2026-11-07T14:00:00Z"), ev("dup", conectados, "2026-11-07T14:00:00Z")];
    const r = calcularRealizadoCrm(deals, eventos, ms, "2026-11-01", "2026-12-01");
    expect(total(r, "inbound", "leads")).toBe(1);
    expect(total(r, "inbound", "mql")).toBe(1);
    expect(total(r, "inbound", "conectados")).toBe(1);
  });

  it("Galáticos: conexão marcada sem resposta (lista de novembro) não conta; resposta depois do corte conta", () => {
    const ms = CRM_POR_NEGOCIO.matchsales;
    const conectados = "626eef2e-4d84-49ab-ac8b-4d59d1cea87b";
    const agendada = "a4252513-8bce-41cd-9fe1-43af1d1cb12f";
    const anderson = "ee2d0495-6636-4764-98f9-ddc54fc5e10e"; // #15660, na lista
    const kennaldy = "7df98cb9-6e88-4776-909c-d0c70b4b99f7"; // #15605, na lista, com agendada
    const contar = (id: string, eventos: EventoCrm[]) =>
      calcularRealizadoCrm([deal({ deal_id: id, canal: "trafego", criado_em: "2026-11-15T13:00:00Z" })], eventos, ms, "2026-11-01", "2026-12-01").map((x) => x.etapa).sort();
    expect(ms.conexoesDesconsideradas?.leads).toHaveLength(25);
    // Movido à mão para Conectados em 20/11, sem resposta: não conta.
    expect(contar(anderson, [ev(anderson, conectados, "2026-11-20T14:20:00Z")])).toEqual(["leads"]);
    // Se responder depois do corte, a automação move de novo e conta.
    expect(contar(anderson, [ev(anderson, conectados, "2026-11-20T14:20:00Z"), ev(anderson, conectados, "2026-11-23T12:00:00Z")])).toEqual(["conectados", "leads"]);
    // A agendada segue contando (e leva a conexão junto, como em qualquer lead).
    expect(contar(kennaldy, [ev(kennaldy, agendada, "2026-11-18T12:48:00Z")])).toEqual(["conectados", "leads", "reunioes_agendadas"]);
    // Lead fora da lista: nada muda.
    expect(contar("outro", [ev("outro", conectados, "2026-11-20T14:20:00Z")])).toEqual(["conectados", "leads"]);
  });

  it("Galáticos: etapas novas do Inbound (20/11/2026)", () => {
    const ms = CRM_POR_NEGOCIO.matchsales;
    const I = {
      conectados: "626eef2e-4d84-49ab-ac8b-4d59d1cea87b",
      agendada: "a4252513-8bce-41cd-9fe1-43af1d1cb12f",
      noShow: "37711003-af90-4cc9-a846-9d7ccccd1ddc",
      realizada: "9ebbf333-bcad-4c07-9310-bc7a5c775e33",
      proposta: "d40dee61-af9a-459e-8220-0887456a4346",
      followUp: "86eb5f00-82e7-497e-ab9d-68c9b1f72cf9",
      negociacao: "424f1202-e824-46e5-8604-08ff31ea703d",
      futura: "6e54190d-9453-4b1b-b619-09f12b344a39",
    };
    const contar = (eventos: EventoCrm[]) =>
      calcularRealizadoCrm([deal({ deal_id: "i1", canal: "trafego" })], eventos, ms, "2026-11-01", "2026-12-01").map((x) => x.etapa).sort();
    // Reunião realizada sem proposta passa a contar.
    expect(contar([ev("i1", I.conectados, "2026-11-20T10:00:00Z"), ev("i1", I.agendada, "2026-11-20T11:00:00Z"), ev("i1", I.realizada, "2026-11-21T15:00:00Z")])).toEqual([
      "conectados",
      "reunioes_agendadas",
      "reunioes_realizadas",
    ]);
    // No Show conta só a agendada; realizada marcada por engano e devolvida para No Show deixa de contar.
    expect(contar([ev("i1", I.agendada, "2026-11-20T11:00:00Z"), ev("i1", I.noShow, "2026-11-21T15:00:00Z")])).toEqual(["conectados", "reunioes_agendadas"]);
    expect(contar([ev("i1", I.agendada, "2026-11-20T11:00:00Z"), ev("i1", I.realizada, "2026-11-21T15:00:00Z"), ev("i1", I.noShow, "2026-11-21T15:01:00Z")])).toEqual([
      "conectados",
      "reunioes_agendadas",
    ]);
    // Follow-Up e Em Negociação contam como proposta; Contratação Futura não conta nada.
    for (const etapa of [I.followUp, I.negociacao])
      expect(contar([ev("i1", I.agendada, "2026-11-20T11:00:00Z"), ev("i1", etapa, "2026-11-22T15:00:00Z")])).toContain("propostas");
    expect(contar([ev("i1", I.conectados, "2026-11-20T10:00:00Z"), ev("i1", I.futura, "2026-11-22T15:00:00Z")])).toEqual(["conectados"]);
  });

  it("Galáticos: Contratação Futura não conta etapa (vale o que o lead fez antes)", () => {
    const ms = CRM_POR_NEGOCIO.matchsales;
    const C = {
      conectado: "0de7c924-4532-4a78-9e6f-938676487b38",
      agendada: "7184f5de-b7d6-4271-8dee-b7fcf29cf93f",
      noShow: "576ef8ec-5359-4c03-b183-96f88b371bcd",
      proposta: "058201af-9ad4-4b43-adfb-145b820358eb",
      futura: "382bcdf9-310a-401f-bc9a-f4d4ab20efb4",
    };
    const contar = (eventos: EventoCrm[]) =>
      calcularRealizadoCrm([deal({ deal_id: "c1" })], eventos, ms, "2026-11-01", "2026-12-01").map((x) => x.etapa).sort();
    // Agendada → No Show → Contratação Futura: só a agendada.
    expect(contar([ev("c1", C.agendada, "2026-11-10T19:18:00Z"), ev("c1", C.noShow, "2026-11-12T13:44:00Z"), ev("c1", C.futura, "2026-11-12T13:44:00Z")])).toEqual(["reunioes_agendadas"]);
    // Conectado → Contratação Futura: nada no funil.
    expect(contar([ev("c1", C.conectado, "2026-11-11T11:45:00Z"), ev("c1", C.futura, "2026-11-17T21:35:00Z")])).toEqual([]);
    // Proposta apresentada que vai para Contratação Futura continua contando.
    expect(contar([ev("c1", C.agendada, "2026-11-05T12:00:00Z"), ev("c1", C.proposta, "2026-11-09T12:00:00Z"), ev("c1", C.futura, "2026-11-10T12:00:00Z")])).toEqual([
      "propostas",
      "reunioes_agendadas",
      "reunioes_realizadas",
    ]);
  });
});

describe("vendas a partir do Ganho", () => {
  it("só Ganho do funil de vendas, com canal da Acrópole; valor = antecipado", () => {
    const deals = [
      deal({ deal_id: "v1", status: "won", stage_id: ST.ganhoVendas, valor: 24000, mrr: 8000, closer_user_id: "u1", sdr_user_id: "u2", empresa: "ACME" }),
      deal({ deal_id: "v2", status: "won", stage_id: ST.ganhoOut }), // ganho de SDR, não é venda
      deal({ deal_id: "v3", status: "won", stage_id: ST.ganhoVendas, canal: "eventos" }),
    ];
    const v = vendasGanhas(deals, [ev("v1", ST.ganhoVendas, "2026-11-10T15:00:00Z")], cfg);
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ deal_id: "v1", data: "2026-11-10", canal: "outbound", valor: 24000, mrr: 8000, cliente: "ACME" });
  });

  it("a venda é do responsável no momento do Ganho, não do campo Closer (quem fez a call)", () => {
    const deals = [deal({ deal_id: "r1", status: "won", stage_id: ST.ganhoVendas, valor: 9000, closer_user_id: "mateus", responsavel_user_id: "atual" })];
    const eventos = [ev("r1", ST.ganhoVendas, "2026-11-20T15:00:00Z")];
    expect(vendasGanhas(deals, eventos, cfg, new Map([["r1", "jorge"]]))[0].closer_user_id).toBe("jorge");
    // sem histórico do Ganho: o responsável atual
    expect(vendasGanhas(deals, eventos, cfg)[0].closer_user_id).toBe("atual");
  });
});

describe("funil do dashboard", () => {
  it("preenche só as etapas integradas e zera as integradas sem registro", () => {
    const funis = aplicarRealizado(funisDoMes("vorp", 2026, 11), [{ canal: "outbound", etapa: "alos", quantidade: 143 }], etapasIntegradas("vorp"));
    const out = funis.find((f) => f.canal === "outbound")!;
    expect(out.etapas.find((e) => e.chave === "alos")!.realizado).toBe(143);
    expect(out.etapas.find((e) => e.chave === "tentativas")!.realizado).toBe(0);
    expect(out.etapas.find((e) => e.chave === "conexoes")!.realizado).toBe(0);
    const semIntegracao = aplicarRealizado(funisDoMes("vorp-finance", 2026, 12), [], etapasIntegradas("vorp-finance"));
    expect(semIntegracao[0].etapas[0].realizado).toBeNull();
  });
});

describe("Galáticos (MatchSales)", () => {
  const ms = CRM_POR_NEGOCIO.matchsales;
  const MS = {
    conectadoIn: "626eef2e-4d84-49ab-ac8b-4d59d1cea87b", // Atendimento Humano
    agendadaIn: "a4252513-8bce-41cd-9fe1-43af1d1cb12f",
    propostaIn: "d40dee61-af9a-459e-8220-0887456a4346",
    ganhoIn: "8c448cb1-7c1a-4244-bb64-690a70f453d0",
    atendimentoIa: "25051def-de7f-4b10-b90b-e4e49e0dc612",
    realizadaOut: "8e2ee4e7-e369-4d57-b9c7-26370d9d48d0",
    ganhoOut: "31aab8a9-79f7-4824-b229-4d1a4eac8319",
  };

  it("tem 3C e Pipefácil próprios e todas as etapas do funil integradas", () => {
    expect(TRESC_POR_NEGOCIO.matchsales.tokenEnv).toBe("TCP_API_TOKEN_MATCH");
    expect(ms.tokenEnv).toBe("PIPEFACIL_API_TOKEN_MATCH");
    const i = etapasIntegradas("matchsales");
    expect(i.has("outbound|alos")).toBe(true);
    expect(i.has("outbound|tentativas")).toBe(true);
    expect(i.has("inbound|mql")).toBe(true);
    expect(i.has("indicacao|vendas")).toBe(true);
  });

  it("MQL: faturamento a partir de 50 mil e mais de 2 vendedores (cargo não importa)", () => {
    expect(ehMql({ faturamento: "entre_50_e_100_mil", cargo: null, tamanho_time: "entre_2_e_5_vendedores" }, ms)).toBe(true);
    expect(ehMql({ faturamento: "acima_de_500_mil", cargo: "vendedor", tamanho_time: "mais_de_20_vendedores" }, ms)).toBe(true);
    expect(ehMql({ faturamento: "abaixo_de_50_mil", cargo: "dono_socio", tamanho_time: "mais_de_20_vendedores" }, ms)).toBe(false);
    expect(ehMql({ faturamento: "entre_100_e_150_mil", cargo: "dono_socio", tamanho_time: "ate_2_vendedores" }, ms)).toBe(false);
    expect(ehMql({ faturamento: "entre_100_e_150_mil", cargo: "dono_socio", tamanho_time: null }, ms)).toBe(false);
  });

  it("inbound só Tráfego Pago; Referidos só o canal Referido; Google, indicação de cliente e parceiros ficam fora dos funis", () => {
    const deals = [
      deal({ deal_id: "t", canal: "trafego", criado_em: "2026-11-05T13:00:00Z", faturamento: "entre_150_e_300_mil", tamanho_time: "entre_5_e_20_vendedores" }),
      deal({ deal_id: "g", canal: "google", criado_em: "2026-11-05T13:00:00Z" }),
      deal({ deal_id: "i", canal: "indicacao_cliente", criado_em: "2026-11-05T13:00:00Z" }),
      deal({ deal_id: "p", canal: "parceiros", criado_em: "2026-11-06T13:00:00Z" }),
      deal({ deal_id: "r", canal: "referido", criado_em: "2026-11-06T13:00:00Z" }),
    ];
    const eventos = [
      ev("t", MS.atendimentoIa, "2026-11-05T13:05:00Z"), // conversa com a IA não é conexão
      ev("t", MS.conectadoIn, "2026-11-06T13:00:00Z"),
      ev("t", MS.agendadaIn, "2026-11-07T13:00:00Z"),
      ev("t", MS.propostaIn, "2026-11-10T13:00:00Z"), // sem etapa de realizada: conta junto da proposta
    ];
    const r = calcularRealizadoCrm(deals, eventos, ms, "2026-11-01", "2026-12-01");
    expect(total(r, "inbound", "leads")).toBe(1);
    expect(total(r, "inbound", "mql")).toBe(1);
    expect(total(r, "inbound", "conectados")).toBe(1);
    expect(r.find((x) => x.canal === "inbound" && x.etapa === "conectados")?.data).toBe("2026-11-06");
    expect(total(r, "inbound", "reunioes_realizadas")).toBe(1);
    expect(total(r, "inbound", "propostas")).toBe(1);
    expect(total(r, "indicacao", "leads_indicados")).toBe(1); // só o Referido
  });

  it("Ganho do Inbound e do Outbound viram venda; closer = responsável", () => {
    const deals = [
      deal({ deal_id: "o", status: "won", stage_id: MS.ganhoOut, valor: 715, responsavel_user_id: "r1", produtos: ["plano_solo", "sdr_ia"] }),
      deal({ deal_id: "n", status: "won", stage_id: MS.ganhoIn, canal: "trafego", valor: 890 }),
      deal({ deal_id: "x", status: "won", stage_id: MS.ganhoIn, canal: "google", valor: 179 }),
    ];
    const v = vendasGanhas(deals, [ev("o", MS.ganhoOut, "2026-11-17T15:00:00Z"), ev("n", MS.ganhoIn, "2026-11-18T15:00:00Z")], ms);
    expect(v.map((x) => x.deal_id)).toEqual(["o", "n"]);
    expect(v[0]).toMatchObject({ canal: "outbound", valor: 715, mrr: null, closer_user_id: "r1", produto: "plano_solo, sdr_ia" });
    expect(v[1]).toMatchObject({ canal: "inbound", data: "2026-11-18" });
    expect(ms.inicioVendas).toBe("2026-11-01");
    expect(ms.campos.mrr).toBe("mrr_competencia");
  });
});

describe("Energy (funil Inside Sales do Pipefácil da Sunne)", () => {
  const en = CRM_POR_NEGOCIO["vorp-energy"];
  const funil = en.funilUnico!;
  const IS = {
    leads: "248cd46c-a2c0-45f8-a406-25a25533fa6a",
    conectados: "29f5f805-ad8d-4756-91c3-a00b7aa100ae",
    conta: "c0a372d4-96cc-4ca0-bced-46ffc7a0216e",
    reuniao: "cd9bbaf1-c75a-46b6-bd87-37c511edb788",
    ganho: "6ec9fb40-184f-442b-a0cb-5fc7f0b89bac",
    perda: "fafa2c0f-91d3-4d51-b1c8-30921cc90c12",
  };
  const soma = (r: ReturnType<typeof calcularFunilUnico>, etapa: string) =>
    r.filter((x) => x.etapa === etapa).reduce((s, x) => s + x.quantidade, 0);

  it("um funil só, com as etapas do Inside Sales na ordem do Pipefácil e sem meta", () => {
    const f = funilUnicoDoNegocio("vorp-energy")!;
    expect(f.titulo).toBe("Inside Sales");
    expect(f.etapas.map((e) => e.label)).toEqual([
      "Leads",
      "Leads Conectados",
      "Conta Coletada",
      "Reunião Realizada",
      "Aguardando Assinatura",
      "Validação Comercial",
      "Ganho",
    ]);
    expect(f.etapas.every((e) => e.meta === null && e.conversaoMeta === null)).toBe(true);
    expect(funilUnicoDoNegocio("vorp")).toBeNull();
  });

  it("todas as etapas do funil vêm da integração, e só elas", () => {
    const k = etapasIntegradas("vorp-energy");
    expect(Array.from(k).sort()).toEqual(funil.etapas.map((e) => `outbound|${e.chave}`).sort());
    const f = aplicarRealizado([funilUnicoDoNegocio("vorp-energy")!], [{ canal: "outbound", etapa: "is_leads", quantidade: 40 }], k);
    expect(f[0].etapas[0].realizado).toBe(40);
    expect(f[0].etapas[1].realizado).toBe(0);
  });

  it("lead conta na etapa e em todas as anteriores no dia em que chegou; Leads = criação; Perda não conta", () => {
    const deals = [
      deal({ deal_id: "a", criado_em: "2026-11-03T13:00:00Z" }),
      deal({ deal_id: "b", criado_em: "2026-11-04T13:00:00Z" }),
      deal({ deal_id: "c", criado_em: "2026-10-20T13:00:00Z" }),
    ];
    const eventos = [
      ev("a", IS.leads, "2026-11-03T13:00:00Z"),
      ev("a", IS.conectados, "2026-11-03T15:00:00Z"),
      ev("a", IS.reuniao, "2026-11-05T15:00:00Z"), // pulou Conta Coletada
      ev("a", IS.conta, "2026-11-06T15:00:00Z"), // voltou: não conta de novo
      ev("b", IS.perda, "2026-11-04T15:00:00Z"),
      ev("c", IS.ganho, "2026-11-10T15:00:00Z"), // criado em outubro, ganho em novembro
    ];
    const r = calcularFunilUnico(deals, eventos, funil, "2026-11-01", "2026-12-01");
    expect(soma(r, "is_leads")).toBe(2);
    expect(soma(r, "is_conectados")).toBe(2);
    expect(soma(r, "is_conta_coletada")).toBe(2);
    expect(soma(r, "is_reuniao_realizada")).toBe(2);
    expect(soma(r, "is_aguardando_assinatura")).toBe(1);
    expect(soma(r, "is_ganho")).toBe(1);
    expect(r.find((x) => x.etapa === "is_conta_coletada" && x.data === "2026-11-05")?.quantidade).toBe(1);
    expect(r.every((x) => x.canal === "outbound")).toBe(true);
  });

  it("perdido por conta inviável conta como conta subida, no dia da perda, sem contar duas vezes", () => {
    const perdido = (id: string, motivo: string) => deal({ deal_id: id, criado_em: "2026-11-03T13:00:00Z", status: "lost", fechado_em: "2026-11-10T15:00:00Z", motivo_perda: motivo });
    const deals = [
      perdido("a", "Baixa Renda"),
      perdido("b", "possui projeto solar"), // sem acento/caixa
      perdido("c", "Fora do perfil"), // outro motivo: não conta
      perdido("d", "Consumo baixo"), // já tinha passado pela conta
    ];
    const eventos = [ev("d", IS.conta, "2026-11-05T15:00:00Z"), ev("c", IS.perda, "2026-11-10T15:00:00Z")];
    const r = calcularFunilUnico(deals, eventos, funil, "2026-11-01", "2026-12-01");
    expect(soma(r, "is_conta_coletada")).toBe(3);
    expect(soma(r, "is_conectados")).toBe(3);
    expect(r.find((x) => x.etapa === "is_conta_coletada" && x.data === "2026-11-10")?.quantidade).toBe(2);
    expect(r.find((x) => x.etapa === "is_conta_coletada" && x.data === "2026-11-05")?.quantidade).toBe(1);
    expect(soma(r, "is_reuniao_realizada")).toBe(0);
  });

  it("chegada fora do intervalo não conta; data no fuso de Brasília", () => {
    const deals = [deal({ deal_id: "a", criado_em: "2026-12-01T02:00:00Z" })]; // 30/11 em Brasília
    const r = calcularFunilUnico(deals, [ev("a", IS.conectados, "2026-12-01T12:00:00Z")], funil, "2026-11-01", "2026-12-01");
    expect(r).toEqual([{ data: "2026-11-30", canal: "outbound", etapa: "is_leads", quantidade: 1 }]);
  });

  it("sincroniza à parte, desde novembro", () => {
    expect(en.syncSeparado).toBe(true);
    expect(en.inicioHistorico).toBe("2026-11-01T00:00:00-03:00");
  });

  it("Recebido pelos Ganhos do CRM: valor do Pipefácil no dia do fechamento; sem venda lançada", () => {
    expect(en.recebidoPeloCrm).toBe(true);
    expect(en.stagesGanhoVenda).toEqual([IS.ganho]);
    const linhas = [
      { deal_id: "g1", negocio_id: "n", status: "won", stage_id: IS.ganho, valor: 195.99, nome: "A", empresa: null, fechado_em: "2026-11-16T17:00:05Z" },
      { deal_id: "g2", negocio_id: "n", status: "won", stage_id: IS.ganho, valor: "150.47", nome: null, empresa: "B", fechado_em: "2026-12-01T02:00:00Z" }, // 30/11 em Brasília
      { deal_id: "g3", negocio_id: "n", status: "open", stage_id: IS.ganho, valor: 100, nome: null, empresa: null, fechado_em: null },
      { deal_id: "g4", negocio_id: "n", status: "won", stage_id: IS.conta, valor: 50, nome: null, empresa: null, fechado_em: "2026-11-16T17:00:05Z" },
      { deal_id: "g5", negocio_id: "n", status: "won", stage_id: IS.ganho, valor: 70, nome: null, empresa: null, fechado_em: "2026-10-31T12:00:00Z" },
    ];
    const g = ganhosDoMes(linhas, en.stagesGanhoVenda, "2026-11-01", "2026-12-01");
    expect(g).toEqual([
      { id: "g2", negocio_id: "n", data: "2026-11-30", valor: 150.47, cliente: "B", canal: "outbound" },
      { id: "g1", negocio_id: "n", data: "2026-11-16", valor: 195.99, cliente: "A", canal: "outbound" },
    ]);
    expect(vendasGanhas([deal({ deal_id: "g1", canal: null, status: "won", stage_id: IS.ganho, valor: 1, fechado_em: "2026-11-16T17:00:05Z" })], [], en)).toEqual([]);
  });
});

describe("lista de leads do dashboard", () => {
  it("a lista de cada etapa tem exatamente os leads que o número conta", () => {
    const deals = [deal({ deal_id: "a", nome: "ACME" }), deal({ deal_id: "b", nome: "Beta" }), deal({ deal_id: "c", nome: "Fora", canal: "network" })];
    const eventos = [
      ev("a", ST.agendadaOut, "2026-11-05T13:00:00Z"),
      ev("a", ST.ganhoOut, "2026-11-06T13:00:00Z"),
      ev("b", ST.agendadaOut, "2026-11-09T13:00:00Z"),
      ev("c", ST.agendadaOut, "2026-11-09T13:00:00Z"),
    ];
    const contagem = calcularRealizadoCrm(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    const lista = leadsDoRealizado(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    for (const etapa of ["reunioes_agendadas", "reunioes_realizadas"]) {
      expect(lista.filter((l) => l.canal === "outbound" && l.etapa === etapa).length).toBe(total(contagem, "outbound", etapa));
    }
    expect(lista.filter((l) => l.etapa === "reunioes_agendadas").map((l) => l.deal.nome)).toEqual(["ACME", "Beta"]);
    expect(leadsDoRealizado(deals, eventos, cfg, "2026-11-01", "2026-12-01", ["reunioes_realizadas"]).map((l) => l.deal.nome)).toEqual(["ACME"]);
  });

  it("coloca a lista na etapa certa do funil", () => {
    const funis = aplicarLeads(funisDoMes("vorp", 2026, 11), new Map([["outbound|reunioes_realizadas", [{ nome: "ACME", responsavel: "Jorge", preVendas: "Vinícius", data: "2026-11-06" }]]]));
    const out = funis.find((f) => f.canal === "outbound")!;
    expect(out.etapas.find((e) => e.chave === "reunioes_realizadas")?.leads?.[0].nome).toBe("ACME");
    expect(out.etapas.find((e) => e.chave === "reunioes_agendadas")?.leads).toBeUndefined();
  });
});

describe("lead falso", () => {
  it("perdido como 'Lead falso' sai do funil inteiro: Leads, MQL e etapas seguintes", () => {
    const fat = { faturamento: "acima_de_50_milhoes", cargo: "diretor", canal: "trafego", criado_em: "2026-11-08T13:00:00Z" };
    const deals = [
      deal({ deal_id: "f1", ...fat, status: "lost", motivo_perda: "lead falso" }),
      // lead falso que não é MQL também sai de Leads
      deal({ deal_id: "f2", canal: "trafego", criado_em: "2026-11-08T13:00:00Z", faturamento: "ate_30_mil", cargo: "outro", status: "lost", motivo_perda: "Lead Falso" }),
      deal({ deal_id: "ok", ...fat }),
      deal({ deal_id: "icp", ...fat, status: "lost", motivo_perda: "Fora do ICP" }),
    ];
    const eventos = [ev("f1", ST.conectadoIn, "2026-11-09T13:00:00Z"), ev("ok", ST.conectadoIn, "2026-11-09T13:00:00Z")];
    const r = calcularRealizadoCrm(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    expect(total(r, "inbound", "leads")).toBe(2);
    expect(total(r, "inbound", "mql")).toBe(2);
    expect(total(r, "inbound", "conectados")).toBe(1);
  });
});

describe("visões do funil", () => {
  const mqlOk = { faturamento: "entre_400_mil_e_1_milhao", cargo: "diretor" };
  const deals = [
    // MQL que entrou em outubro e agendou em novembro (o caso do Elias)
    deal({ deal_id: "out", canal: "trafego", criado_em: "2026-10-20T13:00:00Z", ...mqlOk }),
    // MQL de novembro que conectou
    deal({ deal_id: "nov", canal: "trafego", criado_em: "2026-11-05T13:00:00Z", ...mqlOk }),
    // não MQL de novembro que conectou
    deal({ deal_id: "fraco", canal: "trafego", criado_em: "2026-11-06T13:00:00Z", faturamento: "entre_30_e_100_mil", cargo: "proprietario" }),
    // lead falso com perfil de MQL
    deal({ deal_id: "falso", canal: "trafego", criado_em: "2026-11-07T13:00:00Z", ...mqlOk, status: "lost", motivo_perda: "Lead Falso" }),
    // outbound de outubro que agendou em novembro
    deal({ deal_id: "ob", canal: "outbound", criado_em: "2026-10-28T13:00:00Z" }),
  ];
  const eventos = [
    ev("out", "cmq9hpng3008t40mzafab69sq", "2026-11-04T12:00:00Z"),
    ev("nov", ST.conectadoIn, "2026-11-06T12:00:00Z"),
    ev("fraco", ST.conectadoIn, "2026-11-07T12:00:00Z"),
    ev("falso", ST.conectadoIn, "2026-11-08T12:00:00Z"),
    ev("ob", ST.agendadaOut, "2026-11-10T12:00:00Z"),
  ];
  const linhas = contarPorDia(detalharVisoes(deals, eventos, cfg, "2026-11-01", "2026-12-01"));
  const soma = (canal: string, etapa: string) => linhas.filter((l) => l.canal === canal && l.etapa === etapa).reduce((s, l) => s + l.quantidade, 0);

  it("a visão padrão é igual à contagem de sempre", () => {
    const base = calcularRealizadoCrm(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    for (const b of base) expect(soma(b.canal, b.etapa)).toBe(total(base, b.canal, b.etapa));
  });

  it("MQLs + Não MQLs = Funil completo, e o lead falso nunca é MQL", () => {
    for (const etapa of ["leads", "conectados", "reunioes_agendadas"]) {
      expect(soma("inbound", `mql:${etapa}`) + soma("inbound", `nao_mql:${etapa}`)).toBe(soma("inbound", etapa));
    }
    expect(soma("inbound", "mql:leads")).toBe(1); // só "nov" (out entrou em outubro; falso não é MQL)
    expect(soma("inbound", "nao_mql:leads")).toBe(1); // só fraco (lead falso sai de Leads)
    expect(soma("inbound", "mql:conectados")).toBe(2); // nov + out (agendar sem passar por Conectados conta a conexão)
  });

  it("Leads do mês: lead de outubro que agenda em novembro conta só em Todos os leads", () => {
    expect(soma("inbound", "reunioes_agendadas")).toBe(1);
    expect(soma("inbound", "mes:reunioes_agendadas")).toBe(0);
    expect(soma("outbound", "reunioes_agendadas")).toBe(1);
    expect(soma("outbound", "mes:reunioes_agendadas")).toBe(0);
    for (const l of linhas.filter((x) => x.etapa.startsWith("mes:"))) {
      expect(l.quantidade).toBeLessThanOrEqual(soma(l.canal, l.etapa.replace("mes:", "")));
    }
  });

  it("funil MQL começa nos leads MQL com a meta do MQL; Não MQL fica sem meta; alôs não mudam", () => {
    const base = funisDoMes("vorp", 2026, 11);
    const integ = etapasIntegradas("vorp");
    const x = [...linhas, { data: "2026-11-04", canal: "outbound" as const, etapa: "alos", quantidade: 50 }];
    const inMql = montarFunisDaVisao(base, x, integ, new Map(), "todos", "mql").find((f) => f.canal === "inbound")!;
    const metaMql = base.find((f) => f.canal === "inbound")!.etapas.find((e) => e.chave === "mql")!.meta;
    expect(inMql.etapas.map((e) => e.chave)).not.toContain("mql");
    expect(inMql.etapas[0]).toMatchObject({ label: "Leads MQL", meta: metaMql, realizado: 1 });
    const inNao = montarFunisDaVisao(base, x, integ, new Map(), "todos", "nao_mql").find((f) => f.canal === "inbound")!;
    expect(inNao.etapas.every((e) => e.meta === null)).toBe(true);
    expect(inNao.etapas[0].realizado).toBe(1); // só "fraco": o lead falso sai de Leads
    const outMes = montarFunisDaVisao(base, x, integ, new Map(), "mes", "mql").find((f) => f.canal === "outbound")!;
    expect(outMes.etapas.find((e) => e.chave === "alos")!.realizado).toBe(50);
    expect(outMes.etapas.find((e) => e.chave === "reunioes_agendadas")!.realizado).toBe(0);
    expect(leadsPorQualificacao(x, "todos")).toEqual({ completo: 2, mql: 1, nao_mql: 1 });
  });
});

describe("ranking de pré-vendas", () => {
  it("credita agendada e realizada a quem era o responsável no momento do agendamento, do maior para o menor", () => {
    const deals = [
      deal({ deal_id: "a", nome: "ACME", responsavel_user_id: "jorge", sdr_user_id: "vini" }),
      deal({ deal_id: "b", nome: "Beta", responsavel_user_id: "ryq" }),
      deal({ deal_id: "c", nome: "Gama", responsavel_user_id: "jorge", sdr_user_id: "vini", criado_em: "2026-10-01T12:00:00Z" }),
    ];
    const eventos = [
      ev("a", ST.agendadaOut, "2026-11-05T13:00:00Z"),
      ev("a", ST.ganhoOut, "2026-11-06T13:00:00Z"),
      ev("b", ST.agendadaOut, "2026-11-07T13:00:00Z"),
      ev("c", ST.agendadaOut, "2026-11-08T13:00:00Z"), // lead de outubro: conta igual (todos os leads)
    ];
    // no agendamento, "a" e "c" eram do Vinícius; depois o Ganho passou "a" para o closer (Jorge)
    const resp = new Map<string, [string, string][]>([
      ["a", [["2026-11-05T13:00:00Z", "vini"], ["2026-11-06T13:00:01Z", "jorge"]]],
      ["b", [["2026-11-07T13:00:00Z", "ryq"]]],
      ["c", [["2026-11-08T13:00:00Z", "vini"]]],
    ]);
    const itens = leadsDoRealizado(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    const r = rankingPreVendas(itens, eventos, cfg, resp);
    expect(r.reunioes_agendadas.map((p) => [p.pessoa, p.leads.length])).toEqual([["vini", 2], ["ryq", 1]]);
    expect(r.reunioes_realizadas.map((p) => [p.pessoa, p.leads.map((l) => l.nome)])).toEqual([["vini", ["ACME"]]]);
  });

  it("leva a Origem do lead (ex.: lead antigo de tráfego no Outbound) para a lista do hover", () => {
    const deals = [deal({ deal_id: "t", nome: "Da base", origem: "trafego" }), deal({ deal_id: "f", nome: "Fria" })];
    const eventos = [ev("t", ST.agendadaOut, "2026-11-05T13:00:00Z"), ev("f", ST.agendadaOut, "2026-11-05T14:00:00Z")];
    const itens = leadsDoRealizado(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    const leads = rankingPreVendas(itens, eventos, cfg, new Map()).reunioes_agendadas.flatMap((p) => p.leads);
    expect(leads.map((l) => [l.nome, l.origem])).toEqual([["Da base", "trafego"], ["Fria", null]]);
    // a origem não muda o canal: os dois contam no Outbound
    expect(itens.every((i) => i.canal === "outbound")).toBe(true);
  });
});

describe("venda desfeita", () => {
  it("lead ganho e depois perdido (ou reaberto) não conta como venda no funil", () => {
    const eventos = [ev("w", ST.ganhoVendas, "2026-11-06T13:00:00Z"), ev("l", ST.ganhoVendas, "2026-11-06T13:00:00Z")];
    const r = calcularRealizadoCrm([deal({ deal_id: "w", status: "won" }), deal({ deal_id: "l", status: "lost" })], eventos, cfg, "2026-11-01", "2026-12-01");
    expect(total(r, "outbound", "vendas")).toBe(1);
    expect(total(r, "outbound", "propostas")).toBe(2); // a proposta e a reunião aconteceram
  });
});

describe("vendas de canais alternativos", () => {
  it("Ganho de canal fora dos funis vira venda 'alternativo' com o canal do CRM; sem canal não vira venda", () => {
    const deals = [
      deal({ deal_id: "ss", canal: "network", status: "won", stage_id: ST.ganhoVendas, valor: 5000 }),
      deal({ deal_id: "ref", canal: "referido", status: "won", stage_id: ST.ganhoVendas, valor: 3000 }),
      deal({ deal_id: "nada", canal: null, status: "won", stage_id: ST.ganhoVendas, valor: 1000 }),
    ];
    const eventos = deals.map((d) => ev(d.deal_id, ST.ganhoVendas, "2026-11-10T15:00:00Z"));
    const v = vendasGanhas(deals, eventos, cfg);
    expect(v.map((x) => [x.deal_id, x.canal, x.canal_origem])).toEqual([
      ["ss", "alternativo", "network"],
      ["ref", "indicacao", null],
    ]);
    // no funil, o canal alternativo não conta
    const r = calcularRealizadoCrm(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    expect(r.some((x) => x.etapa === "vendas" && x.canal !== "indicacao")).toBe(false);
  });
});

describe("Social Selling na Acrópole", () => {
  it("venda de Social Selling só entra se o closer que fez a call for do comercial", () => {
    const JORGE = "efaa951d-455a-4148-ba3a-fa3b5f4bafd9";
    const deals = [
      deal({ deal_id: "com", canal: "social_selling", status: "won", stage_id: ST.ganhoVendas, valor: 5000, closer_user_id: JORGE }),
      deal({ deal_id: "fora", canal: "social_selling", status: "won", stage_id: ST.ganhoVendas, valor: 4000, closer_user_id: "outra-pessoa" }),
      deal({ deal_id: "rede", canal: "network", status: "won", stage_id: ST.ganhoVendas, valor: 3000, closer_user_id: "outra-pessoa" }),
    ];
    const eventos = deals.map((d) => ev(d.deal_id, ST.ganhoVendas, "2026-11-10T15:00:00Z"));
    expect(vendasGanhas(deals, eventos, cfg).map((v) => v.deal_id)).toEqual(["com", "rede"]); // a regra é só do Social Selling
  });
});

describe("funil por pré-vendas", () => {
  it("credita cada etapa a quem levou o lead e a soma das pessoas bate com o time", async () => {
    const { creditarPessoas, chaveVisao } = await import("./realizado");
    const deals = [
      deal({ deal_id: "a", nome: "ACME", responsavel_user_id: "jorge", sdr_user_id: "vini" }),
      deal({ deal_id: "b", nome: "Beta", responsavel_user_id: "ryq" }),
      deal({ deal_id: "i", canal: "trafego", criado_em: "2026-11-03T12:00:00Z", responsavel_user_id: "jorge", faturamento: "entre_400_mil_e_1_milhao", cargo: "diretor" }),
    ];
    const eventos = [
      ev("a", ST.agendadaOut, "2026-11-05T13:00:00Z"),
      ev("a", ST.ganhoOut, "2026-11-06T13:00:00Z"),
      ev("b", ST.agendadaOut, "2026-11-07T13:00:00Z"),
      ev("i", ST.conectadoIn, "2026-11-04T13:00:00Z"),
    ];
    // no agendamento "a" era do Vinícius; no Ganho passou para o Jorge (closer)
    const resp = new Map<string, [string, string][]>([
      ["a", [["2026-11-05T13:00:00Z", "vini"], ["2026-11-06T13:00:01Z", "jorge"]]],
      ["b", [["2026-11-07T13:00:00Z", "ryq"]]],
      ["i", [["2026-11-03T12:00:00Z", "jorge"]]],
    ]);
    const visoes = detalharVisoes(deals, eventos, cfg, "2026-11-01", "2026-12-01");
    const pv = creditarPessoas(visoes, eventos, cfg, resp);
    const soma = (k: string) => pv.filter((x) => x.etapa === k).length;
    expect(soma(chaveVisao("reunioes_agendadas", "outbound", "todos", "completo", "vini"))).toBe(1);
    expect(soma(chaveVisao("reunioes_realizadas", "outbound", "todos", "completo", "vini"))).toBe(1); // realizada vai para quem agendou
    expect(soma(chaveVisao("reunioes_realizadas", "outbound", "todos", "completo", "jorge"))).toBe(0);
    expect(soma(chaveVisao("reunioes_agendadas", "outbound", "todos", "completo", "ryq"))).toBe(1);
    expect(soma(chaveVisao("leads", "inbound", "todos", "completo", "jorge"))).toBe(1);
    expect(soma(chaveVisao("conectados", "inbound", "todos", "mql", "jorge"))).toBe(1);
    // para cada visão sem pessoa, a soma das pessoas é igual ao time
    for (const k of Array.from(new Set(visoes.map((v) => v.etapa)))) {
      const time = visoes.filter((v) => v.etapa === k).length;
      const pessoas = pv.filter((x) => x.etapa.endsWith(`:${k}`) && x.etapa.split(":").length === k.split(":").length + 2).length;
      expect(pessoas).toBe(time);
    }
  });
});

describe("3C por pré-vendas", () => {
  it("alôs e conexões de cada pessoa pelo de-para do agente; quem não ligou aparece com zero", async () => {
    const { contarPorPessoa, contarAlosConexoes } = await import("./tresc");
    const l = (agent_id: number | null, tempo: string, status_id = 7) => ({ call_date: "2026-11-10 10:00:00", has_agent: agent_id !== null, agent_id, agent: "x", status_id, speaking_with_agent_time: tempo });
    const ligs = [l(1, "00:01:10"), l(1, "00:00:10"), l(2, "00:02:00"), l(null, "00:00:00", 9), l(3, "00:01:30")];
    const r = contarPorPessoa(ligs, 60, { 1: "marcus", 2: "vini", 9: "ninguem" });
    expect(Object.fromEntries(r)).toEqual({ marcus: { alos: 2, conexoes: 1 }, vini: { alos: 1, conexoes: 1 }, ninguem: { alos: 0, conexoes: 0 } });
    // o agente 3 (sem de-para) fica só no total
    expect(contarAlosConexoes(ligs, 60)).toEqual({ alos: 4, conexoes: 3 });
  });

  it("tentativas: toda ligação discada, por pessoa pela campanha (começo do nome, sem acento)", async () => {
    const { tentativasPorPessoa, pessoaDaCampanha } = await import("./tresc");
    const l = (campaign: string | null, has_agent = false) => ({ call_date: "2026-11-10 10:00:00", has_agent, agent: "-", agent_id: null, status_id: 9, speaking_with_agent_time: "00:00:00", campaign });
    const camp = TRESC_POR_NEGOCIO.vorp.campanhas!;
    expect(pessoaDaCampanha("Jorge Abudi - Eventos", camp)).toBe(camp["Jorge Abudi"]);
    expect(pessoaDaCampanha("Vinícius Ferreira", camp)).toBe(camp["Vinicius Ferreira"]);
    expect(pessoaDaCampanha("Outra campanha", camp)).toBeNull();
    const r = tentativasPorPessoa([l("Jorge Abudi"), l("Jorge Abudi - Rastreamento"), l("Marcus Ryquelme", true), l("Outra"), l(null)], camp);
    expect(r.get(camp["Jorge Abudi"])).toBe(2);
    expect(r.get(camp["Marcus Ryquelme"])).toBe(1);
    expect(r.get(camp["Vinicius Ferreira"])).toBe(0);
    expect(Object.keys(TRESC_POR_NEGOCIO.matchsales.campanhas!)).toEqual(["Fernando", "Leonardo", "Matheus", "Nicolas"]);
  });
});

describe("valorDaImplantacao", () => {
  it("lê o campo configurado ou o primeiro com 'implanta' no nome", () => {
    expect(valorDaImplantacao({ valor_da_implantacao: 2500 })).toBe(2500);
    expect(valorDaImplantacao({ valor_implantacao: "R$ 2.500,50" })).toBe(2500.5);
    expect(valorDaImplantacao({ implementacao: 1000 })).toBe(1000);
    expect(valorDaImplantacao({ mrr_competencia: 600, outro: 1 })).toBeNull();
    expect(valorDaImplantacao({ x_setup: 100, impl: 3 }, "x_setup")).toBe(100);
    expect(valorDaImplantacao({ valor_implantacao: "" })).toBeNull();
  });
});

describe("cards de valor (vendido e follow)", () => {
  it("follow = abertos no Funil de Vendas por temperatura; vendido = vendas do mês; os dois com quem agendou", async () => {
    const { montarFollow } = await import("./realizado");
    const FV = "cmq9wwt6u024441npj37o5f2y";
    const c = { ...cfg, follow: { pipelineId: FV, campoTemperatura: "temperatura" } };
    const deals = [
      deal({ deal_id: "q", nome: "Quente SA", pipeline_id: FV, status: "open", valor: 22000, temperatura: "quente", responsavel_user_id: "jorge" }),
      deal({ deal_id: "s", nome: "Sem temp", pipeline_id: FV, status: "open", valor: 5000, responsavel_user_id: "jorge" }),
      deal({ deal_id: "p", nome: "Perdido", pipeline_id: FV, status: "lost", valor: 9000, temperatura: "frio" }),
      deal({ deal_id: "o", nome: "No Outbound", pipeline_id: "outro", status: "open", valor: 1000, temperatura: "morno" }),
      deal({ deal_id: "w", nome: "Ganho", pipeline_id: FV, status: "won", valor: 7000, stage_id: ST.ganhoVendas }),
      deal({ deal_id: "r", nome: "Referido", canal: "referido", pipeline_id: FV, status: "open", valor: 3000, temperatura: "morno" }),
      deal({ deal_id: "a", nome: "Alternativo", canal: "social_selling", pipeline_id: FV, status: "open", valor: 8000, temperatura: "quente" }),
    ];
    const eventos = [ev("q", ST.agendadaOut, "2026-11-05T13:00:00Z"), ev("w", ST.agendadaOut, "2026-11-03T13:00:00Z"), ev("w", ST.ganhoVendas, "2026-11-10T13:00:00Z")];
    const resp = new Map<string, [string, string][]>([["q", [["2026-11-05T13:00:00Z", "vini"]]], ["w", [["2026-11-03T13:00:00Z", "ryq"]]]]);
    const itens = leadsDoRealizado(deals, eventos, c, "2026-11-01", "2026-12-01");
    const f = montarFollow(deals, eventos, c, resp, itens);
    expect(f.abertos.map((a) => [a.nome, a.valor, a.temperatura, a.pessoa])).toEqual([
      ["Quente SA", 22000, "quente", "vini"],
      ["Sem temp", 5000, null, "jorge"],
      ["Referido", 3000, "morno", null],
    ]);
    // Referidos entram no canal deles; canal alternativo fica de fora
    expect(f.abertos.find((a) => a.nome === "Referido")?.canal).toBe("indicacao");
    expect(f.vendas["2026-11"].map((v) => [v.nome, v.valor, v.pessoa, v.data])).toEqual([["Ganho", 7000, "ryq", "2026-11-10"]]);
  });
});

describe("tipoDeContrato", () => {
  it("lê o campo configurado ou o primeiro com 'tipo' e 'contrato' no nome", () => {
    expect(tipoDeContrato({ tipo_de_contrato: "Semestral" })).toBe("Semestral");
    expect(tipoDeContrato({ tipo_contrato: ["Anual"] })).toBe("Anual");
    expect(tipoDeContrato({ canal_origem: "x" })).toBeNull();
    expect(tipoDeContrato({ qualquer: "Mensal" }, "qualquer")).toBe("Mensal");
  });
});

describe("pré-vendas da venda = co-responsável (Acrópole)", () => {
  // Bamex: agendada em setembro por quem saiu do CRM (sem histórico), ganha por Bruno com Jorge de co-responsável.
  const bamex = deal({ deal_id: "bx", canal: "trafego", status: "won", stage_id: ST.ganhoVendas, valor: 23200, responsavel_user_id: "bruno", co_responsavel_user_id: "jorge", fechado_em: "2026-11-30T21:54:29Z" });
  const eventos = [ev("bx", ST.ganhoVendas, "2026-11-30T21:54:29Z")];

  it("a venda leva o co-responsável como pré-vendas (vendas do portal, ranking, funil por pré-vendas e cards)", async () => {
    const { creditarPessoas, montarFollow } = await import("./realizado");
    expect(vendasGanhas([bamex], eventos, cfg)[0].sdr_user_id).toBe("jorge");
    const itens = leadsDoRealizado([bamex], eventos, cfg, "2026-11-01", "2026-12-01");
    expect(rankingPreVendas(itens, eventos, cfg, new Map()).vendas.map((p) => p.pessoa)).toEqual(["jorge"]);
    const pv = creditarPessoas(itens, eventos, cfg, new Map()).map((x) => x.etapa);
    expect(pv.filter((e) => e.endsWith(":vendas"))).toEqual(["pv:jorge:vendas"]);
    expect(pv).toContain("pv:bruno:reunioes_realizadas"); // as etapas de antes da venda seguem com quem agendou
    expect(montarFollow([bamex], eventos, cfg, new Map(), itens).vendas["2026-11"][0].pessoa).toBe("jorge");
  });

  it("sem co-responsável (ou com ele igual ao dono), segue quem agendou / o campo pré-vendas", () => {
    const sozinho = { ...bamex, co_responsavel_user_id: null, sdr_user_id: "marcus" };
    expect(vendasGanhas([sozinho], eventos, cfg)[0].sdr_user_id).toBe("marcus");
    const mesmo = { ...bamex, co_responsavel_user_id: "bruno", sdr_user_id: null };
    expect(vendasGanhas([mesmo], eventos, cfg)[0].sdr_user_id).toBeNull();
    const itens = leadsDoRealizado([mesmo], eventos, cfg, "2026-11-01", "2026-12-01");
    expect(rankingPreVendas(itens, eventos, cfg, new Map()).vendas.map((p) => p.pessoa)).toEqual(["bruno"]);
  });

  it("agendadas e realizadas continuam com quem agendou; negócio sem a regra não muda (Galáticos: co-responsável é dupla)", () => {
    const itens = leadsDoRealizado([bamex], eventos, cfg, "2026-11-01", "2026-12-01");
    expect(rankingPreVendas(itens, eventos, cfg, new Map()).reunioes_realizadas.map((p) => p.pessoa)).toEqual(["bruno"]);
    const semRegra = { ...cfg, coResponsavelPreVendasNaVenda: false };
    expect(vendasGanhas([bamex], eventos, semRegra)[0].sdr_user_id).toBeNull();
    expect(CRM_POR_NEGOCIO.matchsales.coResponsavelPreVendasNaVenda).toBeUndefined();
  });
});

describe("conexão só no total do time (exceção por lead)", () => {
  it("a conexão do lead da lista não vai para nenhum pré-vendas; as outras etapas e os outros leads seguem a regra", async () => {
    const { creditarPessoas } = await import("./realizado");
    const id = "4327cb99-2aaf-472e-8818-8f512941bfa8";
    const d = deal({ deal_id: id, canal: "eventos", responsavel_user_id: "ex", sdr_user_id: "ex", criado_em: "2026-09-23T17:41:01Z" });
    const outro = deal({ deal_id: "o", canal: "eventos", responsavel_user_id: "ana", criado_em: "2026-09-23T17:41:01Z" });
    const conectado = "5c57fc8e-816e-413a-927d-07a4ecedd076";
    const eventos = [ev(id, conectado, "2026-11-05T17:25:29Z"), ev("o", conectado, "2026-11-05T17:25:29Z")];
    const itens = leadsDoRealizado([d, outro], eventos, cfg, "2026-11-01", "2026-12-01");
    expect(itens.filter((x) => x.etapa === "conectados")).toHaveLength(2); // o total do time não muda
    expect(creditarPessoas(itens, eventos, cfg, new Map()).map((x) => x.etapa)).toEqual(["pv:ana:conectados"]);
  });
});

describe("distribuição do lead do Tráfego (janela de 2 h)", () => {
  it("o lead vai para quem ficou com ele depois da distribuição; redistribuição dias depois não muda", async () => {
    const { creditarPessoas } = await import("./realizado");
    const criado = "2026-11-30T11:24:23Z";
    const grupo = deal({ deal_id: "g", canal: "trafego", responsavel_user_id: "vinicius", criado_em: criado });
    const velho = deal({ deal_id: "v", canal: "trafego", responsavel_user_id: "marcus", criado_em: "2026-11-04T17:30:00Z" });
    const resp = new Map<string, [string, string][]>([
      // nasce com o dono automático, passa pelo Diretor (automação) e o vendedor do grupo assume em 24 min
      ["g", [[criado, "cmpgx8bdr03563vmso99j5sz8"], ["2026-11-30T11:24:25Z", "diretor"], ["2026-11-30T11:48:52Z", "vinicius"]]],
      // nasce com o Jorge e é redistribuído 20 dias depois
      ["v", [["2026-11-04T17:30:00Z", "jorge"], ["2026-11-25T13:50:00Z", "marcus"]]],
    ]);
    const itens = leadsDoRealizado([grupo, velho], [], cfg, "2026-11-01", "2026-12-01");
    const pv = creditarPessoas(itens, [], cfg, resp).map((x) => x.etapa);
    expect(pv).toContain("pv:vinicius:leads");
    expect(pv).toContain("pv:jorge:leads");
    expect(pv.filter((e) => e.startsWith("pv:diretor") || e.startsWith("pv:marcus"))).toEqual([]);
  });
});
