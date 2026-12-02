// Gera os PDFs do módulo "Arquitetura de Receita" da Imperium Academy.
// Fonte: content/academy/arquitetura-de-receita/*.cjs (um arquivo por aula/material). Saída: public/materiais-academy/arquitetura-de-receita/*.pdf
// e o seed SQL do módulo (supabase/migrations/0128_academy_arquitetura_de_receita.sql).
// Uso: node scripts/build-academy-receita.cjs   (precisa do Chrome ou do Edge instalado, para imprimir o HTML em PDF)
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawnSync } = require("child_process");

const RAIZ = path.resolve(__dirname, "..");
const ORIGEM = path.join(RAIZ, "content", "academy", "arquitetura-de-receita");
const SAIDA = path.join(RAIZ, "public", "materiais-academy", "arquitetura-de-receita");
const MIGRATION = path.join(RAIZ, "supabase", "migrations", "0128_academy_arquitetura_de_receita.sql");
const NAVEGADORES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
];

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** **negrito**, *itálico* e `código` dentro de um texto. */
const inline = (t) =>
  esc(t)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/`(.+?)`/g, "<code>$1</code>");

const CSS = `
@page { size: A4; margin: 18mm 16mm 18mm 16mm; }
* { box-sizing: border-box; }
body { font-family: Inter, "Segoe UI", Arial, sans-serif; color: #0f0f23; font-size: 10.5pt; line-height: 1.55; margin: 0; }
.capa { background: #0f0f23; color: #fff; padding: 22mm 16mm; margin: -18mm -16mm 8mm -16mm; page-break-after: avoid; }
.capa .nivel { color: #fe924c; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; font-size: 9pt; }
.capa h1 { font-size: 25pt; line-height: 1.12; margin: 6mm 0 3mm; font-weight: 800; }
.capa .sub { font-size: 12pt; color: #d8d8e6; margin: 0; }
.capa .meta { margin-top: 8mm; font-size: 9pt; color: #fe924c; border-top: 2px solid #fc5400; padding-top: 3mm; }
h2 { color: #fc5400; font-size: 15pt; margin: 8mm 0 2mm; page-break-after: avoid; }
h3 { font-size: 11.5pt; margin: 5mm 0 1mm; color: #1d3547; page-break-after: avoid; }
p { margin: 0 0 3mm; }
ul, ol { margin: 0 0 3mm 5mm; padding-left: 4mm; }
li { margin-bottom: 1.2mm; }
strong { color: #0f0f23; }
code { background: #f6f0e2; padding: 0 1.2mm; border-radius: 1mm; font-size: 9.5pt; }
table { border-collapse: collapse; width: 100%; margin: 2mm 0 4mm; font-size: 9.5pt; page-break-inside: avoid; }
th { background: #0f0f23; color: #fff; text-align: left; padding: 2mm; font-weight: 600; }
td { border-bottom: 1px solid #d9d2bf; padding: 1.8mm 2mm; vertical-align: top; }
tr:nth-child(even) td { background: #faf6ec; }
.destaque { background: #fff3ea; border-left: 1.5mm solid #fc5400; padding: 3mm 4mm; margin: 3mm 0 4mm; page-break-inside: avoid; }
.destaque .t { font-weight: 800; color: #cc310e; margin-bottom: 1mm; }
.formula { background: #0f0f23; color: #ffd9bd; font-family: Consolas, "Courier New", monospace; padding: 3mm 4mm; margin: 2mm 0 4mm; font-size: 10pt; white-space: pre-wrap; page-break-inside: avoid; }
.pratica { background: #f6f0e2; border: 1px solid #e0d5be; padding: 3mm 4mm; margin: 3mm 0 4mm; page-break-inside: avoid; }
.pratica .t { font-weight: 800; color: #1d3547; margin-bottom: 1mm; }
.objetivos { background: #f6f0e2; padding: 3mm 4mm; margin: 0 0 4mm; }
.objetivos .t { font-weight: 800; color: #fc5400; text-transform: uppercase; letter-spacing: .08em; font-size: 9pt; }
.exercicio { border: 2px solid #fc5400; padding: 3mm 4mm; margin: 5mm 0; page-break-inside: avoid; }
.exercicio .t { font-weight: 800; color: #fc5400; text-transform: uppercase; letter-spacing: .08em; font-size: 9pt; }
.rodape { margin-top: 8mm; border-top: 1px solid #d9d2bf; padding-top: 2mm; font-size: 8.5pt; color: #4a6274; }
.linhas td { height: 9mm; }
`;

