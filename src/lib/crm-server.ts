import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_FINANCE_SETTINGS,
  type AccountEntry,
  type Company,
  type FinanceSettings,
  type FixedCost,
  type Interaction,
  type Lead,
  type MigrationReviewItem,
  type MigrationRun,
  type Project,
  type Proposal,
  type RecurringClient,
  type ServiceCatalogItem,
  type SupportTicket,
  type Task,
} from "@/types/database";

export interface InitialCRMData {
  userEmail: string;
  leads: Lead[];
  companies: Company[];
  interactions: Interaction[];
  tasks: Task[];
  accounts: AccountEntry[];
  projects: Project[];
  clients: RecurringClient[];
  tickets: SupportTicket[];
  financeSettings: FinanceSettings;
  fixedCosts: FixedCost[];
  services: ServiceCatalogItem[];
  proposals: Proposal[];
  migrationRun: MigrationRun | null;
  migrationReviews: MigrationReviewItem[];
  schemaMissing: boolean;
  financeSchemaMissing: boolean;
  v2SchemaMissing: boolean;
}

export async function loadInitialCRMData(
  userEmail: string
): Promise<InitialCRMData> {
  const supabase = await createClient();

  const [
    leadsRes,
    projectsRes,
    clientsRes,
    ticketsRes,
    financeSettingsRes,
    fixedCostsRes,
    servicesRes,
    proposalsRes,
    companiesRes,
    interactionsRes,
    tasksRes,
    accountsRes,
    migrationRunRes,
    migrationReviewsRes,
  ] = await Promise.all([
    supabase.from("leads").select("*").order("created_at", { ascending: false }),
    supabase.from("projects").select("*").order("due_date", { ascending: true }),
    supabase
      .from("clients_recurring")
      .select("*")
      .order("billing_day", { ascending: true }),
    supabase
      .from("support_tickets")
      .select("*")
      .order("opened_at", { ascending: false }),
    supabase.from("finance_settings").select("*").limit(1).maybeSingle(),
    supabase
      .from("fixed_costs")
      .select("*")
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("service_catalog")
      .select("*")
      .order("created_at", { ascending: true }),
    supabase
      .from("proposals")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("companies")
      .select("*")
      .order("updated_at", { ascending: false }),
    supabase
      .from("interactions")
      .select("*")
      .order("occurred_at", { ascending: false }),
    supabase.from("tasks").select("*").order("due_date", { ascending: true }),
    supabase
      .from("accounts")
      .select("*")
      .order("due_date", { ascending: true }),
    supabase
      .from("migration_runs")
      .select("*")
      .order("executed_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("migration_review_queue")
      .select("*")
      .eq("resolved", false)
      .order("created_at", { ascending: false }),
  ]);

  const isMissingTable = (err: { code?: string } | null) =>
    err?.code === "42P01" || err?.code === "PGRST205";

  const schemaMissing = Boolean(
    isMissingTable(leadsRes.error) ||
      isMissingTable(projectsRes.error) ||
      isMissingTable(clientsRes.error) ||
      isMissingTable(ticketsRes.error)
  );

  const financeSchemaMissing = Boolean(
    isMissingTable(financeSettingsRes.error) ||
      isMissingTable(fixedCostsRes.error) ||
      isMissingTable(servicesRes.error) ||
      isMissingTable(proposalsRes.error)
  );

  const v2SchemaMissing = Boolean(
    isMissingTable(companiesRes.error) ||
      isMissingTable(interactionsRes.error) ||
      isMissingTable(tasksRes.error) ||
      isMissingTable(accountsRes.error)
  );

  return {
    userEmail,
    leads: (leadsRes.data as Lead[]) ?? [],
    companies: (companiesRes.data as Company[]) ?? [],
    interactions: (interactionsRes.data as Interaction[]) ?? [],
    tasks: (tasksRes.data as Task[]) ?? [],
    accounts: (accountsRes.data as AccountEntry[]) ?? [],
    projects: (projectsRes.data as Project[]) ?? [],
    clients: (clientsRes.data as RecurringClient[]) ?? [],
    tickets: (ticketsRes.data as SupportTicket[]) ?? [],
    financeSettings:
      (financeSettingsRes.data as FinanceSettings | null) ??
      DEFAULT_FINANCE_SETTINGS,
    fixedCosts: (fixedCostsRes.data as FixedCost[]) ?? [],
    services: (servicesRes.data as ServiceCatalogItem[]) ?? [],
    proposals: (proposalsRes.data as Proposal[]) ?? [],
    migrationRun: (migrationRunRes.data as MigrationRun | null) ?? null,
    migrationReviews:
      (migrationReviewsRes.data as MigrationReviewItem[]) ?? [],
    schemaMissing,
    financeSchemaMissing,
    v2SchemaMissing,
  };
}
