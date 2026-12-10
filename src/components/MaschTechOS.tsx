"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Database,
  KanbanSquare,
  LayoutList,
  LogOut,
  Moon,
  RefreshCw,
  Repeat,
  FolderKanban,
  Sun,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  Lead,
  LeadStage,
  Project,
  RecurringClient,
  SupportTicket,
  SystemStatus,
} from "@/types/database";
import { getCurrentYearMonth } from "@/lib/format";
import { APPLE_FAST, APPLE_SPRING } from "@/lib/motion";
import { useTheme } from "./ThemeProvider";
import { BrandMark } from "./BrandMark";
import { ExecutiveKPIs, type ActiveTab } from "./ExecutiveKPIs";
import { OverviewSection } from "./OverviewSection";
import { KanbanBoard } from "./KanbanBoard";
import { LeadSheetDrawer } from "./LeadSheetDrawer";
import { NewLeadModal } from "./NewLeadModal";
import { ProjectsSection } from "./ProjectsSection";
import { CompleteProjectModal, ProjectFormModal } from "./ProjectModals";
import { RecurringSection } from "./RecurringSection";
import { ClientFormModal, SupportTicketModal } from "./RecurringModals";
import { ToastStack, type ToastMessage } from "./Toast";

interface MaschTechOSProps {
  userEmail: string;
  initialLeads: Lead[];
  initialProjects: Project[];
  initialClients: RecurringClient[];
  initialTickets: SupportTicket[];
  schemaMissing?: boolean;
}

const NAV_ITEMS: {
  id: ActiveTab;
  label: string;
  mobileLabel: string;
  icon: typeof LayoutList;
}[] = [
  {
    id: "overview",
    label: "Hoje",
    mobileLabel: "Hoje",
    icon: LayoutList,
  },
  {
    id: "pipeline",
    label: "Prospecção",
    mobileLabel: "Funil",
    icon: KanbanSquare,
  },
  {
    id: "projects",
    label: "Produção",
    mobileLabel: "Produção",
    icon: FolderKanban,
  },
  {
    id: "recurring",
    label: "Recorrente & SLA",
    mobileLabel: "Carteira",
    icon: Repeat,
  },
];

export function MaschTechOS({
  userEmail,
  initialLeads,
  initialProjects,
  initialClients,
  initialTickets,
  schemaMissing = false,
}: MaschTechOSProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [leads, setLeads] = useState<Lead[]>(initialLeads);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [clients, setClients] = useState<RecurringClient[]>(initialClients);
  const [tickets, setTickets] = useState<SupportTicket[]>(initialTickets);
  const [syncing, setSyncing] = useState(false);
  const [needsSchema, setNeedsSchema] = useState(schemaMissing);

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
      const [leadsRes, projectsRes, clientsRes, ticketsRes] = await Promise.all([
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
      ]);

      const firstError =
        leadsRes.error ||
        projectsRes.error ||
        clientsRes.error ||
        ticketsRes.error;

      if (firstError) {
        if (firstError.code === "42P01") {
          setNeedsSchema(true);
        }
        pushToast("error", `Erro ao sincronizar: ${firstError.message}`);
        return;
      }

      setNeedsSchema(false);
      setLeads((leadsRes.data as Lead[]) ?? []);
      setProjects((projectsRes.data as Project[]) ?? []);
      setClients((clientsRes.data as RecurringClient[]) ?? []);
      setTickets((ticketsRes.data as SupportTicket[]) ?? []);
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

  // ==================== SUPPORT TICKETS (SLA) CRUD ====================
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

  const activeProjectsCount = projects.filter(
    (p) => p.status === "em_producao"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status === "aberto").length;

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[228px] lg:w-[240px] shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] sticky top-0 h-screen">
        {/* Official Brand Header */}
        <div className="h-14 px-4 flex items-center border-b border-[var(--border-hairline)]">
          <BrandMark />
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-2.5 space-y-0.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const badge =
              item.id === "projects" && activeProjectsCount > 0
                ? activeProjectsCount
                : item.id === "recurring" && openTicketsCount > 0
                ? openTicketsCount
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-active-bg"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-lg bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0 opacity-80" />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge !== null && (
                  <span className="relative z-10 rounded px-1.5 py-0.5 font-mono text-[10px] bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Controls */}
        <div className="p-2.5 border-t border-[var(--border-hairline)] space-y-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between rounded-lg hover:bg-[var(--bg-surface-hover)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              {theme === "dark" ? (
                <Moon className="h-3.5 w-3.5" />
              ) : (
                <Sun className="h-3.5 w-3.5" />
              )}
              <span>{theme === "dark" ? "Tema escuro" : "Tema claro"}</span>
            </span>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              {theme === "dark" ? "DARK" : "LIGHT"}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-2.5 py-2">
            <div className="flex items-center gap-2 min-w-0">
              <BrandMark compact size="sm" />
              <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                {userEmail}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              title="Sair"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-6">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[var(--bg-glass)] backdrop-blur-md px-4 md:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden shrink-0">
              <BrandMark compact size="sm" />
            </div>
            <h1 className="font-display text-sm md:text-[15px] font-bold tracking-[-0.025em] truncate text-[var(--text-primary)]">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={refreshAll}
              disabled={syncing}
              title="Atualizar dados"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Atualizar</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema"
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sair"
              className="flex md:hidden h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 md:px-6 pt-4 space-y-4 max-w-[1680px] w-full mx-auto">
          {needsSchema && (
            <div
              className="rounded-xl border p-3.5 flex items-start gap-3 text-xs"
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
                  Tabelas do Supabase ainda não criadas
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

          {/* Top Operational Strip */}
          <ExecutiveKPIs
            leads={leads}
            projects={projects}
            clients={clients}
            onSelectTab={handleNavigate}
          />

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
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-glass)] backdrop-blur-md pb-safe">
        <div className="grid grid-cols-4 px-2 pt-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-active-bg"
                    transition={APPLE_SPRING}
                    className="absolute inset-x-2 inset-y-0.5 rounded-lg bg-[var(--bg-surface-hover)]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10 text-[10px] font-medium">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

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

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
