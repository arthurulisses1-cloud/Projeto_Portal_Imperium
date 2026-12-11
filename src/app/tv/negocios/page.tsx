import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buscarNegociosVisiveis } from "@/lib/negocios";
import { hojeBR } from "@/lib/data-br";
import { buscarConsolidadoVista, buscarQuadroVista, buscarResumoVista, NEGOCIOS_DA_VISTA, type ConsolidadoVista, type QuadroVista, type ResumoVista } from "@/lib/gestao-vista";
import QuadrosVista from "./QuadrosVista";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

// Gestão à vista por negócio (pedido do Diretor, 02/12/2026): uma tela por negócio com o compromisso do dia de cada pessoa,
// a produção do mês e os tops. Sem sidebar (como /tv); abre numa aba logada, em tela cheia. Alterna os negócios sozinha;
// ?negocio=<slug> fixa um deles. Diretor e analistas (cada analista só nos negócios que enxerga).
export default async function GestaoVistaPage(props: { searchParams: Promise<{ negocio?: string }> }) {
  const searchParams = await props.searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: perfil } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (perfil?.role !== "diretor" && perfil?.role !== "analista") redirect("/");

  const visiveis = new Set((await buscarNegociosVisiveis(supabase, user.id, perfil.role)).map((n) => n.slug));
  const pedido = searchParams.negocio;
  const slugs = NEGOCIOS_DA_VISTA.filter((s) => visiveis.has(s) && (!pedido || s === pedido));
  if (pedido === "resumo" || pedido === "compromisso") slugs.length = 0;
  const hoje = hojeBR();
  const ctx = { ano: Number(hoje.slice(0, 4)), mes: Number(hoje.slice(5, 7)), hoje };

  const admin = createAdminClient();
  const quadros: QuadroVista[] = [];
  const falhas: string[] = [];
  for (const slug of slugs) {
    try {
      const q = await buscarQuadroVista(admin, slug, ctx);
      if (q) quadros.push(q);
    } catch (e) {
      console.error(`Gestão à vista (${slug}) falhou:`, e);
      falhas.push(slug);
    }
  }
  // Última tela: cada negócio contra a meta (só o Diretor vê os números da empresa toda).
  let resumo: ResumoVista | null = null;
  if (perfil.role === "diretor" && (!pedido || pedido === "resumo")) {
    try {
      resumo = await buscarResumoVista(admin, ctx);
    } catch (e) {
      console.error("Gestão à vista (resumo) falhou:", e);
      falhas.push("resumo");
    }
  }
  // Última tela de todas: o compromisso do dia de cada negócio, prometido x cumprido.
  const slugsDoCompromisso = NEGOCIOS_DA_VISTA.filter((s) => visiveis.has(s));
  let consolidado: ConsolidadoVista[] | null = null;
  if (!pedido || pedido === "compromisso") {
    try {
      consolidado = await buscarConsolidadoVista(admin, slugsDoCompromisso, hoje);
    } catch (e) {
      console.error("Gestão à vista (compromisso consolidado) falhou:", e);
      falhas.push("compromisso");
    }
  }
  const soResumo = pedido === "resumo";
  const soCompromisso = pedido === "compromisso";
  return (
    <QuadrosVista
      quadros={soResumo || soCompromisso ? [] : quadros}
      resumo={soCompromisso ? null : resumo}
      consolidado={consolidado}
      falhas={falhas}
      hoje={hoje}
      fixo={!!pedido && (slugs.length === 1 || soResumo || soCompromisso)}
    />
  );
}
