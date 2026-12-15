-- ============================================================================
-- MaschTech CRM v2 — Script de Rollback Seguro (Reversão)
-- Remove apenas as tabelas e colunas adicionadas na v2.
-- NÃO apaga nenhum registro das tabelas originais (leads, projects,
-- clients_recurring, support_tickets, finance_settings, fixed_costs,
-- service_catalog, proposals).
-- ============================================================================

alter table if exists public.leads
  drop column if exists company_id,
  drop column if exists next_action,
  drop column if exists origin,
  drop column if exists has_website,
  drop column if exists loss_reason;

alter table if exists public.projects
  drop column if exists company_id,
  drop column if exists service_id,
  drop column if exists priority,
  drop column if exists setup_payment_status;

alter table if exists public.clients_recurring
  drop column if exists company_id,
  drop column if exists plan_status,
  drop column if exists sla_hours,
  drop column if exists start_date;

alter table if exists public.support_tickets
  drop column if exists company_id,
  drop column if exists sla_hours;

alter table if exists public.proposals
  drop column if exists company_id,
  drop column if exists sent_at,
  drop column if exists decided_at;

drop table if exists public.migration_review_queue;
drop table if exists public.migration_runs;
drop table if exists public.accounts;
drop table if exists public.tasks;
drop table if exists public.interactions;
drop table if exists public.companies;

drop function if exists public.norm_company_name(text);
drop function if exists public.norm_phone_digits(text);
