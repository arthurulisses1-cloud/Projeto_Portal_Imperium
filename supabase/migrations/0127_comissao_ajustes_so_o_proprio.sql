-- Cada pessoa lê só o próprio ajuste de comissão; o Diretor lê todos (decisão do Diretor, 01/12/2026: ninguém além dele
-- vê a comissão dele). Antes, quem enxergava a venda lia pela API o ajuste de todos os participantes.
-- O motor de comissão passa a ler os ajustes no servidor, com o cliente de serviço: rode este arquivo só DEPOIS de o
-- portal com essa mudança estar publicado.
drop policy if exists comissao_ajustes_select on comissao_ajustes;
create policy comissao_ajustes_select on comissao_ajustes for select using (
  is_director() or profile_id = auth.uid()
);

insert into schema_migrations (filename) values ('0127_comissao_ajustes_so_o_proprio.sql')
on conflict (filename) do nothing;
