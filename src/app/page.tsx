import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MaschTechOS } from "@/components/MaschTechOS";
import {
  DEFAULT_FINANCE_SETTINGS,
  type FinanceSettings,
  type FixedCost,
  type Lead,
  type Project,
  type Proposal,
  type RecurringClient,
  type ServiceCatalogItem,
  type SupportTicket,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const [
    leadsRes,
    projectsRes,
    clientsRes,
    ticketsRes,
    financeSettingsRes,
    fixedCostsRes,
    servicesRes,
    proposalsRes,
  ] = await Promise.all([
    supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("projects")
      .select("*")
      .order("due_date", { ascending: true }),
    supabase
      .from("clients_recurring")
      .select("*")
      .order("billing_day", { ascending: true }),
    supabase
      .from("support_tickets")
      .select("*")
      .order("opened_at", { ascending: false }),
    supabase
      .from("finance_settings")
      .select("*")
      .limit(1)
      .maybeSingle(),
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
  ]);

  const schemaMissing = Boolean(
    leadsRes.error?.code === "42P01" ||
      projectsRes.error?.code === "42P01" ||
      clientsRes.error?.code === "42P01" ||
      ticketsRes.error?.code === "42P01"
  );

  const financeSchemaMissing = Boolean(
    financeSettingsRes.error?.code === "42P01" ||
      fixedCostsRes.error?.code === "42P01" ||
      servicesRes.error?.code === "42P01" ||
      proposalsRes.error?.code === "42P01"
  );

  return (
    <MaschTechOS
      userEmail={user.email ?? "admin@maschtech.com.br"}
      initialLeads={(leadsRes.data as Lead[]) ?? []}
      initialProjects={(projectsRes.data as Project[]) ?? []}
      initialClients={(clientsRes.data as RecurringClient[]) ?? []}
      initialTickets={(ticketsRes.data as SupportTicket[]) ?? []}
      initialFinanceSettings={
        (financeSettingsRes.data as FinanceSettings | null) ??
        DEFAULT_FINANCE_SETTINGS
      }
      initialFixedCosts={(fixedCostsRes.data as FixedCost[]) ?? []}
      initialServices={(servicesRes.data as ServiceCatalogItem[]) ?? []}
      initialProposals={(proposalsRes.data as Proposal[]) ?? []}
      schemaMissing={schemaMissing}
      financeSchemaMissing={financeSchemaMissing}
    />
  );
}
