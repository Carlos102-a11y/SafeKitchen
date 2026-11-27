-- SafeKitchen | GHE Fases 3 a 6 | Integracao PGR, GHE, LTCAT e PPP
-- Migracao aditiva: colunas opcionais e uma tabela nova.

-- 1. PGR -> GHE
alter table public.pgr
  add column ghe_id bigint;

alter table public.pgr
  add constraint pgr_ghe_fkey
  foreign key (ghe_id, user_id)
  references public.ghes (id, user_id);

create index pgr_ghe_idx
  on public.pgr (ghe_id)
  where ghe_id is not null;

-- 2. Historico profissional -> GHE
alter table public.funcionario_historico
  add column ghe_id bigint;

alter table public.funcionario_historico
  add constraint funcionario_historico_ghe_fkey
  foreign key (ghe_id, user_id)
  references public.ghes (id, user_id);

create index funcionario_historico_ghe_idx
  on public.funcionario_historico (ghe_id)
  where ghe_id is not null;

-- 3. Revisoes de LTCAT: dados de apoio
alter table public.ltcat_revisoes
  add column temporalidade text not null default 'nao_informada',
  add column motivo_revisao text not null default '',
  add column art_rrt_numero text not null default '';

alter table public.ltcat_revisoes
  add constraint ltcat_revisoes_temporalidade_check
  check (temporalidade in ('nao_informada', 'contemporaneo', 'extemporaneo'));

-- 4. Avaliacoes por revisao x GHE x risco
create table public.ltcat_avaliacoes (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  revisao_id bigint not null,
  ghe_id bigint not null,
  pgr_id bigint,
  tipo_agente text not null,
  agente text not null default '',
  situacao_laudo text not null default 'nao_informada',
  tipo_avaliacao text not null default 'nao_informada',
  perfil_exposicao text not null default 'nao_informado',
  resultado text not null default '',
  unidade text not null default '',
  metodologia text not null default '',
  instrumentos text not null default '',
  medidas_coletivas text not null default '',
  epi_id bigint,
  epi_eficaz text not null default 'nao_informado',
  conclusao text not null default '',
  observacoes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint ltcat_avaliacoes_id_user_id_key unique (id, user_id),
  constraint ltcat_avaliacoes_tipo_agente_check
    check (tipo_agente in ('fisico', 'quimico', 'biologico')),
  constraint ltcat_avaliacoes_situacao_check
    check (situacao_laudo in ('nao_informada', 'agente_presente', 'ausencia_agente')),
  constraint ltcat_avaliacoes_avaliacao_check
    check (tipo_avaliacao in ('nao_informada', 'qualitativa', 'quantitativa')),
  constraint ltcat_avaliacoes_perfil_check
    check (perfil_exposicao in ('nao_informado', 'ocasional', 'intermitente', 'permanente')),
  constraint ltcat_avaliacoes_epi_eficaz_check
    check (epi_eficaz in ('nao_informado', 'sim', 'nao')),

  constraint ltcat_avaliacoes_revisao_fkey
    foreign key (revisao_id, user_id)
    references public.ltcat_revisoes (id, user_id),
  constraint ltcat_avaliacoes_ghe_fkey
    foreign key (ghe_id, user_id)
    references public.ghes (id, user_id),
  constraint ltcat_avaliacoes_pgr_fkey
    foreign key (pgr_id, user_id)
    references public.pgr (id, user_id)
    on delete set null (pgr_id),
  constraint ltcat_avaliacoes_epi_fkey
    foreign key (epi_id, user_id)
    references public.epis (id, user_id)
    on delete set null (epi_id)
);

create unique index ltcat_avaliacoes_pgr_key
  on public.ltcat_avaliacoes (revisao_id, ghe_id, pgr_id)
  where pgr_id is not null;

create unique index ltcat_avaliacoes_ausencia_key
  on public.ltcat_avaliacoes (revisao_id, ghe_id, tipo_agente)
  where situacao_laudo = 'ausencia_agente';

create index ltcat_avaliacoes_revisao_idx
  on public.ltcat_avaliacoes (revisao_id);

create index ltcat_avaliacoes_ghe_idx
  on public.ltcat_avaliacoes (ghe_id);

create trigger ltcat_avaliacoes_set_updated_at
  before update on public.ltcat_avaliacoes
  for each row execute function public.sk_set_updated_at();

alter table public.ltcat_avaliacoes enable row level security;

revoke all on table public.ltcat_avaliacoes from anon;
grant select, insert, update, delete on table public.ltcat_avaliacoes to authenticated;

create policy "LTCAT avaliacoes selecionar proprio usuario"
  on public.ltcat_avaliacoes for select to authenticated
  using ((select auth.uid()) = user_id);

-- Revisao validada (vigente), substituida ou arquivada fica travada:
-- insercao, edicao e exclusao so valem em revisao "em elaboracao" ou "pendente".
create policy "LTCAT avaliacoes inserir em revisao editavel"
  on public.ltcat_avaliacoes for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.ltcat_revisoes r
      where r.id = ltcat_avaliacoes.revisao_id
        and r.user_id = (select auth.uid())
        and r.situacao in ('em_elaboracao', 'pendente_revisao')
    )
  );

create policy "LTCAT avaliacoes atualizar em revisao editavel"
  on public.ltcat_avaliacoes for update to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.ltcat_revisoes r
      where r.id = ltcat_avaliacoes.revisao_id
        and r.user_id = (select auth.uid())
        and r.situacao in ('em_elaboracao', 'pendente_revisao')
    )
  )
  with check ((select auth.uid()) = user_id);

create policy "LTCAT avaliacoes excluir em revisao editavel"
  on public.ltcat_avaliacoes for delete to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.ltcat_revisoes r
      where r.id = ltcat_avaliacoes.revisao_id
        and r.user_id = (select auth.uid())
        and r.situacao in ('em_elaboracao', 'pendente_revisao')
    )
  );

-- 5. PPP: origem das condicoes ambientais
alter table public.ppp_exposicoes
  add column ghe_id bigint,
  add column ltcat_avaliacao_id bigint;

alter table public.ppp_exposicoes
  add constraint ppp_exposicoes_ghe_fkey
    foreign key (ghe_id, user_id)
    references public.ghes (id, user_id),
  add constraint ppp_exposicoes_avaliacao_fkey
    foreign key (ltcat_avaliacao_id, user_id)
    references public.ltcat_avaliacoes (id, user_id)
    on delete set null (ltcat_avaliacao_id);

create index ppp_exposicoes_avaliacao_idx
  on public.ppp_exposicoes (ltcat_avaliacao_id)
  where ltcat_avaliacao_id is not null;