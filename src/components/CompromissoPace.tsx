import Card from "@/components/ui/Card";
import { CARGO_LABEL, type CargoNegocio } from "@/lib/negocios";
import { agruparPorDia, diaCumprido, streakKpis, type KpiLinha } from "@/lib/compromisso-kpis";
import type { KpiPace } from "@/lib/compromisso-pace";

const dataCurta = (iso: string) => `${iso.slice(8)}/${iso.slice(5, 7)}`;
const numero = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 0 });
const fmt = (v: number, unidade: KpiPace["unidade"], chave: string) => (unidade === "reais" ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : chave === "kwh_gerado" ? `${numero(v)} kWh` : numero(v));

/**
 * Compromisso do dia calculado pelo pace: nada para lançar. A meta de cada indicador é o que falta para estar no ritmo do mês; quem
 * está em dia vê a meta mínima do dia (não mostramos o saldo positivo acumulado).
 */
export default function CompromissoPace({ negocioNome, cargo, hoje, kpis, historico }: { negocioNome: string; cargo: string; hoje: string; kpis: KpiPace[]; historico: KpiLinha[] }) {
  const porDia = agruparPorDia(historico);
  const streak = streakKpis(new Map(porDia));
  const diasAnteriores = Array.from(porDia.entries()).filter(([d]) => d !== hoje).slice(0, 10);
  const cumpridos = kpis.filter((k) => k.meta > 0 && k.realizado >= k.meta).length;
  const comMeta = kpis.filter((k) => k.meta > 0).length;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-8">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-stone-500">
          {negocioNome} · {CARGO_LABEL[cargo as CargoNegocio] ?? cargo}
        </p>
        <h1 className="font-display text-2xl text-gold-bright">Compromisso do dia · {dataCurta(hoje)}</h1>
        <p className="mt-1 text-sm text-stone-400">
          Calculado sozinho pelo seu pace: a meta de cada indicador é o que falta para você estar no ritmo do mês. No ritmo, vale a meta mínima do dia. Não precisa lançar nada.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <span className="rounded border border-imperium-line bg-imperium-surface px-3 py-1 text-stone-300">
          Sequência: <strong className="text-gold-bright">{streak}</strong> dia(s) útil(eis)
        </span>
        <span className={`rounded border px-3 py-1 ${comMeta > 0 && cumpridos === comMeta ? "border-success/50 text-success-bright" : "border-imperium-line text-stone-400"}`}>
          Hoje: {comMeta > 0 && cumpridos === comMeta ? "cumprido" : `${cumpridos} de ${comMeta} indicadores`}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {kpis.map((k) => {
          const falta = Math.max(0, k.meta - k.realizado);
          const pct = k.meta > 0 ? Math.min(100, (k.realizado / k.meta) * 100) : 0;
          const batido = k.meta > 0 && k.realizado >= k.meta;
          return (
            <Card key={k.chave}>
              <p className="text-[10px] uppercase tracking-widest text-stone-500">{k.label}</p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className={`font-display text-3xl tabular-nums ${batido ? "text-success-bright" : "text-stone-100"}`}>{fmt(k.realizado, k.unidade, k.chave)}</span>
                <span className="text-sm text-stone-500">de {fmt(k.meta, k.unidade, k.chave)} hoje</span>
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-imperium-line">
                <div className={`h-full ${batido ? "bg-success" : "bg-gold"}`} style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-xs text-stone-400">
                {k.meta === 0
                  ? "Sem meta para hoje: este indicador é de poucas ocorrências no mês."
                  : `${batido ? "Meta de hoje batida." : falta > 0 ? `Faltam ${fmt(falta, k.unidade, k.chave)} para fechar o dia.` : ""}${k.atraso > 0 ? ` Você está ${fmt(k.atraso, k.unidade, k.chave)} atrás do pace do mês.` : " Meta mínima do dia."}`}
              </p>
            </Card>
          );
        })}
      </div>

      {diasAnteriores.length > 0 && (
        <Card>
          <p className="mb-3 text-[10px] uppercase tracking-widest text-stone-500">Últimos dias</p>
          <ul className="space-y-1 text-sm">
            {diasAnteriores.map(([dia, ls]) => (
              <li key={dia} className="flex flex-wrap items-center gap-x-3 text-stone-300">
                <span className="w-12 text-stone-500">{dataCurta(dia)}</span>
                <span className={diaCumprido(ls) ? "text-success-bright" : "text-wine-bright"}>{diaCumprido(ls) ? "Cumprido" : "Não cumprido"}</span>
                <span className="text-xs text-stone-500">{ls.map((l) => `${l.label} ${numero(l.realizado)}/${numero(l.meta)}`).join(" · ")}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </main>
  );
}
