-- Valor que falta receber de uma venda (2026-11-30): na auditoria, o Diretor registra quanto ainda vai entrar e quando.
-- A comissão do mês da venda fica sobre o que já tinha entrado (valor_na_venda), mesmo que o valor do negócio mude no
-- CRM depois; a comissão do restante só entra no mês em que o Diretor confirma o recebimento, com os valores gravados
-- na liberação. A sincronização não escreve aqui. Pela API, só o Diretor; o portal lê no servidor.
create table if not exists comissao_a_receber (
  venda_id uuid primary key references vendas(id) on delete cascade,
  negocio_id uuid not null references negocios(id) on delete cascade,
  cliente text,
  -- Recebido da venda quando o restante foi registrado.
  valor_na_venda numeric not null,
  -- Quanto ainda falta receber.
  valor numeric not null check (valor > 0),
  -- Meses sempre no dia 1. liberado_mes nulo = ainda aguardando o cliente pagar.
  mes_previsto date not null,
  liberado_mes date,
  liberado_em timestamptz,
  -- [{ "profile_id": "...", "papel": "closer", "pct": 8, "valor": 220 }]
  valores jsonb not null default '[]'::jsonb,
  atualizado_por uuid references profiles(id),
  atualizado_em timestamptz not null default now()
);

alter table comissao_a_receber enable row level security;

drop policy if exists comissao_a_receber_diretor on comissao_a_receber;
create policy comissao_a_receber_diretor on comissao_a_receber for all using (is_director()) with check (is_director());

insert into schema_migrations (filename) values ('0126_comissao_a_receber.sql')
on conflict (filename) do nothing;
