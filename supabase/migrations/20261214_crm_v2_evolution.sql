-- ============================================================================
-- MaschTech CRM v2 — Migração Segura e Idempotente
-- Entidades novas: companies, interactions, tasks, accounts,
--                  migration_runs, migration_review_queue
-- Extensões não destrutivas em: leads, projects, clients_recurring,
--                               support_tickets, proposals
-- ============================================================================

create extension if not exists "pgcrypto";

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Funções auxiliares determinísticas de normalização para fusão segura
create or replace function public.norm_company_name(input text)
returns text
language sql
immutable
as $$
  select trim(
    regexp_replace(
      lower(
        translate(
          coalesce(input, ''),
          'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇç',
          'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCc'
        )
      ),
      '[^a-z0-9]+',
      ' ',
      'g'
    )
  );
$$;

create or replace function public.norm_phone_digits(input text)
returns text
language sql
immutable
as $$
  select case
    when length(regexp_replace(coalesce(input, ''), '[^0-9]', '', 'g')) >= 12
         and left(regexp_replace(coalesce(input, ''), '[^0-9]', '', 'g'), 2) = '55'
    then substr(regexp_replace(coalesce(input, ''), '[^0-9]', '', 'g'), 3)
    else regexp_replace(coalesce(input, ''), '[^0-9]', '', 'g')
  end;
$$;

-- ============================================================================
-- 1. TABELA CENTRAL: companies (Empresa única — Prospect e Cliente)
-- ============================================================================
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  legacy_lead_id uuid unique,
  name text not null,
  niche text not null default 'Comércio',
  contact_name text not null default '',
  whatsapp text,
  instagram_url text,
  website_url text,
  has_website boolean not null default false,
  origin text not null default 'outro'
    check (origin in ('indicacao', 'instagram', 'google', 'presencial', 'outro')),
  stage text not null default 'mapeado'
    check (stage in ('mapeado', 'abordado', 'reuniao_demo', 'proposta_enviada', 'fechado', 'perdido')),
  pain_points text[] not null default '{}',
  setup_value numeric(12,2) not null default 0,
  monthly_value numeric(12,2) not null default 0,
  next_followup_date date,
  next_action text,
  loss_reason text,
  notes text,
  notes_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_companies_stage on public.companies(stage);
create index if not exists idx_companies_followup on public.companies(next_followup_date);
create index if not exists idx_companies_norm_name on public.companies (public.norm_company_name(name));

drop trigger if exists set_companies_updated_at on public.companies;
create trigger set_companies_updated_at
  before update on public.companies
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 2. TABELA: interactions (Histórico de Contatos & Linha do Tempo)
-- ============================================================================
create table if not exists public.interactions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  type text not null default 'whatsapp'
    check (type in ('whatsapp', 'ligacao', 'reuniao', 'email', 'nota', 'mudanca_etapa', 'proposta', 'pagamento', 'chamado')),
  summary text not null,
  next_action text,
  next_action_date date,
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_interactions_company_id on public.interactions(company_id);
create index if not exists idx_interactions_occurred_at on public.interactions(occurred_at desc);

-- ============================================================================
-- 3. EXTENSÕES NÃO DESTRUTIVAS NAS TABELAS EXISTENTES
-- ============================================================================

-- 3.1 leads
alter table public.leads
  add column if not exists company_id uuid references public.companies(id) on delete set null,
  add column if not exists next_action text,
  add column if not exists origin text default 'outro',
  add column if not exists has_website boolean default false,
  add column if not exists loss_reason text;

create index if not exists idx_leads_company_id on public.leads(company_id);

-- 3.2 projects (suporta os 6 serviços do Cardápio + status de execução + prioridade + pagamento setup)
alter table public.projects
  add column if not exists company_id uuid references public.companies(id) on delete set null,
  add column if not exists service_id uuid references public.service_catalog(id) on delete set null,
  add column if not exists priority text not null default 'media',
  add column if not exists setup_payment_status text not null default 'pendente';

