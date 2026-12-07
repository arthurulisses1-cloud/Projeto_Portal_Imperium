// Espelho dos leads do CRM (crm_deals): grava só o que mudou e apaga só o que sumiu. Regravar tudo a cada 15 minutos estourava o
// tempo da sincronização quando a base do Energy passou de 19 mil leads (07/12/2026).

type Linha = Record<string, unknown>;

const DATAS = new Set(["criado_em", "fechado_em"]);

function igual(campo: string, a: unknown, b: unknown): boolean {
  const x = a ?? null;
  const y = b ?? null;
  if (x === null || y === null) return x === y;
  // O banco devolve a data em outro formato ("+00:00" no lugar de "Z") e o número pode vir como texto.
  if (DATAS.has(campo)) return Date.parse(String(x)) === Date.parse(String(y));
  if (typeof x === "number" || typeof y === "number") return Number(x) === Number(y);
  if (Array.isArray(x) || Array.isArray(y) || typeof x === "object") return JSON.stringify(x) === JSON.stringify(y);
  return String(x) === String(y);
}

/** O que gravar (novo ou diferente) e o que apagar (saiu dos funis) no espelho (pura). `synced_at` não conta como diferença. */
export function diferencasDoEspelho(noBanco: Linha[], doCrm: Linha[]): { gravar: Linha[]; apagar: string[] } {
  const antes = new Map(noBanco.map((l) => [String(l.deal_id), l]));
  const vistos = new Set<string>();
  const gravar: Linha[] = [];
  for (const nova of doCrm) {
    const id = String(nova.deal_id);
    vistos.add(id);
    const velha = antes.get(id);
    if (!velha || Object.keys(nova).some((campo) => campo !== "synced_at" && !igual(campo, velha[campo], nova[campo]))) gravar.push(nova);
  }
  // Leitura vazia do CRM não apaga nada.
  const apagar = doCrm.length === 0 ? [] : Array.from(antes.keys()).filter((id) => !vistos.has(id));
  return { gravar, apagar };
}