function bloco(b) {
  if (b.p) return `<p>${inline(b.p)}</p>`;
  if (b.h3) return `<h3>${inline(b.h3)}</h3>`;
  if (b.ul) return `<ul>${b.ul.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`;
  if (b.ol) return `<ol>${b.ol.map((i) => `<li>${inline(i)}</li>`).join("")}</ol>`;
  if (b.formula) return `<div class="formula">${esc(b.formula)}</div>`;
  if (b.destaque) return `<div class="destaque"><div class="t">${inline(b.destaque.titulo)}</div>${inline(b.destaque.texto)}</div>`;
  if (b.pratica) {
    const itens = (b.pratica.itens ?? []).map((i) => `<li>${inline(i)}</li>`).join("");
    return `<div class="pratica"><div class="t">${inline(b.pratica.titulo ?? "Na prática: Vorp, Match, Finance, Energy e MedSales")}</div>${b.pratica.texto ? `<p>${inline(b.pratica.texto)}</p>` : ""}<ul>${itens}</ul></div>`;
  }
  if (b.tabela) {
    const cab = `<tr>${b.tabela.cab.map((c) => `<th>${inline(c)}</th>`).join("")}</tr>`;
    const linhas = b.tabela.linhas.map((l) => `<tr>${l.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("");
    return `<table>${cab}${linhas}</table>`;
  }
  if (b.formulario) {
    // Campos em branco para preencher à mão ou no computador: lista de rótulos com linha.
    const cab = `<tr>${b.formulario.cab.map((c) => `<th>${inline(c)}</th>`).join("")}</tr>`;
    const linhas = b.formulario.itens
      ? b.formulario.itens.map((it) => `<tr><td>${inline(it)}</td>${b.formulario.cab.slice(1).map(() => "<td></td>").join("")}</tr>`).join("")
      : Array.from({ length: b.formulario.linhas }, () => `<tr>${b.formulario.cab.map(() => "<td></td>").join("")}</tr>`).join("");
    return `<table class="linhas">${cab}${linhas}</table>`;
  }
  throw new Error("Bloco desconhecido: " + JSON.stringify(b).slice(0, 80));
}

function html(c) {
  const corpo = (c.secoes ?? []).map((s) => `<h2>${inline(s.h)}</h2>${(s.blocos ?? []).map(bloco).join("\n")}`).join("\n");
  const objetivos = c.objetivos ? `<div class="objetivos"><div class="t">Ao final você vai saber</div><ul>${c.objetivos.map((o) => `<li>${inline(o)}</li>`).join("")}</ul></div>` : "";
  const exercicio = c.exercicio
    ? `<div class="exercicio"><div class="t">Exercício · ${inline(c.exercicio.titulo)}</div><ol>${c.exercicio.passos.map((p) => `<li>${inline(p)}</li>`).join("")}</ol></div>`
    : "";
  const checklist = c.checklist ? `<h2>Checklist de domínio</h2><ul>${c.checklist.map((i) => `<li>☐ ${inline(i)}</li>`).join("")}</ul>` : "";
  const leituras = c.leituras ? `<h2>Para ir além</h2><ul>${c.leituras.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>` : "";
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(c.titulo)}</title><style>${CSS}</style></head><body>
<div class="capa"><div class="nivel">${esc(c.nivel)}</div><h1>${esc(c.titulo)}</h1><p class="sub">${esc(c.subtitulo ?? "")}</p><div class="meta">Imperium Academy · Arquitetura de Receita${c.duracao ? " · " + esc(c.duracao) : ""}</div></div>
${objetivos}${corpo}${exercicio}${checklist}${leituras}
<div class="rodape">Grupo Vorp · Imperium Academy · Módulo Arquitetura de Receita. Os números dos exemplos são ilustrativos; use os dados reais de cada negócio.</div>
</body></html>`;
}

function navegador() {
  const n = NAVEGADORES.find((p) => fs.existsSync(p));
  if (!n) throw new Error("Instale o Chrome ou o Edge para gerar os PDFs.");
  return n;
}

const sqlTexto = (t) => "'" + String(t).replace(/'/g, "''") + "'";

function main() {
  fs.mkdirSync(SAIDA, { recursive: true });
  const arquivos = fs.readdirSync(ORIGEM).filter((f) => /^\d.*\.cjs$/.test(f)).sort();
  const itens = [];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "academy-"));
  const exe = navegador();
  for (const f of arquivos) {
    const c = require(path.join(ORIGEM, f));
    const slug = f.replace(/\.cjs$/, "");
    const htmlPath = path.join(tmp, slug + ".html");
    fs.writeFileSync(htmlPath, html(c));
    const pdf = path.join(SAIDA, slug + ".pdf");
    const r = spawnSync(exe, ["--headless=new", "--disable-gpu", "--no-pdf-header-footer", `--print-to-pdf=${pdf}`, "file:///" + htmlPath.replace(/\\/g, "/")], { stdio: "pipe", timeout: 120000 });
    if (!fs.existsSync(pdf)) throw new Error("PDF não gerado: " + slug + " " + (r.stderr ?? ""));
    console.log("ok", slug, Math.round(fs.statSync(pdf).size / 1024) + " KB");
    itens.push({ slug, titulo: (c.ordemRotulo ? c.ordemRotulo + " · " : "") + c.titulo, resumo: c.resumo });
  }

  const linhas = itens.map((i, idx) => `    (${sqlTexto(i.titulo)}, ${sqlTexto(i.resumo)}, ${sqlTexto("/materiais-academy/arquitetura-de-receita/" + i.slug + ".pdf")}, ${(idx + 1) * 10})`).join(",\n");
  const sql = `-- Módulo "Arquitetura de Receita" da Imperium Academy: do zero ao avançado (fundamentos, GTM, VaaS, processo comercial, retenção,
-- estrutura e incentivos, dados e modelagem). Cada aula e cada material é um PDF em /public/materiais-academy/arquitetura-de-receita
-- (gerados por scripts/build-academy-receita.cjs a partir de content/academy/arquitetura-de-receita). Idempotente: roda de novo sem duplicar.

insert into academy_modulos (titulo, descricao, categoria, ordem, ativo, destaque, ranks_liberados)
select 'Arquitetura de Receita',
       'Do zero ao avançado: como desenhar, medir e escalar a máquina de receita (mercado, oferta, GTM, venda por valor, processo comercial, retenção, estrutura, incentivos, dados, modelagem e VaaS: vendas como serviço). 17 aulas e 6 materiais de apoio em PDF.',
       'receita', 5, true, true, null::app_rank[]
where not exists (select 1 from academy_modulos where titulo = 'Arquitetura de Receita');

insert into academy_modulo_itens (modulo_id, titulo, resumo, tipo, arquivo_url, ordem)
select m.id, v.titulo, v.resumo, 'arquivo', v.arquivo_url, v.ordem
from academy_modulos m
cross join (values
${linhas}
) as v(titulo, resumo, arquivo_url, ordem)
where m.titulo = 'Arquitetura de Receita'
  and not exists (select 1 from academy_modulo_itens i where i.modulo_id = m.id and i.titulo = v.titulo);

-- Capa do módulo (arquivo estático do projeto).
update academy_modulos set capa_url = '/materiais-academy/arquitetura-de-receita/capa.svg'
where titulo = 'Arquitetura de Receita' and capa_url is null;

insert into schema_migrations (filename) values ('0128_academy_arquitetura_de_receita.sql')
on conflict (filename) do nothing;
`;
  fs.writeFileSync(MIGRATION, sql);
  console.log("migration:", path.relative(RAIZ, MIGRATION), itens.length, "itens");
}

main();
