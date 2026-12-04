-- ============================================================================
-- Masch Tech OS — Schema SQL Completo (CRM & Gestão Operacional)
-- Execute este script no SQL Editor do Supabase (https://supabase.com/dashboard)
-- ============================================================================

-- Extensão para geração de UUIDs
create extension if not exists "pgcrypto";

-- Função automática para atualizar updated_at
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. TABELA: leads (Módulo 1 — Funil de Prospecção)
-- ============================================================================
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  decision_maker text not null,
  phone text,
  niche text not null default 'Comércio',
  pain_points text[] not null default '{}',
  stage text not null default 'mapeado'
    check (stage in ('mapeado', 'abordado', 'reuniao_demo', 'proposta_enviada', 'fechado', 'perdido')),
  setup_value numeric(12,2) not null default 0,
  monthly_value numeric(12,2) not null default 0,
  next_followup_date date,
  instagram_url text,
  website_url text,
  notes_history jsonb not null default '[]'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_leads_stage on public.leads(stage);
create index if not exists idx_leads_next_followup on public.leads(next_followup_date);

drop trigger if exists set_leads_updated_at on public.leads;
create trigger set_leads_updated_at
  before update on public.leads
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 2. TABELA: projects (Módulo 2 — Projetos em Produção & Garantia de Prazo)
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  client_name text not null,
  decision_maker text,
  phone text,
  project_type text not null default 'Site Institucional'
    check (project_type in ('Site Institucional', 'Sistema Web', 'Landing Page')),
  setup_value numeric(12,2) not null default 0,
  monthly_value numeric(12,2) not null default 0,
  start_date date not null default current_date,
  due_date date not null,
  status text not null default 'em_producao'
    check (status in ('em_producao', 'concluido', 'pausado')),
  checklist jsonb not null default '[
    {"id":"briefing","label":"Briefing aprovado","done":false},
    {"id":"design","label":"Design/UI","done":false},
    {"id":"dev","label":"Desenvolvimento","done":false},
    {"id":"mobile","label":"Testes mobile","done":false},
    {"id":"deploy","label":"Domínio e Deploy","done":false}
  ]'::jsonb,
  github_url text,
  staging_url text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_status on public.projects(status);
create index if not exists idx_projects_due_date on public.projects(due_date);
create index if not exists idx_projects_lead_id on public.projects(lead_id);

drop trigger if exists set_projects_updated_at on public.projects;
create trigger set_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. TABELA: clients_recurring (Módulo 3 — Carteira Recorrente)
-- ============================================================================
create table if not exists public.clients_recurring (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  client_name text not null,
  contact_name text,
  phone text,
  plan_service text not null default 'Manutenção & Hospedagem',
  monthly_value numeric(12,2) not null default 0,
  billing_day integer not null default 10 check (billing_day between 1 and 31),
  payment_status text not null default 'pendente'
    check (payment_status in ('pago', 'pendente')),
  last_paid_month text,
  system_status text not null default 'online'
    check (system_status in ('online', 'manutencao', 'instavel')),
  live_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_clients_recurring_active on public.clients_recurring(active);
create index if not exists idx_clients_recurring_project_id on public.clients_recurring(project_id);

drop trigger if exists set_clients_recurring_updated_at on public.clients_recurring;
create trigger set_clients_recurring_updated_at
  before update on public.clients_recurring
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 4. TABELA: support_tickets (Módulo 3 — Pós-Venda & Chamados SLA)
-- ============================================================================
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients_recurring(id) on delete cascade,
  title text not null,
  description text not null,
  priority text not null default 'normal'
    check (priority in ('baixa', 'normal', 'urgente')),
  status text not null default 'aberto'
    check (status in ('aberto', 'resolvido')),
  opened_at timestamptz not null default now(),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_client_id on public.support_tickets(client_id);
create index if not exists idx_support_tickets_status on public.support_tickets(status);

drop trigger if exists set_support_tickets_updated_at on public.support_tickets;
create trigger set_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) — Acesso restrito a usuários autenticados
-- ============================================================================
alter table public.leads enable row level security;
alter table public.projects enable row level security;
alter table public.clients_recurring enable row level security;
alter table public.support_tickets enable row level security;

-- Revoga acesso anônimo explícito (defesa em profundidade)
revoke all on public.leads from anon;
revoke all on public.projects from anon;
revoke all on public.clients_recurring from anon;
revoke all on public.support_tickets from anon;

-- Políticas: leads
drop policy if exists "Authenticated full access to leads" on public.leads;
create policy "Authenticated full access to leads"
  on public.leads
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Políticas: projects
drop policy if exists "Authenticated full access to projects" on public.projects;
create policy "Authenticated full access to projects"
  on public.projects
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Políticas: clients_recurring
drop policy if exists "Authenticated full access to clients_recurring" on public.clients_recurring;
create policy "Authenticated full access to clients_recurring"
  on public.clients_recurring
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- Políticas: support_tickets
drop policy if exists "Authenticated full access to support_tickets" on public.support_tickets;
create policy "Authenticated full access to support_tickets"
  on public.support_tickets
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');