alter table public.projects drop constraint if exists projects_project_type_check;
alter table public.projects drop constraint if exists projects_status_check;
alter table public.projects
  add constraint projects_status_check
  check (status in ('nao_iniciado', 'em_producao', 'aguardando_cliente', 'em_revisao', 'entregue', 'concluido', 'pausado'));
alter table public.projects drop constraint if exists projects_priority_check;
alter table public.projects
  add constraint projects_priority_check
  check (priority in ('alta', 'media', 'baixa'));
alter table public.projects drop constraint if exists projects_setup_payment_status_check;
alter table public.projects
  add constraint projects_setup_payment_status_check
  check (setup_payment_status in ('pendente', 'parcial_50', 'pago'));

create index if not exists idx_projects_company_id on public.projects(company_id);

-- 3.3 clients_recurring
alter table public.clients_recurring
  add column if not exists company_id uuid references public.companies(id) on delete set null,
  add column if not exists plan_status text not null default 'ativo',
  add column if not exists sla_hours integer not null default 24,
  add column if not exists start_date date default current_date;

alter table public.clients_recurring drop constraint if exists clients_recurring_plan_status_check;
alter table public.clients_recurring
  add constraint clients_recurring_plan_status_check
  check (plan_status in ('ativo', 'pausado', 'cancelado'));

create index if not exists idx_clients_recurring_company_id on public.clients_recurring(company_id);

-- 3.4 support_tickets
alter table public.support_tickets
  add column if not exists company_id uuid references public.companies(id) on delete set null,
  add column if not exists sla_hours integer not null default 24;

create index if not exists idx_support_tickets_company_id on public.support_tickets(company_id);

-- 3.5 proposals
alter table public.proposals
  add column if not exists company_id uuid references public.companies(id) on delete set null,
  add column if not exists sent_at timestamptz,
  add column if not exists decided_at timestamptz;

alter table public.proposals drop constraint if exists proposals_status_check;
alter table public.proposals
  add constraint proposals_status_check
  check (status in ('rascunho', 'enviada', 'aprovada', 'recusada', 'expirada'));

create index if not exists idx_proposals_company_id on public.proposals(company_id);

