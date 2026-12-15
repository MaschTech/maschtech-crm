"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  Database,
  FileText,
  FolderKanban,
  KanbanSquare,
  LayoutList,
  Menu,
  Moon,
  RefreshCw,
  Repeat,
  Sun,
  Target,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  FinanceSettings,
  FixedCost,
  Lead,
  LeadStage,
  Project,
  Proposal,
  RecurringClient,
  ServiceCatalogItem,
  SupportTicket,
  SystemStatus,
} from "@/types/database";
import { getCurrentYearMonth } from "@/lib/format";
import { APPLE_FAST } from "@/lib/motion";
import { useSidebarState } from "@/hooks/useSidebarState";
import { useTheme } from "./ThemeProvider";
import { BrandMark } from "./BrandMark";
import {
  AppSidebar,
  SidebarRestoreButton,
  type SidebarNavItem,
} from "./AppSidebar";
import { ExecutiveKPIs, type ActiveTab } from "./ExecutiveKPIs";
import { OverviewSection } from "./OverviewSection";
import { KanbanBoard } from "./KanbanBoard";
import { LeadSheetDrawer } from "./LeadSheetDrawer";
import { NewLeadModal } from "./NewLeadModal";
import { ProjectsSection } from "./ProjectsSection";
import { CompleteProjectModal, ProjectFormModal } from "./ProjectModals";
import { RecurringSection } from "./RecurringSection";
import { ClientFormModal, SupportTicketModal } from "./RecurringModals";
import { FinanceCostsSection } from "./FinanceCostsSection";
import { ServiceCatalogSection } from "./ServiceCatalogSection";
import {
  ProposalsSection,
  type ProposalDraftSeed,
} from "./ProposalsSection";
import { DreSimulatorSection } from "./DreSimulatorSection";
import { ToastStack, type ToastMessage } from "./Toast";

interface MaschTechOSProps {
  userEmail: string;
  initialLeads: Lead[];
  initialProjects: Project[];
  initialClients: RecurringClient[];
  initialTickets: SupportTicket[];
  initialFinanceSettings: FinanceSettings;
  initialFixedCosts: FixedCost[];
  initialServices: ServiceCatalogItem[];
  initialProposals: Proposal[];
  schemaMissing?: boolean;
  financeSchemaMissing?: boolean;
}

const NAV_ITEMS: SidebarNavItem[] = [
  {
    id: "overview",
    label: "Hoje",
    shortLabel: "Hoje",
    group: "operacao",
    icon: LayoutList,
  },
  {
    id: "pipeline",
    label: "Prospecção",
    shortLabel: "Funil",
    group: "operacao",
    icon: KanbanSquare,
  },
  {
    id: "projects",
    label: "Produção",
    shortLabel: "Produção",
    group: "operacao",
    icon: FolderKanban,
  },
  {
    id: "recurring",
    label: "Recorrente & SLA",
    shortLabel: "Carteira",
    group: "operacao",
    icon: Repeat,
  },
  {
    id: "finance_costs",
    label: "Custos & Hora",
    shortLabel: "Custos",
    group: "financeiro",
    icon: Calculator,
  },
  {
    id: "service_catalog",
    label: "Cardápio",
    shortLabel: "Cardápio",
    group: "financeiro",
    icon: BookOpen,
  },
  {
    id: "proposals",
    label: "Propostas",
    shortLabel: "Propostas",
    group: "financeiro",
    icon: FileText,
  },
  {
    id: "dre_simulator",
    label: "DRE & Meta",
    shortLabel: "DRE & Meta",
    group: "financeiro",
    icon: Target,
  },
];

const FINANCE_TABS: ActiveTab[] = [
  "finance_costs",
  "service_catalog",
  "proposals",
  "dre_simulator",
];

