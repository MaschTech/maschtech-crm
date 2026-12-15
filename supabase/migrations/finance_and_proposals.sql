-- ============================================================================
-- MaschTech OS — Migração: Financeiro, Precificação & Propostas Comerciais
-- Execute este script no SQL Editor do Supabase (https://supabase.com/dashboard)
-- Seguro para reexecução (idempotente) — mantém UUIDs, triggers e RLS estrito.
-- ============================================================================

create extension if not exists "pgcrypto";

-- Garante a existência da função de updated_at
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
-- 1. TABELA: finance_settings (Configuração global editável — 1 registro)
-- ============================================================================
create table if not exists public.finance_settings (
  id uuid primary key default gen_random_uuid(),
  singleton_key text not null unique default 'default' check (singleton_key = 'default'),
  usd_rate numeric(10,4) not null default 5.80,
  card_iof_spread_pct numeric(6,2) not null default 6.50,
  weekly_hours numeric(6,2) not null default 40.00,
  billable_pct numeric(6,2) not null default 70.00,
  pro_labore_target numeric(12,2) not null default 4000.00,
  profit_margin_pct numeric(6,2) not null default 25.00,
  default_payment_fee_pct numeric(6,2) not null default 2.00,
  mode text not null default 'enxuto' check (mode in ('enxuto', 'escala')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_finance_settings_updated_at on public.finance_settings;
create trigger set_finance_settings_updated_at
  before update on public.finance_settings
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 2. TABELA: fixed_costs (Custos Fixos, Ferramentas & Amortização)
-- ============================================================================
create table if not exists public.fixed_costs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'ferramentas'
    check (category in ('ferramentas', 'infra', 'estrutura', 'impostos')),
  currency text not null default 'BRL'
    check (currency in ('BRL', 'USD')),
  original_value numeric(12,2) not null default 0,
  periodicity text not null default 'mensal'
    check (periodicity in ('mensal', 'anual', 'amortizacao_meses', 'rateio_pct')),
  factor numeric(10,4) not null default 1,
  active_in_enxuto boolean not null default true,
  active_in_escala boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fixed_costs_category on public.fixed_costs(category);

drop trigger if exists set_fixed_costs_updated_at on public.fixed_costs;
create trigger set_fixed_costs_updated_at
  before update on public.fixed_costs
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. TABELA: service_catalog (Cardápio Oficial de Serviços & Preço Piso)
-- ============================================================================
create table if not exists public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  setup_hours numeric(8,2) not null default 0,
  monthly_hours numeric(8,2) not null default 0,
  extra_monthly_cost numeric(12,2) not null default 0,
  table_setup_price numeric(12,2) not null default 0,
  floor_setup_price numeric(12,2) not null default 0,
  table_monthly_price numeric(12,2) not null default 0,
  floor_monthly_price numeric(12,2) not null default 0,
  deliverables text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_service_catalog_active on public.service_catalog(active);

drop trigger if exists set_service_catalog_updated_at on public.service_catalog;
create trigger set_service_catalog_updated_at
  before update on public.service_catalog
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 4. TABELA: proposals (Propostas Comerciais Cotadas)
-- ============================================================================
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  client_name text not null,
  company_name text not null,
  status text not null default 'rascunho'
    check (status in ('rascunho', 'enviada', 'aprovada', 'recusada')),
  options_json jsonb not null default '[]'::jsonb,
  negotiation_notes text,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_proposals_lead_id on public.proposals(lead_id);
create index if not exists idx_proposals_status on public.proposals(status);
create index if not exists idx_proposals_created_at on public.proposals(created_at desc);

drop trigger if exists set_proposals_updated_at on public.proposals;
create trigger set_proposals_updated_at
  before update on public.proposals
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) — Acesso restrito a usuários autenticados
-- ============================================================================
alter table public.finance_settings enable row level security;
alter table public.fixed_costs enable row level security;
alter table public.service_catalog enable row level security;
alter table public.proposals enable row level security;

revoke all on public.finance_settings from anon;
revoke all on public.fixed_costs from anon;
revoke all on public.service_catalog from anon;
revoke all on public.proposals from anon;

drop policy if exists "Authenticated full access to finance_settings" on public.finance_settings;
create policy "Authenticated full access to finance_settings"
  on public.finance_settings
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to fixed_costs" on public.fixed_costs;
create policy "Authenticated full access to fixed_costs"
  on public.fixed_costs
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to service_catalog" on public.service_catalog;
create policy "Authenticated full access to service_catalog"
  on public.service_catalog
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "Authenticated full access to proposals" on public.proposals;
create policy "Authenticated full access to proposals"
  on public.proposals
  for all
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

-- ============================================================================
-- 6. SEED INICIAL (Idempotente — insere apenas se ainda não existir)
-- ============================================================================

-- 6.1 Configuração Financeira Padrão
insert into public.finance_settings (
  singleton_key,
  usd_rate,
  card_iof_spread_pct,
  weekly_hours,
  billable_pct,
  pro_labore_target,
  profit_margin_pct,
  default_payment_fee_pct,
  mode
)
values ('default', 5.80, 6.50, 40, 70, 4000.00, 25, 2.0, 'enxuto')
on conflict (singleton_key) do nothing;

-- 6.2 Custos Fixos, Ferramentas & Amortização (12 itens)
insert into public.fixed_costs (
  name, category, currency, original_value, periodicity, factor, active_in_enxuto, active_in_escala, notes
)
select * from (values
  ('Claude Pro Anual', 'ferramentas', 'USD', 200.00, 'anual', 1.0000, true, true, 'Plano anual de desenvolvimento e engenharia com IA'),
  ('Higgsfield Plus Anual', 'ferramentas', 'USD', 348.00, 'anual', 1.0000, true, true, 'Produção visual e criativos com IA'),
  ('Google AI Pro Estudante', 'ferramentas', 'BRL', 35.99, 'mensal', 1.0000, true, true, 'Suíte IA e produtividade'),
  ('Google Workspace', 'infra', 'BRL', 34.50, 'mensal', 1.0000, true, true, 'E-mail corporativo e Drive MaschTech'),
  ('Domínio maschtech.com.br', 'infra', 'BRL', 40.00, 'anual', 1.0000, true, true, 'Registro anual Registro.br'),
  ('Vercel Pro', 'infra', 'USD', 20.00, 'mensal', 1.0000, false, true, 'Hospedagem escalável para múltiplos clientes'),
  ('Supabase Pro', 'infra', 'USD', 25.00, 'mensal', 1.0000, false, true, 'Banco de dados e autenticação em escala'),
  ('Chip WhatsApp Business', 'estrutura', 'BRL', 30.00, 'mensal', 1.0000, false, true, 'Linha comercial dedicada'),
  ('Amortização PC Desktop', 'estrutura', 'BRL', 7000.00, 'amortizacao_meses', 36.0000, true, true, 'Reposição de workstation em 36 meses'),
  ('Amortização Notebook', 'estrutura', 'BRL', 5000.00, 'amortizacao_meses', 36.0000, true, true, 'Reposição de notebook em 36 meses'),
  ('Energia Elétrica Home Office', 'estrutura', 'BRL', 250.00, 'rateio_pct', 0.5000, true, true, 'Rateio de 50% do consumo operacional'),
  ('Reserva CNPJ / MEI', 'impostos', 'BRL', 81.00, 'mensal', 1.0000, false, true, 'Guia mensal DAS MEI')
) as seed(name, category, currency, original_value, periodicity, factor, active_in_enxuto, active_in_escala, notes)
where not exists (
  select 1 from public.fixed_costs fc where fc.name = seed.name
);

-- 6.3 Cardápio Oficial de Serviços (6 serviços / combos)
insert into public.service_catalog (
  name,
  description,
  setup_hours,
  monthly_hours,
  extra_monthly_cost,
  table_setup_price,
  floor_setup_price,
  table_monthly_price,
  floor_monthly_price,
  deliverables,
  active
)
select * from (values
  (
    'Landing Page / Site (Só Setup)',
    'Página de alta conversão ou site enxuto sob medida, entrega única sem recorrência obrigatória.',
    18.00, 0.00, 0.00, 1490.00, 1190.00, 0.00, 0.00,
    array['Design exclusivo responsivo (desktop e mobile)', 'Copy estruturada orientada a conversão', 'Integração direta com WhatsApp e formulários', 'SEO técnico inicial e performance otimizada', 'Configuração de domínio e deploy em produção'],
    true
  ),
  (
    'Site Institucional (Setup + Manutenção)',
    'Site profissional completo com hospedagem gerenciada, monitoramento e suporte mensal contínuo.',
    24.00, 2.00, 10.00, 1690.00, 1390.00, 197.00, 167.00,
    array['Site institucional completo sob medida', 'Layout responsivo e carregamento ultrarrápido', 'Hospedagem gerenciada e SSL incluso', 'Ajustes mensais de textos, imagens e banners', 'Suporte técnico prioritário via WhatsApp'],
    true
  ),
  (
    'Sistema Web Sob Medida (Setup + Suporte)',
    'Aplicação web personalizada (agendamento, painel administrativo ou gestão interna) com banco de dados e SLA.',
    35.00, 3.00, 15.00, 2490.00, 2090.00, 297.00, 247.00,
    array['Arquitetura web sob medida com login seguro', 'Banco de dados em nuvem com backup automático', 'Painel operacional responsivo para celular e PC', 'Monitoramento contínuo e manutenção preventiva', 'Suporte técnico e pequenas evoluções mensais'],
    true
  ),
  (
    'Combo Site + Instagram IA (3 posts/sem)',
    'Presença digital completa: site institucional profissional + gestão semanal de conteúdo visual com IA.',
    24.00, 8.00, 10.00, 1490.00, 990.00, 697.00, 597.00,
    array['Site institucional responsivo sob medida', 'Hospedagem e manutenção mensal do site', '12 publicações mensais (3 posts/semana) produzidas com IA', 'Direção visual alinhada à marca e legendas estratégicas', 'Calendário editorial e suporte contínuo'],
    true
  ),
  (
    'Somente Instagram com IA (3 posts/sem)',
    'Produção recorrente de conteúdo visual de alto padrão com IA para posicionamento e autoridade local.',
    4.00, 7.00, 0.00, 290.00, 190.00, 497.00, 420.00,
    array['Setup de identidade visual e linha editorial', '12 publicações mensais (3 posts/semana)', 'Artes, carrosséis e criativos produzidos com IA', 'Legendas persuasivas com foco em geração de contato', 'Revisão e aprovação ágil pelo WhatsApp'],
    true
  ),
  (
    'Captação Presencial (Foto/Vídeo + Edição + Post)',
    'Produção presencial recorrente de fotos e vídeos curtos, edição profissional e publicação gerenciada.',
    4.00, 14.00, 80.00, 350.00, 250.00, 1290.00, 1090.00,
    array['Roteirização e planejamento mensal de pautas', 'Sessão presencial de captação de foto e vídeo', 'Edição profissional para Reels, Stories e Feed', 'Publicação e otimização de legendas', 'Acompanhamento de resultados e ajustes mensais'],
    true
  )
) as seed(
  name, description, setup_hours, monthly_hours, extra_monthly_cost,
  table_setup_price, floor_setup_price, table_monthly_price, floor_monthly_price,
  deliverables, active
)
where not exists (
  select 1 from public.service_catalog sc where sc.name = seed.name
);
