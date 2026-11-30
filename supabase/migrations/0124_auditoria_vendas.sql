-- Auditoria de comissão (2026-11-30): as vendas que fogem da regra básica (recebido diferente da entrada e do contrato
-- inteiro, dados faltando etc.) são revisadas pelo Diretor em /auditoria-comissao. Os casos são calculados na hora; esta
-- tabela guarda só a revisão: a explicação, a decisão sobre a recorrência e os dados da venda no momento da revisão
-- (se mudarem no CRM, o caso volta a ficar pendente). A sincronização não escreve aqui. Estritamente do Diretor.
create table if not exists auditoria_vendas (
  venda_id uuid primary key references vendas(id) on delete cascade,
  resolvido boolean not null default false,
  nota text,
  -- nulo = o portal decide pela regra; 'gera' / 'nao_gera' = decisão do Diretor sobre a recorrência desta venda.
  recorrencia text check (recorrencia in ('gera', 'nao_gera')),
  -- Com 'gera': primeiro mês da recorrência (dia 1). Nulo = já vale.
  recorrencia_inicio date,
  dados jsonb,
  revisado_por uuid references profiles(id),
  revisado_em timestamptz not null default now()
);

alter table auditoria_vendas enable row level security;

drop policy if exists auditoria_vendas_diretor on auditoria_vendas;
create policy auditoria_vendas_diretor on auditoria_vendas for all using (is_director()) with check (is_director());

insert into schema_migrations (filename) values ('0124_auditoria_vendas.sql')
on conflict (filename) do nothing;