-- ============================================================================
-- 4. TABELA: tasks (Tarefas estilo ClickUp enxuto)
-- ============================================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'a_fazer'
    check (status in ('a_fazer', 'em_andamento', 'aguardando', 'concluida')),
  priority text not null default 'media'
    check (priority in ('alta', 'media', 'baixa')),
  due_date date,
  due_time text,
  estimate_minutes integer,
  tags text[] not null default '{}',
  checklist jsonb not null default '[]'::jsonb,
  company_id uuid references public.companies(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  recurrence text not null default 'nenhuma'
    check (recurrence in ('nenhuma', 'diaria', 'semanal', 'mensal')),
  history jsonb not null default '[]'::jsonb,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tasks_status on public.tasks(status);
create index if not exists idx_tasks_due_date on public.tasks(due_date);
create index if not exists idx_tasks_company_id on public.tasks(company_id);
create index if not exists idx_tasks_project_id on public.tasks(project_id);

drop trigger if exists set_tasks_updated_at on public.tasks;
create trigger set_tasks_updated_at
  before update on public.tasks
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. TABELA: accounts (Contas do mês — A Pagar e A Receber)
-- ============================================================================
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('pagar', 'receber')),
  description text not null,
  category text not null default 'Outros',
  amount numeric(12,2) not null default 0,
  due_date date not null,
  status text not null default 'pendente' check (status in ('pendente', 'pago')),
  paid_at timestamptz,
  recurrence text not null default 'unica' check (recurrence in ('unica', 'mensal', 'anual')),
  company_id uuid references public.companies(id) on delete set null,
  recurring_id uuid references public.clients_recurring(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  fixed_cost_id uuid references public.fixed_costs(id) on delete set null,
  reference_month text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_accounts_due_date on public.accounts(due_date);
create index if not exists idx_accounts_type_status on public.accounts(type, status);
create index if not exists idx_accounts_company_id on public.accounts(company_id);
create index if not exists idx_accounts_ref_month on public.accounts(reference_month);
create unique index if not exists uq_accounts_recurring_month
  on public.accounts(recurring_id, reference_month)
  where recurring_id is not null and reference_month is not null;
create unique index if not exists uq_accounts_fixed_cost_month
  on public.accounts(fixed_cost_id, reference_month)
  where fixed_cost_id is not null and reference_month is not null;

drop trigger if exists set_accounts_updated_at on public.accounts;
create trigger set_accounts_updated_at
  before update on public.accounts
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 6. TABELAS DE AUDITORIA DA MIGRAÇÃO (Relatório e Revisão de Duplicados)
-- ============================================================================
create table if not exists public.migration_runs (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  leads_migrated integer not null default 0,
  recurring_merged integer not null default 0,
  recurring_created integer not null default 0,
  projects_linked integer not null default 0,
  proposals_linked integer not null default 0,
  tickets_linked integer not null default 0,
  pending_reviews integer not null default 0,
  executed_at timestamptz not null default now()
);

create table if not exists public.migration_review_queue (
  id uuid primary key default gen_random_uuid(),
  source_table text not null,
  source_id uuid not null,
  source_name text not null,
  candidate_company_id uuid references public.companies(id) on delete set null,
  candidate_company_name text,
  reason text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create unique index if not exists uq_migration_review_source
  on public.migration_review_queue(source_table, source_id);

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) ESTRITO PARA TODAS AS NOVAS TABELAS
-- ============================================================================
alter table public.companies enable row level security;
alter table public.interactions enable row level security;
alter table public.tasks enable row level security;
alter table public.accounts enable row level security;
alter table public.migration_runs enable row level security;
alter table public.migration_review_queue enable row level security;

revoke all on public.companies from anon;
revoke all on public.interactions from anon;
revoke all on public.tasks from anon;
revoke all on public.accounts from anon;
revoke all on public.migration_runs from anon;
revoke all on public.migration_review_queue from anon;

drop policy if exists "Authenticated full access to companies" on public.companies;
create policy "Authenticated full access to companies"
  on public.companies for all to authenticated
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to interactions" on public.interactions;
create policy "Authenticated full access to interactions"
  on public.interactions for all to authenticated
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to tasks" on public.tasks;
create policy "Authenticated full access to tasks"
  on public.tasks for all to authenticated
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to accounts" on public.accounts;
create policy "Authenticated full access to accounts"
  on public.accounts for all to authenticated
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to migration_runs" on public.migration_runs;
create policy "Authenticated full access to migration_runs"
  on public.migration_runs for all to authenticated
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to migration_review_queue" on public.migration_review_queue;
create policy "Authenticated full access to migration_review_queue"
  on public.migration_review_queue for all to authenticated
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ============================================================================
-- 8. MIGRAÇÃO SEGURA DE DADOS EXISTENTES (SEM PERDER NENHUM REGISTRO)
-- ============================================================================
do $$
declare
  rec record;
  v_company_id uuid;
  v_match_count integer;
  v_candidate_id uuid;
  v_candidate_name text;
  v_note jsonb;
  v_leads_migrated integer := 0;
  v_recurring_merged integer := 0;
  v_recurring_created integer := 0;
  v_projects_linked integer := 0;
  v_proposals_linked integer := 0;
  v_tickets_linked integer := 0;
  v_pending_reviews integer := 0;
begin
  -- A) Migrar todos os leads existentes para companies
  for rec in
    select * from public.leads where company_id is null
  loop
    insert into public.companies (
      legacy_lead_id, name, niche, contact_name, whatsapp, instagram_url, website_url,
      has_website, origin, stage, pain_points, setup_value, monthly_value,
      next_followup_date, next_action, loss_reason, notes_history, created_at, updated_at
    )
    values (
      rec.id,
      rec.company_name,
      coalesce(rec.niche, 'Comércio'),
      coalesce(rec.decision_maker, ''),
      rec.phone,
      rec.instagram_url,
      rec.website_url,
      coalesce(rec.has_website, (rec.website_url is not null and trim(rec.website_url) <> '')),
      coalesce(rec.origin, 'outro'),
      rec.stage,
      coalesce(rec.pain_points, '{}'),
      coalesce(rec.setup_value, 0),
      coalesce(rec.monthly_value, 0),
      rec.next_followup_date,
      rec.next_action,
      rec.loss_reason,
      coalesce(rec.notes_history, '[]'::jsonb),
      rec.created_at,
      rec.updated_at
    )
    on conflict (legacy_lead_id) do update set updated_at = excluded.updated_at
    returning id into v_company_id;

    update public.leads set company_id = v_company_id where id = rec.id;
    v_leads_migrated := v_leads_migrated + 1;

    -- Importar anotações legadas como interações (tipo 'nota')
    if jsonb_typeof(rec.notes_history) = 'array' then
      for v_note in select * from jsonb_array_elements(rec.notes_history)
      loop
        if coalesce(v_note->>'content', '') <> '' then
          insert into public.interactions (company_id, type, summary, occurred_at)
          values (
            v_company_id,
            'nota',
            v_note->>'content',
            coalesce((v_note->>'created_at')::timestamptz, rec.created_at)
          );
        end if;
      end loop;
    end if;
  end loop;

  -- B) Vincular ou criar Empresa para cada cliente recorrente (sem apagar nada)
  for rec in
    select * from public.clients_recurring where company_id is null
  loop
    select count(*) into v_match_count
    from public.companies c
    where public.norm_company_name(c.name) = public.norm_company_name(rec.client_name)
       or (
         length(public.norm_phone_digits(rec.phone)) >= 8
         and public.norm_phone_digits(c.whatsapp) = public.norm_phone_digits(rec.phone)
       );

    if v_match_count = 1 then
      select c.id into v_company_id
      from public.companies c
      where public.norm_company_name(c.name) = public.norm_company_name(rec.client_name)
         or (
           length(public.norm_phone_digits(rec.phone)) >= 8
           and public.norm_phone_digits(c.whatsapp) = public.norm_phone_digits(rec.phone)
         )
      limit 1;

      update public.clients_recurring set company_id = v_company_id where id = rec.id;
      update public.companies
      set stage = 'fechado',
          monthly_value = case when monthly_value = 0 then rec.monthly_value else monthly_value end,
          whatsapp = coalesce(whatsapp, rec.phone),
          website_url = coalesce(website_url, rec.live_url),
          has_website = case when rec.live_url is not null and trim(rec.live_url) <> '' then true else has_website end
      where id = v_company_id;
      v_recurring_merged := v_recurring_merged + 1;
    else
      -- Caso 0 ou >1 (ambíguo): cria registro separado para zero perda de dados
      insert into public.companies (
        name, niche, contact_name, whatsapp, website_url, has_website,
        origin, stage, monthly_value, created_at, updated_at
      )
      values (
        rec.client_name,
        'Comércio',
        coalesce(rec.contact_name, rec.client_name),
        rec.phone,
        rec.live_url,
        (rec.live_url is not null and trim(rec.live_url) <> ''),
        'outro',
        'fechado',
        coalesce(rec.monthly_value, 0),
        rec.created_at,
        rec.updated_at
      )
      returning id into v_company_id;

      update public.clients_recurring set company_id = v_company_id where id = rec.id;
      v_recurring_created := v_recurring_created + 1;

      -- Se houver possível duplicado (múltiplos exatos ou nome parecido), fila para revisão manual
      select c.id, c.name into v_candidate_id, v_candidate_name
      from public.companies c
      where c.id <> v_company_id
        and (
          public.norm_company_name(c.name) like '%' || public.norm_company_name(rec.client_name) || '%'
          or public.norm_company_name(rec.client_name) like '%' || public.norm_company_name(c.name) || '%'
        )
      limit 1;

      if v_candidate_id is not null then
        insert into public.migration_review_queue (
          source_table, source_id, source_name, candidate_company_id, candidate_company_name, reason
        )
        values (
          'clients_recurring',
          rec.id,
          rec.client_name,
          v_candidate_id,
          v_candidate_name,
          case when v_match_count > 1 then 'Múltiplas empresas com mesmo nome/WhatsApp' else 'Nome parecido encontrado — verificar se é a mesma empresa' end
        )
        on conflict (source_table, source_id) do nothing;
        v_pending_reviews := v_pending_reviews + 1;
      end if;
    end if;
  end loop;

  -- C) Vincular projetos existentes a companies
  for rec in
    select * from public.projects where company_id is null
  loop
    v_company_id := null;

    if rec.lead_id is not null then
      select company_id into v_company_id from public.leads where id = rec.lead_id;
    end if;

    if v_company_id is null then
      select c.id into v_company_id
      from public.companies c
      where public.norm_company_name(c.name) = public.norm_company_name(rec.client_name)
         or (
           length(public.norm_phone_digits(rec.phone)) >= 8
           and public.norm_phone_digits(c.whatsapp) = public.norm_phone_digits(rec.phone)
         )
      limit 1;
    end if;

    if v_company_id is null then
      insert into public.companies (
        name, niche, contact_name, whatsapp, stage, setup_value, monthly_value, created_at, updated_at
      )
      values (
        rec.client_name,
        'Comércio',
        coalesce(rec.decision_maker, rec.client_name),
        rec.phone,
        'fechado',
        coalesce(rec.setup_value, 0),
        coalesce(rec.monthly_value, 0),
        rec.created_at,
        rec.updated_at
      )
      returning id into v_company_id;
    end if;

    update public.projects set company_id = v_company_id where id = rec.id;
    v_projects_linked := v_projects_linked + 1;
  end loop;

  -- D) Vincular propostas existentes a companies
  for rec in
    select * from public.proposals where company_id is null
  loop
    v_company_id := null;

    if rec.lead_id is not null then
      select company_id into v_company_id from public.leads where id = rec.lead_id;
    end if;

    if v_company_id is null then
      select c.id into v_company_id
      from public.companies c
      where public.norm_company_name(c.name) = public.norm_company_name(rec.company_name)
      limit 1;
    end if;

    if v_company_id is null and coalesce(trim(rec.company_name), '') <> '' then
      insert into public.companies (
        name, niche, contact_name, stage, created_at, updated_at
      )
      values (
        rec.company_name,
        'Comércio',
        coalesce(rec.client_name, rec.company_name),
        case when rec.status = 'aprovada' then 'fechado' else 'proposta_enviada' end,
        rec.created_at,
        rec.updated_at
      )
      returning id into v_company_id;
    end if;

    if v_company_id is not null then
      update public.proposals set company_id = v_company_id where id = rec.id;
      v_proposals_linked := v_proposals_linked + 1;
    end if;
  end loop;

  -- E) Vincular chamados existentes a companies
  for rec in
    select t.id, rc.company_id
    from public.support_tickets t
    join public.clients_recurring rc on rc.id = t.client_id
    where t.company_id is null and rc.company_id is not null
  loop
    update public.support_tickets set company_id = rec.company_id where id = rec.id;
    v_tickets_linked := v_tickets_linked + 1;
  end loop;

  -- Registrar relatório da execução (somente se houve migração ou primeira execução)
  if (v_leads_migrated + v_recurring_merged + v_recurring_created + v_projects_linked + v_proposals_linked + v_tickets_linked) > 0
     or not exists (select 1 from public.migration_runs where version = '20261214_crm_v2') then
    insert into public.migration_runs (
      version, leads_migrated, recurring_merged, recurring_created,
      projects_linked, proposals_linked, tickets_linked, pending_reviews
    )
    values (
      '20261214_crm_v2',
      v_leads_migrated,
      v_recurring_merged,
      v_recurring_created,
      v_projects_linked,
      v_proposals_linked,
      v_tickets_linked,
      v_pending_reviews
    );
  end if;
end;
$$;