export function MaschTechOS({
  userEmail,
  initialLeads,
  initialProjects,
  initialClients,
  initialTickets,
  initialFinanceSettings,
  initialFixedCosts,
  initialServices,
  initialProposals,
  schemaMissing = false,
  financeSchemaMissing = false,
}: MaschTechOSProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { toggleTheme } = useTheme();
  const sidebar = useSidebarState();

  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [clients, setClients] = useState<RecurringClient[]>(initialClients);
  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);

  // Finance & Proposals state
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings>(
    initialFinanceSettings
  );
  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>(initialFixedCosts);
  const [services, setServices] =
    useState<ServiceCatalogItem[]>(initialServices);
  const [proposals, setProposals] = useState<Proposal[]>(initialProposals);
  const [proposalDraftSeed, setProposalDraftSeed] =
    useState<ProposalDraftSeed | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [needsSchema, setNeedsSchema] = useState(schemaMissing);
  const [needsFinanceSchema, setNeedsFinanceSchema] =
    useState(financeSchemaMissing);

  // Kanban states
  const [onlyFollowups, setOnlyFollowups] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLeadDefaultStage, setNewLeadDefaultStage] =
    useState<LeadStage>("mapeado");

  // Project modals
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [completingProject, setCompletingProject] = useState<Project | null>(
    null
  );

  // Recurring & SLA modals
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<RecurringClient | null>(
    null
  );
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketDefaultClientId, setTicketDefaultClientId] = useState<
    string | undefined
  >(undefined);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: "success" | "error", message: string) => {
      const id = String(Date.now() + Math.random());
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  async function refreshAll() {
    setSyncing(true);
    try {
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
      ]);

      const coreError =
        leadsRes.error ||
        projectsRes.error ||
        clientsRes.error ||
        ticketsRes.error;

      if (coreError) {
        if (coreError.code === "42P01") setNeedsSchema(true);
        pushToast("error", `Erro ao sincronizar: ${coreError.message}`);
        return;
      }

      setNeedsSchema(false);
      setLeads((leadsRes.data as Lead[]) ?? []);
      setProjects((projectsRes.data as Project[]) ?? []);
      setClients((clientsRes.data as RecurringClient[]) ?? []);
      setTickets((ticketsRes.data as SupportTicket[]) ?? []);

      const finError =
        financeSettingsRes.error ||
        fixedCostsRes.error ||
        servicesRes.error ||
        proposalsRes.error;

      if (finError) {
        if (finError.code === "42P01") {
          setNeedsFinanceSchema(true);
        }
      } else {
        setNeedsFinanceSchema(false);
        if (financeSettingsRes.data) {
          setFinanceSettings(financeSettingsRes.data as FinanceSettings);
        }
        setFixedCosts((fixedCostsRes.data as FixedCost[]) ?? []);
        setServices((servicesRes.data as ServiceCatalogItem[]) ?? []);
        setProposals((proposalsRes.data as Proposal[]) ?? []);
      }

      pushToast("success", "Dados atualizados.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function handleNavigate(
    tab: ActiveTab,
    options?: { filterFollowups?: boolean }
  ) {
    setActiveTab(tab);
    if (tab === "pipeline" && options?.filterFollowups !== undefined) {
      setOnlyFollowups(options.filterFollowups);
    }
  }

  function handleGenerateProposalFromLead(lead: Lead) {
    setProposalDraftSeed({ key: `${Date.now()}-${lead.id}`, lead });
    setActiveTab("proposals");
  }

  function handleUseServiceInNewProposal(service: ServiceCatalogItem) {
    setProposalDraftSeed({ key: `${Date.now()}-${service.id}`, service });
    setActiveTab("proposals");
  }

  // ==================== LEADS CRUD ====================
  async function handleCreateLead(
    payload: Omit<Lead, "id" | "created_at" | "updated_at">
  ) {
    const { data, error } = await supabase
      .from("leads")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Falha ao criar lead: ${error.message}`);
      return;
    }

    setLeads((prev) => [data as Lead, ...prev]);
    pushToast("success", `"${payload.company_name}" adicionado.`);
  }

  async function handleUpdateLead(id: string, patch: Partial<Lead>) {
    const previous = leads;
    setLeads((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );

    const { data, error } = await supabase
      .from("leads")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setLeads(previous);
      pushToast("error", `Erro ao atualizar lead: ${error.message}`);
      return;
    }

    setLeads((prev) =>
      prev.map((item) => (item.id === id ? (data as Lead) : item))
    );
    pushToast("success", "Alterações salvas.");
  }

  async function handleMoveLead(leadId: string, newStage: LeadStage) {
    const previous = leads;
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, stage: newStage } : l))
    );

    const { error } = await supabase
      .from("leads")
      .update({ stage: newStage })
      .eq("id", leadId);

    if (error) {
      setLeads(previous);
      pushToast("error", `Não foi possível mover: ${error.message}`);
    }
  }

  async function handleDeleteLead(id: string) {
    const previous = leads;
    setLeads((prev) => prev.filter((l) => l.id !== id));

    const { error } = await supabase.from("leads").delete().eq("id", id);
    if (error) {
      setLeads(previous);
      pushToast("error", `Erro ao excluir lead: ${error.message}`);
      return;
    }
    pushToast("success", "Lead removido.");
  }

  // ==================== PROJECTS CRUD ====================
  async function handleCreateProject(
    payload: Omit<Project, "id" | "created_at" | "updated_at">
  ) {
    const { data, error } = await supabase
      .from("projects")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Erro ao criar projeto: ${error.message}`);
      return;
    }

    setProjects((prev) =>
      [data as Project, ...prev].sort((a, b) =>
        a.due_date.localeCompare(b.due_date)
      )
    );
    setActiveTab("projects");
    pushToast("success", `"${payload.client_name}" em produção.`);
  }

  async function handleUpdateProject(id: string, patch: Partial<Project>) {
    const previous = projects;
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );

    const { data, error } = await supabase
      .from("projects")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setProjects(previous);
      pushToast("error", `Erro ao atualizar projeto: ${error.message}`);
      return;
    }

    setProjects((prev) =>
      prev.map((p) => (p.id === id ? (data as Project) : p))
    );
  }

  async function handleDeleteProject(id: string) {
    const previous = projects;
    setProjects((prev) => prev.filter((p) => p.id !== id));

    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) {
      setProjects(previous);
      pushToast("error", `Erro ao excluir projeto: ${error.message}`);
      return;
    }
    pushToast("success", "Projeto excluído.");
  }

  async function handleCompleteProjectAndActivateRecurring(
    project: Project,
    recurringPayload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
  ) {
    const completedChecklist = project.checklist.map((item) => ({
      ...item,
      done: true,
    }));

    const { data: updatedProj, error: projError } = await supabase
      .from("projects")
      .update({
        status: "concluido",
        checklist: completedChecklist,
      })
      .eq("id", project.id)
      .select()
      .single();

    if (projError) {
      pushToast("error", `Erro ao concluir entrega: ${projError.message}`);
      return;
    }

    const { data: newClient, error: clientError } = await supabase
      .from("clients_recurring")
      .insert(recurringPayload)
      .select()
      .single();

    if (clientError) {
      pushToast(
        "error",
        `Projeto concluído, mas falha na recorrência: ${clientError.message}`
      );
      return;
    }

    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? (updatedProj as Project) : p))
    );
    setClients((prev) => [...prev, newClient as RecurringClient]);
    setActiveTab("recurring");
    pushToast("success", `${project.client_name} movido para Recorrente.`);
  }

  // ==================== RECURRING CLIENTS CRUD ====================
  async function handleCreateClient(
    payload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
  ) {
    const { data, error } = await supabase
      .from("clients_recurring")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Erro ao cadastrar cliente: ${error.message}`);
      return;
    }

    setClients((prev) => [...prev, data as RecurringClient]);
    pushToast("success", `"${payload.client_name}" adicionado à carteira.`);
  }

  async function handleUpdateClient(
    id: string,
    patch: Partial<RecurringClient>
  ) {
    const previous = clients;
    setClients((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );

    const { data, error } = await supabase
      .from("clients_recurring")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setClients(previous);
      pushToast("error", `Erro ao atualizar cliente: ${error.message}`);
      return;
    }

    setClients((prev) =>
      prev.map((c) => (c.id === id ? (data as RecurringClient) : c))
    );
  }

  async function handleTogglePayment(client: RecurringClient) {
    const nextStatus = client.payment_status === "pago" ? "pendente" : "pago";
    const lastPaidMonth =
      nextStatus === "pago" ? getCurrentYearMonth() : client.last_paid_month;

    await handleUpdateClient(client.id, {
      payment_status: nextStatus,
      last_paid_month: lastPaidMonth,
    });
    pushToast(
      "success",
      `${client.client_name}: ${nextStatus === "pago" ? "Pago" : "Pendente"}.`
    );
  }

  async function handleCycleSystemStatus(client: RecurringClient) {
    const order: SystemStatus[] = ["online", "manutencao", "instavel"];
    const next = order[(order.indexOf(client.system_status) + 1) % order.length];
    await handleUpdateClient(client.id, { system_status: next });
  }

  async function handleDeleteClient(id: string) {
    const previous = clients;
    setClients((prev) => prev.filter((c) => c.id !== id));

    const { error } = await supabase
      .from("clients_recurring")
      .delete()
      .eq("id", id);

    if (error) {
      setClients(previous);
      pushToast("error", `Erro ao excluir cliente: ${error.message}`);
      return;
    }
    setTickets((prev) => prev.filter((t) => t.client_id !== id));
    pushToast("success", "Cliente removido.");
  }

  // ==================== SUPPORT TICKETS CRUD ====================
  async function handleCreateTicket(
    payload: Omit<SupportTicket, "id" | "created_at" | "updated_at">
  ) {
    const { data, error } = await supabase
      .from("support_tickets")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Erro ao abrir chamado: ${error.message}`);
      return;
    }

    setTickets((prev) => [data as SupportTicket, ...prev]);
    pushToast("success", "Chamado registrado.");
  }

  async function handleToggleTicketStatus(ticket: SupportTicket) {
    const nextStatus = ticket.status === "aberto" ? "resolvido" : "aberto";
    const resolvedAt =
      nextStatus === "resolvido" ? new Date().toISOString() : null;

    const previous = tickets;
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticket.id
          ? { ...t, status: nextStatus, resolved_at: resolvedAt }
          : t
      )
    );

    const { data, error } = await supabase
      .from("support_tickets")
      .update({ status: nextStatus, resolved_at: resolvedAt })
      .eq("id", ticket.id)
      .select()
      .single();

    if (error) {
      setTickets(previous);
      pushToast("error", `Erro ao atualizar chamado: ${error.message}`);
      return;
    }

    setTickets((prev) =>
      prev.map((t) => (t.id === ticket.id ? (data as SupportTicket) : t))
    );
    pushToast(
      "success",
      nextStatus === "resolvido" ? "Chamado resolvido." : "Chamado reaberto."
    );
  }

  async function handleDeleteTicket(id: string) {
    const previous = tickets;
    setTickets((prev) => prev.filter((t) => t.id !== id));

    const { error } = await supabase
      .from("support_tickets")
      .delete()
      .eq("id", id);

    if (error) {
      setTickets(previous);
      pushToast("error", `Erro ao excluir chamado: ${error.message}`);
      return;
    }
    pushToast("success", "Chamado removido.");
  }

  // ==================== FINANCE SETTINGS & FIXED COSTS CRUD ====================
  async function handleSaveFinanceSettings(patch: Partial<FinanceSettings>) {
    const previous = financeSettings;
    const merged = { ...financeSettings, ...patch };
    setFinanceSettings(merged);

    if (financeSettings.id === "default-local") {
      const { data, error } = await supabase
        .from("finance_settings")
        .upsert(
          {
            singleton_key: "default",
            usd_rate: merged.usd_rate,
            card_iof_spread_pct: merged.card_iof_spread_pct,
            weekly_hours: merged.weekly_hours,
            billable_pct: merged.billable_pct,
            pro_labore_target: merged.pro_labore_target,
            profit_margin_pct: merged.profit_margin_pct,
            default_payment_fee_pct: merged.default_payment_fee_pct,
            mode: merged.mode,
          },
          { onConflict: "singleton_key" }
        )
        .select()
        .single();

      if (error) {
        setFinanceSettings(previous);
        pushToast("error", `Erro ao salvar premissas: ${error.message}`);
        return;
      }

      setFinanceSettings(data as FinanceSettings);
      pushToast("success", "Premissas financeiras atualizadas.");
      return;
    }

    const { data, error } = await supabase
      .from("finance_settings")
      .update(patch)
      .eq("id", financeSettings.id)
      .select()
      .single();

    if (error) {
      setFinanceSettings(previous);
      pushToast("error", `Erro ao salvar premissas: ${error.message}`);
      return;
    }

    setFinanceSettings(data as FinanceSettings);
    pushToast(
      "success",
      patch.mode
        ? `Cenário alterado para ${
            patch.mode === "enxuto" ? "Enxuto" : "Escala"
          }.`
        : "Premissas salvas."
    );
  }

  async function handleCreateFixedCost(
    payload: Omit<FixedCost, "id" | "created_at" | "updated_at">
  ) {
    const { data, error } = await supabase
      .from("fixed_costs")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Erro ao criar custo fixo: ${error.message}`);
      return;
    }

    setFixedCosts((prev) => [...prev, data as FixedCost]);
    pushToast("success", `"${payload.name}" adicionado aos custos.`);
  }

  async function handleUpdateFixedCost(id: string, patch: Partial<FixedCost>) {
    const previous = fixedCosts;
    setFixedCosts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );

    const { data, error } = await supabase
      .from("fixed_costs")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setFixedCosts(previous);
      pushToast("error", `Erro ao atualizar custo: ${error.message}`);
      return;
    }

    setFixedCosts((prev) =>
      prev.map((c) => (c.id === id ? (data as FixedCost) : c))
    );
  }

  async function handleDeleteFixedCost(id: string) {
    const previous = fixedCosts;
    setFixedCosts((prev) => prev.filter((c) => c.id !== id));

    const { error } = await supabase.from("fixed_costs").delete().eq("id", id);
    if (error) {
      setFixedCosts(previous);
      pushToast("error", `Erro ao excluir custo: ${error.message}`);
      return;
    }
    pushToast("success", "Custo removido.");
  }

  // ==================== SERVICE CATALOG CRUD ====================
  async function handleCreateService(
    payload: Omit<ServiceCatalogItem, "id" | "created_at" | "updated_at">
  ) {
    const { data, error } = await supabase
      .from("service_catalog")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Erro ao criar serviço: ${error.message}`);
      return;
    }

    setServices((prev) => [...prev, data as ServiceCatalogItem]);
    pushToast("success", `"${payload.name}" adicionado ao cardápio.`);
  }

  async function handleUpdateService(
    id: string,
    patch: Partial<ServiceCatalogItem>
  ) {
    const previous = services;
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );

    const { data, error } = await supabase
      .from("service_catalog")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setServices(previous);
      pushToast("error", `Erro ao atualizar serviço: ${error.message}`);
      return;
    }

    setServices((prev) =>
      prev.map((s) => (s.id === id ? (data as ServiceCatalogItem) : s))
    );
    pushToast("success", "Serviço atualizado.");
  }

  async function handleDeleteService(id: string) {
    const previous = services;
    setServices((prev) => prev.filter((s) => s.id !== id));

    const { error } = await supabase
      .from("service_catalog")
      .delete()
      .eq("id", id);

    if (error) {
      setServices(previous);
      pushToast("error", `Erro ao excluir serviço: ${error.message}`);
      return;
    }
    pushToast("success", "Serviço removido.");
  }

  // ==================== PROPOSALS CRUD ====================
  async function handleCreateProposal(
    payload: Omit<Proposal, "id" | "created_at" | "updated_at">
  ): Promise<Proposal | null> {
    const { data, error } = await supabase
      .from("proposals")
      .insert(payload)
      .select()
      .single();

    if (error) {
      pushToast("error", `Erro ao salvar proposta: ${error.message}`);
      return null;
    }

    const created = data as Proposal;
    setProposals((prev) => [created, ...prev]);
    pushToast("success", `Proposta para "${payload.company_name}" salva.`);
    return created;
  }

  async function handleUpdateProposal(id: string, patch: Partial<Proposal>) {
    const previous = proposals;
    setProposals((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );

    const { data, error } = await supabase
      .from("proposals")
      .update(patch)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      setProposals(previous);
      pushToast("error", `Erro ao atualizar proposta: ${error.message}`);
      return;
    }

    setProposals((prev) =>
      prev.map((p) => (p.id === id ? (data as Proposal) : p))
    );
    pushToast("success", "Proposta atualizada.");
  }

  async function handleDeleteProposal(id: string) {
    const previous = proposals;
    setProposals((prev) => prev.filter((p) => p.id !== id));

    const { error } = await supabase.from("proposals").delete().eq("id", id);
    if (error) {
      setProposals(previous);
      pushToast("error", `Erro ao excluir proposta: ${error.message}`);
      return;
    }
    pushToast("success", "Proposta excluída.");
  }

  const activeProjectsCount = projects.filter(
    (p) => p.status === "em_producao"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status === "aberto").length;
  const isFinanceTab = FINANCE_TABS.includes(activeTab);
  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeTab);

  const navBadges: Partial<Record<ActiveTab, number>> = {
    projects: activeProjectsCount,
    recurring: openTicketsCount,
    proposals: proposals.length,
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex">
      {/* Smart Collapsible, Resizable Desktop Sidebar & Mobile/Tablet Drawer */}
      <AppSidebar
        navItems={NAV_ITEMS}
        activeTab={activeTab}
        badges={navBadges}
        userEmail={userEmail}
        mode={sidebar.mode}
        width={sidebar.width}
        hydrated={sidebar.hydrated}
        isResizing={sidebar.isResizing}
        mobileOpen={sidebar.mobileOpen}
        onNavigate={(tab) => handleNavigate(tab)}
        onCloseMobile={() => sidebar.setMobileOpen(false)}
        onCycleMode={sidebar.cycleMode}
        onSetMode={sidebar.setMode}
        onStartResize={sidebar.startResize}
        onResetWidth={sidebar.resetWidth}
        onNudgeWidth={sidebar.nudgeWidth}
        onSignOut={handleSignOut}
      />

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="no-print sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-glass)] backdrop-blur-md">
          <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Mobile & Tablet Hamburger (< 1024px) */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => sidebar.setMobileOpen(true)}
                aria-label="Abrir menu de navegação"
                className="flex lg:hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </motion.button>

              {/* Desktop Sidebar Restore Button (when compact or hidden) */}
              <SidebarRestoreButton
                mode={sidebar.mode}
                onRestore={() => sidebar.setMode("expanded")}
              />

              <div className="lg:hidden shrink-0">
                <BrandMark compact size="sm" />
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display text-sm sm:text-[15px] font-bold tracking-[-0.025em] truncate text-[var(--text-primary)]">
                  {currentNavItem?.label}
                </h1>
                {currentNavItem && (
                  <span className="hidden sm:inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                    {currentNavItem.group === "operacao"
                      ? "Operação"
                      : "Financeiro"}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={refreshAll}
                disabled={syncing}
                title="Atualizar dados"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] disabled:opacity-50 px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Atualizar</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={toggleTheme}
                aria-label="Alternar tema"
                title="Alternar tema"
                className="flex lg:hidden h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <span className="theme-dark-only items-center justify-center">
                  <Sun className="h-4 w-4" />
                </span>
                <span className="theme-light-only items-center justify-center">
                  <Moon className="h-4 w-4" />
                </span>
              </motion.button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 sm:space-y-6">
          {needsSchema && (
            <div
              className="no-print rounded-xl border p-3.5 flex items-start gap-3 text-xs"
              style={{
                backgroundColor: "var(--status-warn-bg)",
                borderColor: "var(--status-warn-border)",
              }}
            >
              <Database
                className="h-4 w-4 shrink-0 mt-0.5"
                style={{ color: "var(--status-warn-text)" }}
              />
              <div className="space-y-1">
                <p
                  className="font-semibold flex items-center gap-1.5"
                  style={{ color: "var(--status-warn-text)" }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Tabelas base do CRM ainda não criadas
                </p>
                <p className="text-[var(--text-secondary)]">
                  Execute{" "}
                  <code className="font-mono text-[var(--text-primary)]">
                    supabase/schema.sql
                  </code>{" "}
                  no SQL Editor do Supabase e clique em Atualizar.
                </p>
              </div>
            </div>
          )}

          {needsFinanceSchema && isFinanceTab && (
            <div
              className="no-print rounded-xl border p-3.5 flex items-start gap-3 text-xs"
              style={{
                backgroundColor: "var(--status-warn-bg)",
                borderColor: "var(--status-warn-border)",
              }}
            >
              <Database
                className="h-4 w-4 shrink-0 mt-0.5"
                style={{ color: "var(--status-warn-text)" }}
              />
              <div className="space-y-1">
                <p
                  className="font-semibold flex items-center gap-1.5"
                  style={{ color: "var(--status-warn-text)" }}
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Migração do módulo Financeiro &amp; Propostas pendente
                </p>
                <p className="text-[var(--text-secondary)]">
                  Cole e execute{" "}
                  <code className="font-mono text-[var(--text-primary)]">
                    supabase/migrations/finance_and_proposals.sql
                  </code>{" "}
                  no SQL Editor do Supabase e clique em Atualizar para carregar
                  os custos fixos e o cardápio inicial.
                </p>
              </div>
            </div>
          )}

          {/* Top Operational Strip (shown on Operational tabs) */}
          {!isFinanceTab && (
            <div className="no-print">
              <ExecutiveKPIs
                leads={leads}
                projects={projects}
                clients={clients}
                onSelectTab={handleNavigate}
              />
            </div>
          )}

          {/* Active Module */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={APPLE_FAST}
            >
              {activeTab === "overview" && (
                <OverviewSection
                  leads={leads}
                  projects={projects}
                  clients={clients}
                  tickets={tickets}
                  onNavigate={handleNavigate}
                  onOpenLead={(lead) => setSelectedLeadId(lead.id)}
                  onTogglePayment={handleTogglePayment}
                  onResolveTicket={handleToggleTicketStatus}
                />
              )}

              {activeTab === "pipeline" && (
                <KanbanBoard
                  leads={leads}
                  projects={projects}
                  onlyFollowups={onlyFollowups}
                  onToggleOnlyFollowups={() => setOnlyFollowups((v) => !v)}
                  onMoveLead={handleMoveLead}
                  onSelectLead={(lead) => setSelectedLeadId(lead.id)}
                  onOpenNewLead={(stage) => {
                    setNewLeadDefaultStage(stage ?? "mapeado");
                    setNewLeadOpen(true);
                  }}
                  onConvertLeadToProject={(lead) => {
                    setEditingProject(null);
                    setConvertingLead(lead);
                    setProjectModalOpen(true);
                  }}
                  onGenerateProposalFromLead={handleGenerateProposalFromLead}
                />
              )}

              {activeTab === "projects" && (
                <ProjectsSection
                  projects={projects}
                  onOpenNewProject={() => {
                    setEditingProject(null);
                    setConvertingLead(null);
                    setProjectModalOpen(true);
                  }}
                  onEditProject={(project) => {
                    setConvertingLead(null);
                    setEditingProject(project);
                    setProjectModalOpen(true);
                  }}
                  onUpdateProject={handleUpdateProject}
                  onDeleteProject={handleDeleteProject}
                  onOpenCompleteModal={(project) =>
                    setCompletingProject(project)
                  }
                />
              )}

              {activeTab === "recurring" && (
                <RecurringSection
                  clients={clients}
                  tickets={tickets}
                  onOpenNewClient={() => {
                    setEditingClient(null);
                    setClientModalOpen(true);
                  }}
                  onEditClient={(client) => {
                    setEditingClient(client);
                    setClientModalOpen(true);
                  }}
                  onTogglePayment={handleTogglePayment}
                  onCycleSystemStatus={handleCycleSystemStatus}
                  onDeleteClient={handleDeleteClient}
                  onOpenNewTicket={(clientId) => {
                    setTicketDefaultClientId(clientId);
                    setTicketModalOpen(true);
                  }}
                  onToggleTicketStatus={handleToggleTicketStatus}
                  onDeleteTicket={handleDeleteTicket}
                />
              )}

              {activeTab === "finance_costs" && (
                <FinanceCostsSection
                  settings={financeSettings}
                  fixedCosts={fixedCosts}
                  onSaveSettings={handleSaveFinanceSettings}
                  onCreateCost={handleCreateFixedCost}
                  onUpdateCost={handleUpdateFixedCost}
                  onDeleteCost={handleDeleteFixedCost}
                />
              )}

              {activeTab === "service_catalog" && (
                <ServiceCatalogSection
                  settings={financeSettings}
                  fixedCosts={fixedCosts}
                  services={services}
                  onCreateService={handleCreateService}
                  onUpdateService={handleUpdateService}
                  onDeleteService={handleDeleteService}
                  onUseInNewProposal={handleUseServiceInNewProposal}
                />
              )}

              {activeTab === "proposals" && (
                <ProposalsSection
                  settings={financeSettings}
                  fixedCosts={fixedCosts}
                  services={services}
                  leads={leads}
                  proposals={proposals}
                  draftSeed={proposalDraftSeed}
                  onClearDraftSeed={() => setProposalDraftSeed(null)}
                  onCreateProposal={handleCreateProposal}
                  onUpdateProposal={handleUpdateProposal}
                  onDeleteProposal={handleDeleteProposal}
                  onNotify={pushToast}
                />
              )}

              {activeTab === "dre_simulator" && (
                <DreSimulatorSection
                  settings={financeSettings}
                  fixedCosts={fixedCosts}
                  services={services}
                  clients={clients}
                  onSaveSettings={handleSaveFinanceSettings}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Drawers & Modals */}
      <LeadSheetDrawer
        lead={selectedLead}
        onClose={() => setSelectedLeadId(null)}
        onUpdateLead={handleUpdateLead}
        onDeleteLead={handleDeleteLead}
        onConvertLeadToProject={(lead) => {
          setEditingProject(null);
          setConvertingLead(lead);
          setProjectModalOpen(true);
        }}
        onGenerateProposalFromLead={handleGenerateProposalFromLead}
      />

      <NewLeadModal
        open={newLeadOpen}
        defaultStage={newLeadDefaultStage}
        onClose={() => setNewLeadOpen(false)}
        onCreateLead={handleCreateLead}
      />

      <ProjectFormModal
        open={projectModalOpen}
        editingProject={editingProject}
        convertingLead={convertingLead}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProject(null);
          setConvertingLead(null);
        }}
        onCreateProject={handleCreateProject}
        onUpdateProject={handleUpdateProject}
      />

      <CompleteProjectModal
        project={completingProject}
        onClose={() => setCompletingProject(null)}
        onConfirmComplete={handleCompleteProjectAndActivateRecurring}
      />

      <ClientFormModal
        open={clientModalOpen}
        editingClient={editingClient}
        onClose={() => {
          setClientModalOpen(false);
          setEditingClient(null);
        }}
        onCreateClient={handleCreateClient}
        onUpdateClient={handleUpdateClient}
      />

      <SupportTicketModal
        open={ticketModalOpen}
        clients={clients.filter((c) => c.active)}
        defaultClientId={ticketDefaultClientId}
        onClose={() => setTicketModalOpen(false)}
        onCreateTicket={handleCreateTicket}
      />

      <div className="no-print">
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    </div>
  );
}
