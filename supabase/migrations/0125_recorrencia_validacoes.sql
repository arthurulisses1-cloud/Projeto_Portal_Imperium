-- Validação mensal da recorrência (2026-11-30): no fechamento, o Diretor confirma cliente por cliente se ele segue na
-- base e se a recorrência daquele mês é paga. A lista do mês é calculada na hora a partir das vendas; esta tabela guarda
-- só a decisão. Só o que está 'confirmada' entra na comissão, com os valores gravados no momento da confirmação.
-- A sincronização não escreve aqui. Pela API, só o Diretor; o portal lê no servidor para montar a tela de cada pessoa.
create table if not exists recorrencia_validacoes (
  id uuid primary key default gen_random_uuid(),
  negocio_id uuid not null references negocios(id) on delete cascade,
  -- Cliente da carteira (nome em minúsculas, sem espaços nas pontas).
  chave text not null,
  -- Mês da recorrência (sempre dia 1).
  mes date not null,
  -- 'saiu' = deixou a base: não volta nas listas seguintes (a menos que haja uma venda nova depois).
  status text not null check (status in ('confirmada', 'nao_recebida', 'saiu')),
  cliente text,
  base numeric not null default 0,
  -- [{ "profile_id": "...", "papel": "closer", "pct": 10, "valor": 50 }]
  valores jsonb not null default '[]'::jsonb,
  validado_por uuid references profiles(id),
  validado_em timestamptz not null default now(),
  unique (negocio_id, chave, mes)
);

alter table recorrencia_validacoes enable row level security;

drop policy if exists recorrencia_validacoes_diretor on recorrencia_validacoes;
create policy recorrencia_validacoes_diretor on recorrencia_validacoes for all using (is_director()) with check (is_director());

insert into schema_migrations (filename) values ('0125_recorrencia_validacoes.sql')
on conflict (filename) do nothing;
