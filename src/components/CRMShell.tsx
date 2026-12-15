"use client";

import { useCallback, useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Database,
  HelpCircle,
  Menu,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sun,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { useSidebarState } from "@/hooks/useSidebarState";
import { useTheme } from "./ThemeProvider";
import {
  CRM_NAV_ROUTES,
  matchRouteByPathname,
  type CRMRouteId,
} from "@/lib/navigation";
import { AppSidebar, SidebarRestoreButton } from "./AppSidebar";
import { BrandMark } from "./BrandMark";
import { CommandPalette } from "./CommandPalette";
import { ShortcutsModal } from "./ShortcutsModal";
import { ToastStack } from "./Toast";
import { LeadSheetDrawer } from "./LeadSheetDrawer";
import { NewLeadModal } from "./NewLeadModal";
import { CompanyFormModal } from "./CompanyFormModal";
import { TaskFormModal } from "./TaskFormModal";
import { CompleteProjectModal, ProjectFormModal } from "./ProjectModals";
import { ClientFormModal, SupportTicketModal } from "./RecurringModals";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export function CRMShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleTheme } = useTheme();
  const sidebar = useSidebarState();

  const {
    userEmail,
    projects,
    tickets,
    tasks,
    proposals,
    clients,
    syncing,
    loadError,
    needsSchema,
    needsFinanceSchema,
    needsV2Schema,
    toasts,
    dismissToast,
    refreshAll,
    signOut,
    setCommandOpen,
    setShortcutsOpen,
    selectedLead,
    setSelectedLeadId,
    updateLead,
    deleteLead,
    newLeadOpen,
    newLeadDefaultStage,
    openNewLeadModal,
    closeNewLeadModal,
    createLead,
    openNewTaskModal,
    newCompanyOpen,
    openNewCompanyModal,
    closeNewCompanyModal,
    createCompany,
    projectModalOpen,
    editingProject,
    convertingLead,
    convertingCompany,
    openNewProjectModal,
    closeProjectModal,
    createProject,
    updateProject,
    completingProject,
    setCompletingProject,
    completeProjectAndActivateRecurring,
    clientModalOpen,
    editingClient,
    closeClientModal,
    createClient,
    updateClient,
    ticketModalOpen,
    ticketDefaultClientId,
    closeTicketModal,
    createTicket,
    startProposalFromLead,
  } = useCRM();

  const currentRoute = matchRouteByPathname(pathname);

  // Voltar rolagem ao topo sempre que trocar de seção
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  const handlePrimaryAction = useCallback(() => {
    switch (currentRoute.id) {
      case "hoje":
      case "tarefas":
        openNewTaskModal();
        break;
      case "prospeccao":
        openNewLeadModal("mapeado");
        break;
      case "clientes":
        openNewCompanyModal();
        break;
      case "producao":
        openNewProjectModal();
        break;
      case "contas":
        router.push("/contas?novo=1");
        break;
      case "propostas":
        router.push("/propostas?nova=1");
        break;
      default:
        openNewTaskModal();
        break;
    }
  }, [
    currentRoute.id,
    openNewTaskModal,
    openNewLeadModal,
    openNewCompanyModal,
    openNewProjectModal,
    router,
  ]);

  // Atalhos globais: Ctrl+K / Cmd+K, N (novo registro), ? (ajuda)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      // Ctrl+K / Cmd+K sempre abre busca rápida
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "k"
      ) {
        e.preventDefault();
        setCommandOpen(true);
        return;
      }

      // Nunca capturar atalhos simples enquanto o usuário digita
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
      } else if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        handlePrimaryAction();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCommandOpen, setShortcutsOpen, handlePrimaryAction]);

  const activeProjectsCount = projects.filter(
    (p) => p.status !== "concluido" && p.status !== "entregue"
  ).length;
  const openTicketsCount = tickets.filter((t) => t.status === "aberto").length;
  const openTasksCount = tasks.filter((t) => t.status !== "concluida").length;

  const navBadges: Partial<Record<CRMRouteId, number>> = {
    tarefas: openTasksCount,
    producao: activeProjectsCount,
    clientes: openTicketsCount,
    propostas: proposals.length,
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex">
      <AppSidebar
        routes={CRM_NAV_ROUTES}
        activeRouteId={currentRoute.id}
        badges={navBadges}
        userEmail={userEmail}
        mode={sidebar.mode}
        width={sidebar.width}
        hydrated={sidebar.hydrated}
        isResizing={sidebar.isResizing}
        mobileOpen={sidebar.mobileOpen}
        onCloseMobile={() => sidebar.setMobileOpen(false)}
        onCycleMode={sidebar.cycleMode}
        onSetMode={sidebar.setMode}
        onStartResize={sidebar.startResize}
        onResetWidth={sidebar.resetWidth}
        onNudgeWidth={sidebar.nudgeWidth}
        onSignOut={signOut}
      />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Topo global limpo: título + busca Ctrl+K + ação primária */}
        <header className="no-print sticky top-0 z-30 h-16 border-b border-[var(--border)] bg-[var(--bg-glass)] backdrop-blur-md">
          <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => sidebar.setMobileOpen(true)}
                aria-label="Abrir menu de navegação"
                className="flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>

              <SidebarRestoreButton
                mode={sidebar.mode}
                onRestore={() => sidebar.setMode("expanded")}
              />

              <div className="lg:hidden shrink-0">
                <BrandMark compact size="sm" />
              </div>

              <span className="font-display text-[15px] leading-[22px] font-semibold tracking-[-0.02em] text-[var(--text)] truncate lg:hidden">
                {currentRoute.label}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Busca global Ctrl+K */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                aria-label="Abrir busca global (Ctrl+K)"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-3 type-secondary text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Buscar...</span>
                <kbd className="hidden md:inline-flex rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-1.5 py-0.5 type-label text-[var(--text-muted)]">
                  Ctrl+K
                </kbd>
              </button>

              {/* Ação primária contextual */}
              {currentRoute.primaryActionLabel && (
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 text-[13px] leading-[18px] font-semibold text-[var(--primary-fg)] transition-colors cursor-pointer"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {currentRoute.primaryActionLabel}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={refreshAll}
                disabled={syncing}
                title="Atualizar dados"
                aria-label="Atualizar dados"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] disabled:opacity-50 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                title="Atalhos de teclado (?)"
                aria-label="Ver atalhos de teclado"
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Alternar tema claro ou escuro"
                title="Alternar tema"
                className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                <span className="theme-dark-only items-center justify-center">
                  <Sun className="h-4 w-4" />
                </span>
                <span className="theme-light-only items-center justify-center">
                  <Moon className="h-4 w-4" />
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {/* Erro recuperável */}
          {loadError && (
            <div
              role="alert"
              className="no-print rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: "var(--danger-soft)",
                borderColor: "var(--status-danger-border)",
              }}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="h-4 w-4 shrink-0 mt-0.5"
                  style={{ color: "var(--danger-soft-text)" }}
                />
                <p
                  className="type-secondary font-medium"
                  style={{ color: "var(--danger-soft-text)" }}
                >
                  Não foi possível sincronizar: {loadError}
                </p>
              </div>
              <button
                type="button"
                onClick={refreshAll}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 type-label text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                Tentar de novo
              </button>
            </div>
          )}

          {/* Avisos de migração SQL pendente */}
          {needsSchema && (
            <div
              className="no-print rounded-xl border p-4 flex items-start gap-3 type-secondary"
              style={{
                backgroundColor: "var(--warning-soft)",
                borderColor: "var(--status-warn-border)",
              }}
            >
              <Database
                className="h-4 w-4 shrink-0 mt-0.5"
                style={{ color: "var(--warning-soft-text)" }}
              />
              <div className="space-y-1">
                <p
                  className="font-semibold"
                  style={{ color: "var(--warning-soft-text)" }}
                >
                  Tabelas base do CRM ainda não criadas
                </p>
                <p className="text-[var(--text-muted)]">
                  Execute{" "}
                  <code className="font-semibold text-[var(--text)]">
                    supabase/schema.sql
                  </code>{" "}
                  no SQL Editor do Supabase e clique em Atualizar.
                </p>
              </div>
            </div>
          )}

          {needsFinanceSchema && (
            <div
              className="no-print rounded-xl border p-4 flex items-start gap-3 type-secondary"
              style={{
                backgroundColor: "var(--warning-soft)",
                borderColor: "var(--status-warn-border)",
              }}
            >
              <Database
                className="h-4 w-4 shrink-0 mt-0.5"
                style={{ color: "var(--warning-soft-text)" }}
              />
              <div className="space-y-1">
                <p
                  className="font-semibold"
                  style={{ color: "var(--warning-soft-text)" }}
                >
                  Migração financeira inicial pendente
                </p>
                <p className="text-[var(--text-muted)]">
                  Execute{" "}
                  <code className="font-semibold text-[var(--text)]">
                    supabase/migrations/finance_and_proposals.sql
                  </code>{" "}
                  no SQL Editor do Supabase.
                </p>
              </div>
            </div>
          )}

          {needsV2Schema && (
            <div
              className="no-print rounded-xl border p-4 flex items-start gap-3 type-secondary"
              style={{
                backgroundColor: "var(--info-soft)",
                borderColor: "var(--border)",
              }}
            >
              <Database
                className="h-4 w-4 shrink-0 mt-0.5"
                style={{ color: "var(--info-soft-text)" }}
              />
              <div className="space-y-1">
                <p
                  className="font-semibold"
                  style={{ color: "var(--info-soft-text)" }}
                >
                  Migração v2 pronta para executar (Empresas, Tarefas e Contas do mês)
                </p>
                <p className="text-[var(--text-muted)]">
                  Seus dados atuais continuam funcionando normalmente. Para ativar
                  Empresas unificadas, histórico, Tarefas e Contas do mês, execute{" "}
                  <code className="font-semibold text-[var(--text)]">
                    supabase/migrations/20261214_crm_v2_evolution.sql
                  </code>{" "}
                  no SQL Editor do Supabase e clique em Atualizar.
                </p>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Overlays & Modais compartilhados */}
      <CommandPalette />
      <ShortcutsModal />

      <LeadSheetDrawer
        lead={selectedLead}
        onClose={() => setSelectedLeadId(null)}
        onUpdateLead={updateLead}
        onDeleteLead={deleteLead}
        onConvertLeadToProject={(lead) => {
          openNewProjectModal({ lead });
        }}
        onGenerateProposalFromLead={startProposalFromLead}
      />

      <NewLeadModal
        open={newLeadOpen}
        defaultStage={newLeadDefaultStage}
        onClose={closeNewLeadModal}
        onCreateLead={async (payload) => {
          await createLead(payload);
        }}
      />

      <CompanyFormModal
        open={newCompanyOpen}
        onClose={closeNewCompanyModal}
        onCreateCompany={createCompany}
      />

      <TaskFormModal />

      <ProjectFormModal
        open={projectModalOpen}
        editingProject={editingProject}
        convertingLead={convertingLead}
        convertingCompany={convertingCompany}
        onClose={closeProjectModal}
        onCreateProject={async (payload) => {
          await createProject(payload);
        }}
        onUpdateProject={updateProject}
      />

      <CompleteProjectModal
        project={completingProject}
        onClose={() => setCompletingProject(null)}
        onConfirmComplete={completeProjectAndActivateRecurring}
      />

      <ClientFormModal
        open={clientModalOpen}
        editingClient={editingClient}
        onClose={closeClientModal}
        onCreateClient={async (payload) => {
          await createClient(payload);
        }}
        onUpdateClient={updateClient}
      />

      <SupportTicketModal
        open={ticketModalOpen}
        clients={clients.filter((c) => c.active)}
        defaultClientId={ticketDefaultClientId}
        onClose={closeTicketModal}
        onCreateTicket={createTicket}
      />

      <div className="no-print">
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </div>
    </div>
  );
}
