-- SafeKitchen | GHE Fase 2 | Cadastro de Grupos Homogeneos de Exposicao
-- Migracao aditiva: cria somente a tabela ghes.

create table public.ghes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  codigo text not null,
  nome text not null,
  setor text not null default '',
  estabelecimento text not null default '',
  descricao_ambiente text not null default '',
  descricao_atividades text not null default '',
  situacao text not null default 'ativo',
  observacoes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ghes_id_user_id_key unique (id, user_id),
  constraint ghes_codigo_check check (btrim(codigo) <> ''),
  constraint ghes_nome_check check (btrim(nome) <> ''),
  constraint ghes_situacao_check check (situacao in ('ativo', 'arquivado'))
);

create unique index ghes_user_codigo_key
  on public.ghes (user_id, lower(btrim(codigo)));

create index ghes_user_situacao_idx
  on public.ghes (user_id, situacao);

create trigger ghes_set_updated_at
  before update on public.ghes
  for each row execute function public.sk_set_updated_at();

alter table public.ghes enable row level security;

revoke all on table public.ghes from anon;
grant select, insert, update, delete on table public.ghes to authenticated;

create policy "GHEs selecionar proprio usuario"
  on public.ghes for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "GHEs inserir proprio usuario"
  on public.ghes for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "GHEs atualizar proprio usuario"
  on public.ghes for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "GHEs excluir proprio usuario"
  on public.ghes for delete to authenticated
  using ((select auth.uid()) = user_id);