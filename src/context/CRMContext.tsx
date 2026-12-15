"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { createClient as createSupabaseClient } from "@/lib/supabase/client";
import type { InitialCRMData } from "@/lib/crm-server";
import {
  addDaysISO,
  addMonthsISO,
  buildDateForMonthDay,
  getCurrentYearMonth,
  getTodayISO,
  normalizeCompanyName,
  normalizePhoneDigits,
} from "@/lib/format";
import { getFixedCostMonthlyBRL, isCostActiveInMode } from "@/lib/finance";
import type {
  AccountEntry,
  Company,
  FinanceSettings,
  FixedCost,
  Interaction,
  Lead,
  LeadStage,
  MigrationReviewItem,
  MigrationRun,
  Project,
  Proposal,
  RecurringClient,
  ServiceCatalogItem,
  SupportTicket,
  SystemStatus,
  Task,
  TaskStatus,
} from "@/types/database";
import type { ToastMessage } from "@/components/Toast";
import type { ProposalDraftSeed } from "@/components/ProposalsSection";

export interface ToastOptions {
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface CRMContextValue {
  userEmail: string;
  // Core + v2 state
  leads: Lead[];
  companies: Company[];
  effectiveCompanies: Company[];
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
  // Status
  syncing: boolean;
  loadError: string | null;
  needsSchema: boolean;
  needsFinanceSchema: boolean;
  needsV2Schema: boolean;
  // Global UI state
  toasts: ToastMessage[];
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
  // Shared modals/drawers
  newLeadOpen: boolean;
  newLeadDefaultStage: LeadStage;
  openNewLeadModal: (stage?: LeadStage) => void;
  closeNewLeadModal: () => void;
  newTaskOpen: boolean;
  newTaskDefaults: { companyId?: string; projectId?: string };
  openNewTaskModal: (defaults?: { companyId?: string; projectId?: string }) => void;
  closeNewTaskModal: () => void;
  newCompanyOpen: boolean;
  openNewCompanyModal: () => void;
  closeNewCompanyModal: () => void;
  projectModalOpen: boolean;
  editingProject: Project | null;
  convertingLead: Lead | null;
  convertingCompany: Company | null;
  openNewProjectModal: (options?: {
    lead?: Lead | null;
    company?: Company | null;
    project?: Project | null;
  }) => void;
  closeProjectModal: () => void;
  completingProject: Project | null;
  setCompletingProject: (project: Project | null) => void;
  clientModalOpen: boolean;
  editingClient: RecurringClient | null;
  openClientModal: (client?: RecurringClient | null) => void;
  closeClientModal: () => void;
  ticketModalOpen: boolean;
  ticketDefaultClientId: string | undefined;
  openTicketModal: (clientId?: string) => void;
  closeTicketModal: () => void;
  selectedLeadId: string | null;
  setSelectedLeadId: (id: string | null) => void;
  selectedLead: Lead | null;
  proposalDraftSeed: ProposalDraftSeed | null;
  clearProposalDraftSeed: () => void;
  startProposalFromLead: (lead: Lead) => void;
  startProposalFromCompany: (company: Company) => void;
  startProposalFromService: (service: ServiceCatalogItem) => void;
  // Actions
  pushToast: (
    type: "success" | "error",
    message: string,
    options?: ToastOptions
  ) => void;
  dismissToast: (id: string) => void;
  refreshAll: () => Promise<void>;
  signOut: () => Promise<void>;
  // Leads CRUD (kept synced with Companies)
  createLead: (
    payload: Omit<Lead, "id" | "created_at" | "updated_at">
  ) => Promise<Lead | null>;
  updateLead: (id: string, patch: Partial<Lead>) => Promise<void>;
  moveLead: (leadId: string, newStage: LeadStage, lossReason?: string) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  // Companies & Interactions CRUD
  createCompany: (
    payload: Omit<Company, "id" | "created_at" | "updated_at">
  ) => Promise<Company | null>;
  updateCompany: (id: string, patch: Partial<Company>) => Promise<void>;
  deleteCompany: (id: string) => Promise<void>;
  createInteraction: (
    payload: Omit<Interaction, "id" | "created_at">
  ) => Promise<Interaction | null>;
  resolveMigrationReview: (id: string, mergeIntoCompanyId?: string) => Promise<void>;
  // Tasks CRUD
  createTask: (
    payload: Omit<Task, "id" | "created_at" | "updated_at">
  ) => Promise<Task | null>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  toggleTaskComplete: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  // Accounts CRUD
  createAccount: (
    payload: Omit<AccountEntry, "id" | "created_at" | "updated_at">
  ) => Promise<AccountEntry | null>;
  updateAccount: (id: string, patch: Partial<AccountEntry>) => Promise<void>;
  toggleAccountPaid: (entry: AccountEntry) => Promise<void>;
  deleteAccount: (id: string) => Promise<void>;
  generateMonthlyAccountsFromRecurring: (yearMonth: string) => Promise<number>;
  generateMonthlyAccountsFromFixedCosts: (yearMonth: string) => Promise<number>;
  // Projects CRUD
  createProject: (
    payload: Omit<Project, "id" | "created_at" | "updated_at">
  ) => Promise<Project | null>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  completeProjectAndActivateRecurring: (
    project: Project,
    recurringPayload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  // Recurring & Tickets CRUD
  createClient: (
    payload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
  ) => Promise<RecurringClient | null>;
  updateClient: (id: string, patch: Partial<RecurringClient>) => Promise<void>;
  togglePayment: (client: RecurringClient) => Promise<void>;
  cycleSystemStatus: (client: RecurringClient) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  createTicket: (
    payload: Omit<SupportTicket, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  toggleTicketStatus: (ticket: SupportTicket) => Promise<void>;
  deleteTicket: (id: string) => Promise<void>;
  // Finance, Services & Proposals CRUD
  saveFinanceSettings: (patch: Partial<FinanceSettings>) => Promise<void>;
  createFixedCost: (
    payload: Omit<FixedCost, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  updateFixedCost: (id: string, patch: Partial<FixedCost>) => Promise<void>;
  deleteFixedCost: (id: string) => Promise<void>;
  createService: (
    payload: Omit<ServiceCatalogItem, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  updateService: (
    id: string,
    patch: Partial<ServiceCatalogItem>
  ) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  createProposal: (
    payload: Omit<Proposal, "id" | "created_at" | "updated_at">
  ) => Promise<Proposal | null>;
  updateProposal: (id: string, patch: Partial<Proposal>) => Promise<void>;
  deleteProposal: (id: string) => Promise<void>;
}

const CRMContext = createContext<CRMContextValue | null>(null);

export function CRMProvider({
  initialData,
  children,
}: {
  initialData: InitialCRMData;
  children: ReactNode;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseClient(), []);

  const [leads, setLeads] = useState<Lead[]>(initialData.leads);
  const [companies, setCompanies] = useState<Company[]>(initialData.companies);
  const [interactions, setInteractions] = useState<Interaction[]>(
    initialData.interactions
  );
  const [tasks, setTasks] = useState<Task[]>(initialData.tasks);
  const [accounts, setAccounts] = useState<AccountEntry[]>(
    initialData.accounts
  );
  const [projects, setProjects] = useState<Project[]>(initialData.projects);
  const [clients, setClients] = useState<RecurringClient[]>(
    initialData.clients
  );
  const [tickets, setTickets] = useState<SupportTicket[]>(initialData.tickets);
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings>(
    initialData.financeSettings
  );
  const [fixedCosts, setFixedCosts] = useState<FixedCost[]>(
    initialData.fixedCosts
  );
  const [services, setServices] = useState<ServiceCatalogItem[]>(
    initialData.services
  );
  const [proposals, setProposals] = useState<Proposal[]>(initialData.proposals);
  const [migrationRun, setMigrationRun] = useState<MigrationRun | null>(
    initialData.migrationRun
  );
  const [migrationReviews, setMigrationReviews] = useState<
    MigrationReviewItem[]
  >(initialData.migrationReviews);

  const [syncing, setSyncing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [needsSchema, setNeedsSchema] = useState(initialData.schemaMissing);
  const [needsFinanceSchema, setNeedsFinanceSchema] = useState(
    initialData.financeSchemaMissing
  );
  const [needsV2Schema, setNeedsV2Schema] = useState(
    initialData.v2SchemaMissing
  );

  // Global overlays & modal states
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const [newLeadDefaultStage, setNewLeadDefaultStage] =
    useState<LeadStage>("mapeado");
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskDefaults, setNewTaskDefaults] = useState<{
    companyId?: string;
    projectId?: string;
  }>({});
  const [newCompanyOpen, setNewCompanyOpen] = useState(false);

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [convertingLead, setConvertingLead] = useState<Lead | null>(null);
  const [convertingCompany, setConvertingCompany] = useState<Company | null>(
    null
  );
  const [completingProject, setCompletingProject] = useState<Project | null>(
    null
  );

  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<RecurringClient | null>(
    null
  );
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [ticketDefaultClientId, setTicketDefaultClientId] = useState<
    string | undefined
  >(undefined);
  const [proposalDraftSeed, setProposalDraftSeed] =
    useState<ProposalDraftSeed | null>(null);

  const pushToast = useCallback(
    (
      type: "success" | "error",
      message: string,
      options?: ToastOptions
    ) => {
      const id = String(Date.now() + Math.random());
      setToasts((prev) => [
        ...prev,
        {
          id,
          type,
          message,
          actionLabel: options?.actionLabel,
          onAction: options?.onAction,
        },
      ]);
      const delay = options?.durationMs ?? (options?.onAction ? 6000 : 3400);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, delay);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * Unified Companies list:
   * - When v2 `companies` table is migrated and populated, returns `companies`.
   * - Before SQL migration runs, projects existing `leads` + unmatched `clients_recurring`
   *   so `/clientes` and `/clientes/[id]` work smoothly without losing a single record.
   */
  const effectiveCompanies = useMemo<Company[]>(() => {
    if (!needsV2Schema && companies.length > 0) {
      return companies;
    }
    const projected: Company[] = leads.map((l) => ({
      id: l.company_id || l.id,
      legacy_lead_id: l.id,
      name: l.company_name,
      niche: l.niche,
      contact_name: l.decision_maker,
      whatsapp: l.phone,
      instagram_url: l.instagram_url,
      website_url: l.website_url,
      has_website:
        l.has_website ??
        Boolean(l.website_url && l.website_url.trim().length > 0),
      origin: l.origin ?? "outro",
      stage: l.stage,
      pain_points: l.pain_points ?? [],
      setup_value: Number(l.setup_value || 0),
      monthly_value: Number(l.monthly_value || 0),
      next_followup_date: l.next_followup_date,
      next_action: l.next_action ?? null,
      loss_reason: l.loss_reason ?? null,
      notes: null,
      notes_history: l.notes_history ?? [],
      created_at: l.created_at,
      updated_at: l.updated_at,
    }));

    const seenNames = new Set(projected.map((c) => normalizeCompanyName(c.name)));
    const seenPhones = new Set(
      projected
        .map((c) => normalizePhoneDigits(c.whatsapp))
        .filter((p) => p.length >= 8)
    );

    for (const rc of clients) {
      const normName = normalizeCompanyName(rc.client_name);
      const normPhone = normalizePhoneDigits(rc.phone);
      if (
        (normName && seenNames.has(normName)) ||
        (normPhone.length >= 8 && seenPhones.has(normPhone))
      ) {
        continue;
      }
      projected.push({
        id: rc.company_id || rc.id,
        legacy_lead_id: null,
        name: rc.client_name,
        niche: "Comércio",
        contact_name: rc.contact_name || rc.client_name,
        whatsapp: rc.phone,
        instagram_url: null,
        website_url: rc.live_url,
        has_website: Boolean(rc.live_url),
        origin: "outro",
        stage: "fechado",
        pain_points: [],
        setup_value: 0,
        monthly_value: Number(rc.monthly_value || 0),
        next_followup_date: null,
        next_action: null,
        loss_reason: null,
        notes: null,
        notes_history: [],
        created_at: rc.created_at,
        updated_at: rc.updated_at,
      });
    }

    return projected;
  }, [needsV2Schema, companies, leads, clients]);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  const isMissingTable = (err: { code?: string } | null) =>
    err?.code === "42P01" || err?.code === "PGRST205";

  const refreshAll = useCallback(async () => {
    setSyncing(true);
    setLoadError(null);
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
        companiesRes,
        interactionsRes,
        tasksRes,
        accountsRes,
        migrationRunRes,
        migrationReviewsRes,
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
        supabase
          .from("companies")
          .select("*")
          .order("updated_at", { ascending: false }),
        supabase
          .from("interactions")
          .select("*")
          .order("occurred_at", { ascending: false }),
        supabase
          .from("tasks")
          .select("*")
          .order("due_date", { ascending: true }),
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

      const coreError =
        leadsRes.error ||
        projectsRes.error ||
        clientsRes.error ||
        ticketsRes.error;

      if (coreError) {
        if (isMissingTable(coreError)) setNeedsSchema(true);
        setLoadError(coreError.message);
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
        if (isMissingTable(finError)) setNeedsFinanceSchema(true);
      } else {
        setNeedsFinanceSchema(false);
        if (financeSettingsRes.data) {
          setFinanceSettings(financeSettingsRes.data as FinanceSettings);
        }
        setFixedCosts((fixedCostsRes.data as FixedCost[]) ?? []);
        setServices((servicesRes.data as ServiceCatalogItem[]) ?? []);
        setProposals((proposalsRes.data as Proposal[]) ?? []);
      }

      const v2Error =
        companiesRes.error ||
        interactionsRes.error ||
        tasksRes.error ||
        accountsRes.error;
      if (v2Error) {
        if (isMissingTable(v2Error)) setNeedsV2Schema(true);
      } else {
        setNeedsV2Schema(false);
        setCompanies((companiesRes.data as Company[]) ?? []);
        setInteractions((interactionsRes.data as Interaction[]) ?? []);
        setTasks((tasksRes.data as Task[]) ?? []);
        setAccounts((accountsRes.data as AccountEntry[]) ?? []);
        if (!migrationRunRes.error) {
          setMigrationRun((migrationRunRes.data as MigrationRun | null) ?? null);
        }
        if (!migrationReviewsRes.error) {
          setMigrationReviews(
            (migrationReviewsRes.data as MigrationReviewItem[]) ?? []
          );
        }
      }

      pushToast("success", "Dados atualizados.");
    } finally {
      setSyncing(false);
    }
  }, [supabase, pushToast]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }, [supabase, router]);

  // ==================== LEADS CRUD ====================
  const createLead = useCallback(
    async (
      payload: Omit<Lead, "id" | "created_at" | "updated_at">
    ): Promise<Lead | null> => {
      const { data, error } = await supabase
        .from("leads")
        .insert(payload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Falha ao criar lead: ${error.message}`);
        return null;
      }

      const created = data as Lead;
      setLeads((prev) => [created, ...prev]);

      // Sincroniza automaticamente na tabela companies quando v2 já existe
      if (!needsV2Schema) {
        const { data: compData } = await supabase
          .from("companies")
          .insert({
            legacy_lead_id: created.id,
            name: created.company_name,
            niche: created.niche,
            contact_name: created.decision_maker,
            whatsapp: created.phone,
            instagram_url: created.instagram_url,
            website_url: created.website_url,
            has_website: Boolean(
              created.website_url && created.website_url.trim().length > 0
            ),
            origin: created.origin ?? "outro",
            stage: created.stage,
            pain_points: created.pain_points,
            setup_value: created.setup_value,
            monthly_value: created.monthly_value,
            next_followup_date: created.next_followup_date,
            next_action: created.next_action ?? null,
            notes_history: created.notes_history,
          })
          .select()
          .single();

        if (compData) {
          const comp = compData as Company;
          setCompanies((prev) => [comp, ...prev]);
          await supabase
            .from("leads")
            .update({ company_id: comp.id })
            .eq("id", created.id);
          setLeads((prev) =>
            prev.map((l) =>
              l.id === created.id ? { ...l, company_id: comp.id } : l
            )
          );
        }
      }

      pushToast("success", `"${payload.company_name}" adicionado.`);
      return created;
    },
    [supabase, needsV2Schema, pushToast]
  );

  const updateLead = useCallback(
    async (id: string, patch: Partial<Lead>) => {
      const previous = leads;
      const target = leads.find((l) => l.id === id);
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

      const updated = data as Lead;
      setLeads((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );

      // Mantém Company espelhada
      if (!needsV2Schema && target?.company_id) {
        const companyPatch: Partial<Company> = {};
        if (patch.company_name !== undefined)
          companyPatch.name = patch.company_name;
        if (patch.decision_maker !== undefined)
          companyPatch.contact_name = patch.decision_maker;
        if (patch.phone !== undefined) companyPatch.whatsapp = patch.phone;
        if (patch.niche !== undefined) companyPatch.niche = patch.niche;
        if (patch.stage !== undefined) companyPatch.stage = patch.stage;
        if (patch.setup_value !== undefined)
          companyPatch.setup_value = patch.setup_value;
        if (patch.monthly_value !== undefined)
          companyPatch.monthly_value = patch.monthly_value;
        if (patch.next_followup_date !== undefined)
          companyPatch.next_followup_date = patch.next_followup_date;
        if (patch.instagram_url !== undefined)
          companyPatch.instagram_url = patch.instagram_url;
        if (patch.website_url !== undefined) {
          companyPatch.website_url = patch.website_url;
          companyPatch.has_website = Boolean(patch.website_url?.trim());
        }
        if (patch.pain_points !== undefined)
          companyPatch.pain_points = patch.pain_points;
        if (patch.notes_history !== undefined)
          companyPatch.notes_history = patch.notes_history;
        if (patch.next_action !== undefined)
          companyPatch.next_action = patch.next_action ?? null;
        if (patch.loss_reason !== undefined)
          companyPatch.loss_reason = patch.loss_reason ?? null;
        if (patch.origin !== undefined && patch.origin)
          companyPatch.origin = patch.origin;

        if (Object.keys(companyPatch).length > 0) {
          const { data: compData } = await supabase
            .from("companies")
            .update(companyPatch)
            .eq("id", target.company_id)
            .select()
            .single();
          if (compData) {
            setCompanies((prev) =>
              prev.map((c) =>
                c.id === target.company_id ? (compData as Company) : c
              )
            );
          }
        }
      }

      pushToast("success", "Alterações salvas.");
    },
    [leads, supabase, needsV2Schema, pushToast]
  );

  const moveLead = useCallback(
    async (leadId: string, newStage: LeadStage, lossReason?: string) => {
      const previous = leads;
      const target = leads.find((l) => l.id === leadId);
      setLeads((prev) =>
        prev.map((l) =>
          l.id === leadId
            ? {
                ...l,
                stage: newStage,
                loss_reason:
                  lossReason !== undefined ? lossReason : l.loss_reason,
              }
            : l
        )
      );

      const { error } = await supabase
        .from("leads")
        .update({ stage: newStage })
        .eq("id", leadId);

      if (error) {
        setLeads(previous);
        pushToast("error", `Não foi possível mover: ${error.message}`);
        return;
      }

      if (!needsV2Schema && target?.company_id) {
        const companyPatch: Partial<Company> = { stage: newStage };
        if (lossReason !== undefined) companyPatch.loss_reason = lossReason;
        await supabase
          .from("companies")
          .update(companyPatch)
          .eq("id", target.company_id);
        setCompanies((prev) =>
          prev.map((c) =>
            c.id === target.company_id ? { ...c, ...companyPatch } : c
          )
        );
      }
    },
    [leads, supabase, needsV2Schema, pushToast]
  );

  const deleteLead = useCallback(
    async (id: string) => {
      const previous = leads;
      setLeads((prev) => prev.filter((l) => l.id !== id));

      const { error } = await supabase.from("leads").delete().eq("id", id);
      if (error) {
        setLeads(previous);
        pushToast("error", `Erro ao excluir lead: ${error.message}`);
        return;
      }
      pushToast("success", "Lead removido.");
    },
    [leads, supabase, pushToast]
  );

  // ==================== COMPANIES & INTERACTIONS CRUD ====================
  const createCompany = useCallback(
    async (
      payload: Omit<Company, "id" | "created_at" | "updated_at">
    ): Promise<Company | null> => {
      if (needsV2Schema) {
        // Fallback seguro antes da migração SQL: salva como lead
        const createdLead = await createLead({
          company_name: payload.name,
          decision_maker: payload.contact_name || payload.name,
          phone: payload.whatsapp,
          niche: payload.niche || "Comércio",
          pain_points: payload.pain_points,
          stage: payload.stage,
          setup_value: payload.setup_value,
          monthly_value: payload.monthly_value,
          next_followup_date: payload.next_followup_date,
          instagram_url: payload.instagram_url,
          website_url: payload.website_url,
          notes_history: payload.notes_history,
          position: 0,
        });
        if (!createdLead) return null;
        return {
          ...payload,
          id: createdLead.id,
          legacy_lead_id: createdLead.id,
          created_at: createdLead.created_at,
          updated_at: createdLead.updated_at,
        };
      }

      const { data, error } = await supabase
        .from("companies")
        .insert(payload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao cadastrar empresa: ${error.message}`);
        return null;
      }

      const created = data as Company;
      setCompanies((prev) => [created, ...prev]);

      // Espelha também na tabela leads para compatibilidade
      const { data: leadData } = await supabase
        .from("leads")
        .insert({
          company_id: created.id,
          company_name: created.name,
          decision_maker: created.contact_name || created.name,
          phone: created.whatsapp,
          niche: created.niche,
          pain_points: created.pain_points,
          stage: created.stage,
          setup_value: created.setup_value,
          monthly_value: created.monthly_value,
          next_followup_date: created.next_followup_date,
          instagram_url: created.instagram_url,
          website_url: created.website_url,
          notes_history: created.notes_history,
          position: 0,
        })
        .select()
        .single();
      if (leadData) {
        setLeads((prev) => [leadData as Lead, ...prev]);
      }

      pushToast("success", `"${created.name}" cadastrada.`);
      return created;
    },
    [needsV2Schema, createLead, supabase, pushToast]
  );

  const updateCompany = useCallback(
    async (id: string, patch: Partial<Company>) => {
      if (needsV2Schema) {
        // Fallback antes da migração SQL
        const matchLead = leads.find((l) => l.id === id || l.company_id === id);
        if (matchLead) {
          await updateLead(matchLead.id, {
            company_name: patch.name,
            decision_maker: patch.contact_name,
            phone: patch.whatsapp,
            niche: patch.niche,
            stage: patch.stage,
            setup_value: patch.setup_value,
            monthly_value: patch.monthly_value,
            next_followup_date: patch.next_followup_date,
            instagram_url: patch.instagram_url,
            website_url: patch.website_url,
            pain_points: patch.pain_points,
            notes_history: patch.notes_history,
          });
        }
        return;
      }

      const previous = companies;
      const existing = companies.find((c) => c.id === id);
      setCompanies((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
      );

      const { data, error } = await supabase
        .from("companies")
        .update(patch)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        setCompanies(previous);
        pushToast("error", `Erro ao atualizar empresa: ${error.message}`);
        return;
      }

      const updated = data as Company;
      setCompanies((prev) => prev.map((c) => (c.id === id ? updated : c)));

      // Registra mudança de etapa no histórico de interações
      if (patch.stage && existing && patch.stage !== existing.stage) {
        const { data: interData } = await supabase
          .from("interactions")
          .insert({
            company_id: id,
            type: "mudanca_etapa",
            summary: `Etapa alterada para ${patch.stage}${
              patch.loss_reason ? ` — Motivo: ${patch.loss_reason}` : ""
            }`,
            occurred_at: new Date().toISOString(),
          })
          .select()
          .single();
        if (interData) {
          setInteractions((prev) => [interData as Interaction, ...prev]);
        }
      }

      // Mantém lead espelhado sincronizado
      const linkedLead = leads.find(
        (l) => l.company_id === id || l.id === existing?.legacy_lead_id
      );
      if (linkedLead) {
        const leadPatch: Partial<Lead> = {};
        if (patch.name !== undefined) leadPatch.company_name = patch.name;
        if (patch.contact_name !== undefined)
          leadPatch.decision_maker = patch.contact_name;
        if (patch.whatsapp !== undefined) leadPatch.phone = patch.whatsapp;
        if (patch.niche !== undefined) leadPatch.niche = patch.niche;
        if (patch.stage !== undefined) leadPatch.stage = patch.stage;
        if (patch.setup_value !== undefined)
          leadPatch.setup_value = patch.setup_value;
        if (patch.monthly_value !== undefined)
          leadPatch.monthly_value = patch.monthly_value;
        if (patch.next_followup_date !== undefined)
          leadPatch.next_followup_date = patch.next_followup_date;
        if (patch.instagram_url !== undefined)
          leadPatch.instagram_url = patch.instagram_url;
        if (patch.website_url !== undefined)
          leadPatch.website_url = patch.website_url;
        if (patch.pain_points !== undefined)
          leadPatch.pain_points = patch.pain_points;

        if (Object.keys(leadPatch).length > 0) {
          await supabase
            .from("leads")
            .update(leadPatch)
            .eq("id", linkedLead.id);
          setLeads((prev) =>
            prev.map((l) =>
              l.id === linkedLead.id ? { ...l, ...leadPatch } : l
            )
          );
        }
      }

      pushToast("success", "Empresa atualizada.");
    },
    [needsV2Schema, companies, leads, supabase, updateLead, pushToast]
  );

  const deleteCompany = useCallback(
    async (id: string) => {
      if (needsV2Schema) {
        await deleteLead(id);
        return;
      }
      const previous = companies;
      const target = companies.find((c) => c.id === id);
      setCompanies((prev) => prev.filter((c) => c.id !== id));

      const { error } = await supabase.from("companies").delete().eq("id", id);
      if (error) {
        setCompanies(previous);
        pushToast("error", `Erro ao excluir empresa: ${error.message}`);
        return;
      }
      pushToast("success", `"${target?.name ?? "Empresa"}" excluída.`);
    },
    [needsV2Schema, companies, supabase, deleteLead, pushToast]
  );

  const createInteraction = useCallback(
    async (
      payload: Omit<Interaction, "id" | "created_at">
    ): Promise<Interaction | null> => {
      if (needsV2Schema) {
        const linkedLead = leads.find(
          (l) => l.id === payload.company_id || l.company_id === payload.company_id
        );
        if (linkedLead) {
          const nextNotes = [
            {
              id: `note-${Date.now()}`,
              content: `[${payload.type.toUpperCase()}] ${payload.summary}${
                payload.next_action ? ` · Próxima ação: ${payload.next_action}` : ""
              }`,
              created_at: payload.occurred_at || new Date().toISOString(),
            },
            ...(linkedLead.notes_history ?? []),
          ];
          await updateLead(linkedLead.id, {
            notes_history: nextNotes,
            ...(payload.next_action_date
              ? { next_followup_date: payload.next_action_date }
              : {}),
          });
          const synthetic: Interaction = {
            id: `local-${Date.now()}`,
            created_at: new Date().toISOString(),
            ...payload,
          };
          setInteractions((prev) => [synthetic, ...prev]);
          return synthetic;
        }
        pushToast(
          "error",
          "Execute a migração v2 no Supabase para salvar interações no histórico."
        );
        return null;
      }

      const { data, error } = await supabase
        .from("interactions")
        .insert(payload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao registrar contato: ${error.message}`);
        return null;
      }

      const created = data as Interaction;
      setInteractions((prev) => [created, ...prev]);

      // Regra: registrar interação atualiza o follow-up e a próxima ação da empresa
      const companyPatch: Partial<Company> = {};
      if (payload.next_action_date) {
        companyPatch.next_followup_date = payload.next_action_date;
      }
      if (payload.next_action) {
        companyPatch.next_action = payload.next_action;
      }
      if (Object.keys(companyPatch).length > 0) {
        await updateCompany(payload.company_id, companyPatch);
      } else {
        pushToast("success", "Contato registrado no histórico.");
      }

      return created;
    },
    [needsV2Schema, leads, updateLead, supabase, updateCompany, pushToast]
  );

  const resolveMigrationReview = useCallback(
    async (id: string, mergeIntoCompanyId?: string) => {
      const item = migrationReviews.find((r) => r.id === id);
      if (!item) return;

      if (mergeIntoCompanyId) {
        if (item.source_table === "clients_recurring") {
          await supabase
            .from("clients_recurring")
            .update({ company_id: mergeIntoCompanyId })
            .eq("id", item.source_id);
        } else if (item.source_table === "projects") {
          await supabase
            .from("projects")
            .update({ company_id: mergeIntoCompanyId })
            .eq("id", item.source_id);
        } else if (item.source_table === "proposals") {
          await supabase
            .from("proposals")
            .update({ company_id: mergeIntoCompanyId })
            .eq("id", item.source_id);
        }
      }

      const { error } = await supabase
        .from("migration_review_queue")
        .update({ resolved: true })
        .eq("id", id);

      if (error) {
        pushToast("error", `Erro ao resolver revisão: ${error.message}`);
        return;
      }

      setMigrationReviews((prev) => prev.filter((r) => r.id !== id));
      pushToast(
        "success",
        mergeIntoCompanyId
          ? "Registro vinculado à empresa selecionada."
          : "Item mantido separado e marcado como revisado."
      );
    },
    [migrationReviews, supabase, pushToast]
  );

  // ==================== TASKS CRUD ====================
  const createTask = useCallback(
    async (
      payload: Omit<Task, "id" | "created_at" | "updated_at">
    ): Promise<Task | null> => {
      if (needsV2Schema) {
        pushToast(
          "error",
          "Execute a migração v2 no Supabase para criar tarefas."
        );
        return null;
      }

      const initialHistory = payload.history?.length
        ? payload.history
        : [
            {
              id: String(Date.now()),
              action: "Tarefa criada",
              at: new Date().toISOString(),
            },
          ];

      const { data, error } = await supabase
        .from("tasks")
        .insert({ ...payload, history: initialHistory })
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao criar tarefa: ${error.message}`);
        return null;
      }

      const created = data as Task;
      setTasks((prev) => [created, ...prev]);
      pushToast("success", `Tarefa "${created.title}" criada.`);
      return created;
    },
    [needsV2Schema, supabase, pushToast]
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<Task>) => {
      const previous = tasks;
      const existing = tasks.find((t) => t.id === id);
      const nextHistory = [...(existing?.history ?? [])];

      if (patch.status && existing && patch.status !== existing.status) {
        const labels: Record<TaskStatus, string> = {
          a_fazer: "A fazer",
          em_andamento: "Em andamento",
          aguardando: "Aguardando",
          concluida: "Concluída",
        };
        nextHistory.unshift({
          id: String(Date.now()),
          action: `Status alterado para ${labels[patch.status]}`,
          at: new Date().toISOString(),
        });
      }

      const finalPatch: Partial<Task> = {
        ...patch,
        ...(patch.status && existing && patch.status !== existing.status
          ? {
              history: nextHistory,
              completed_at:
                patch.status === "concluida" ? new Date().toISOString() : null,
            }
          : {}),
      };

      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...finalPatch } : t))
      );

      const { data, error } = await supabase
        .from("tasks")
        .update(finalPatch)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        setTasks(previous);
        pushToast("error", `Erro ao atualizar tarefa: ${error.message}`);
        return;
      }

      setTasks((prev) =>
        prev.map((t) => (t.id === id ? (data as Task) : t))
      );
    },
    [tasks, supabase, pushToast]
  );

  const toggleTaskComplete = useCallback(
    async (task: Task) => {
      const nextStatus: TaskStatus =
        task.status === "concluida" ? "a_fazer" : "concluida";
      await updateTask(task.id, { status: nextStatus });

      // Tarefa recorrente concluída gera a próxima ocorrência automaticamente
      if (nextStatus === "concluida" && task.recurrence !== "nenhuma") {
        const baseDate = task.due_date || getTodayISO();
        const nextDue =
          task.recurrence === "diaria"
            ? addDaysISO(1, baseDate)
            : task.recurrence === "semanal"
            ? addDaysISO(7, baseDate)
            : addMonthsISO(1, baseDate);

        await createTask({
          title: task.title,
          description: task.description,
          status: "a_fazer",
          priority: task.priority,
          due_date: nextDue,
          due_time: task.due_time,
          estimate_minutes: task.estimate_minutes,
          tags: task.tags,
          checklist: task.checklist.map((item) => ({ ...item, done: false })),
          company_id: task.company_id,
          project_id: task.project_id,
          recurrence: task.recurrence,
          history: [
            {
              id: String(Date.now()),
              action: `Gerada automaticamente por recorrência (${task.recurrence})`,
              at: new Date().toISOString(),
            },
          ],
          completed_at: null,
        });
      }
    },
    [updateTask, createTask]
  );

  const deleteTask = useCallback(
    async (id: string) => {
      const previous = tasks;
      const removed = tasks.find((t) => t.id === id);
      setTasks((prev) => prev.filter((t) => t.id !== id));

      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) {
        setTasks(previous);
        pushToast("error", `Erro ao excluir tarefa: ${error.message}`);
        return;
      }

      pushToast("success", `Tarefa "${removed?.title ?? ""}" excluída.`, {
        actionLabel: "Desfazer",
        onAction: async () => {
          if (!removed) return;
          const { id: _id, created_at: _c, updated_at: _u, ...rest } = removed;
          await createTask(rest);
        },
      });
    },
    [tasks, supabase, pushToast, createTask]
  );

  // ==================== ACCOUNTS (CONTAS DO MÊS) CRUD ====================
  const createAccount = useCallback(
    async (
      payload: Omit<AccountEntry, "id" | "created_at" | "updated_at">
    ): Promise<AccountEntry | null> => {
      if (needsV2Schema) {
        pushToast(
          "error",
          "Execute a migração v2 no Supabase para salvar contas do mês."
        );
        return null;
      }

      const { data, error } = await supabase
        .from("accounts")
        .insert(payload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao criar lançamento: ${error.message}`);
        return null;
      }

      const created = data as AccountEntry;
      setAccounts((prev) =>
        [...prev, created].sort((a, b) => a.due_date.localeCompare(b.due_date))
      );
      pushToast("success", `"${created.description}" lançado.`);
      return created;
    },
    [needsV2Schema, supabase, pushToast]
  );

  const updateAccount = useCallback(
    async (id: string, patch: Partial<AccountEntry>) => {
      const previous = accounts;
      setAccounts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...patch } : a))
      );

      const { data, error } = await supabase
        .from("accounts")
        .update(patch)
        .eq("id", id)
        .select()
        .single();

      if (error) {
        setAccounts(previous);
        pushToast("error", `Erro ao atualizar lançamento: ${error.message}`);
        return;
      }

      setAccounts((prev) =>
        prev.map((a) => (a.id === id ? (data as AccountEntry) : a))
      );
    },
    [accounts, supabase, pushToast]
  );

  const toggleAccountPaid = useCallback(
    async (entry: AccountEntry) => {
      const wasPaid = entry.status === "pago";
      const nextStatus = wasPaid ? "pendente" : "pago";
      const nextPaidAt = wasPaid ? null : new Date().toISOString();

      await updateAccount(entry.id, {
        status: nextStatus,
        paid_at: nextPaidAt,
      });

      // Se for mensalidade de recorrência, sincroniza status de pagamento do cliente
      if (entry.recurring_id && entry.reference_month === getCurrentYearMonth()) {
        const linked = clients.find((c) => c.id === entry.recurring_id);
        if (linked) {
          await supabase
            .from("clients_recurring")
            .update({
              payment_status: nextStatus === "pago" ? "pago" : "pendente",
              last_paid_month:
                nextStatus === "pago"
                  ? entry.reference_month
                  : linked.last_paid_month,
            })
            .eq("id", linked.id);
          setClients((prev) =>
            prev.map((c) =>
              c.id === linked.id
                ? {
                    ...c,
                    payment_status: nextStatus === "pago" ? "pago" : "pendente",
                    last_paid_month:
                      nextStatus === "pago"
                        ? entry.reference_month
                        : c.last_paid_month,
                  }
                : c
            )
          );
        }
      }

      const verb =
        entry.type === "receber"
          ? nextStatus === "pago"
            ? "Recebido"
            : "Marcado como pendente"
          : nextStatus === "pago"
          ? "Pago"
          : "Marcado como pendente";

      pushToast("success", `${entry.description}: ${verb}.`, {
        actionLabel: "Desfazer",
        onAction: async () => {
          await updateAccount(entry.id, {
            status: entry.status,
            paid_at: entry.paid_at,
          });
        },
      });
    },
    [updateAccount, clients, supabase, pushToast]
  );

  const deleteAccount = useCallback(
    async (id: string) => {
      const previous = accounts;
      const removed = accounts.find((a) => a.id === id);
      setAccounts((prev) => prev.filter((a) => a.id !== id));

      const { error } = await supabase.from("accounts").delete().eq("id", id);
      if (error) {
        setAccounts(previous);
        pushToast("error", `Erro ao excluir lançamento: ${error.message}`);
        return;
      }

      pushToast("success", `"${removed?.description ?? "Lançamento"}" excluído.`, {
        actionLabel: "Desfazer",
        onAction: async () => {
          if (!removed) return;
          const { id: _id, created_at: _c, updated_at: _u, ...rest } = removed;
          await createAccount(rest);
        },
      });
    },
    [accounts, supabase, pushToast, createAccount]
  );

  const generateMonthlyAccountsFromRecurring = useCallback(
    async (yearMonth: string): Promise<number> => {
      if (needsV2Schema) {
        pushToast(
          "error",
          "Execute a migração v2 no Supabase para gerar contas do mês."
        );
        return 0;
      }

      const activeRecurring = clients.filter(
        (c) => c.active && c.plan_status !== "cancelado" && c.plan_status !== "pausado"
      );
      const existingKeys = new Set(
        accounts
          .filter((a) => a.recurring_id && a.reference_month === yearMonth)
          .map((a) => `${a.recurring_id}:${a.reference_month}`)
      );

      const toInsert: Omit<AccountEntry, "id" | "created_at" | "updated_at">[] =
        [];

      for (const rc of activeRecurring) {
        const key = `${rc.id}:${yearMonth}`;
        if (existingKeys.has(key)) continue;
        toInsert.push({
          type: "receber",
          description: `Mensalidade — ${rc.client_name}`,
          category: "Mensalidade",
          amount: Number(rc.monthly_value || 0),
          due_date: buildDateForMonthDay(yearMonth, rc.billing_day),
          status:
            yearMonth === getCurrentYearMonth() && rc.payment_status === "pago"
              ? "pago"
              : "pendente",
          paid_at:
            yearMonth === getCurrentYearMonth() && rc.payment_status === "pago"
              ? new Date().toISOString()
              : null,
          recurrence: "mensal",
          company_id: rc.company_id ?? null,
          recurring_id: rc.id,
          project_id: null,
          fixed_cost_id: null,
          reference_month: yearMonth,
          notes: rc.plan_service,
        });
      }

      if (toInsert.length === 0) {
        pushToast(
          "success",
          "Todas as mensalidades deste mês já estão lançadas."
        );
        return 0;
      }

      const { data, error } = await supabase
        .from("accounts")
        .insert(toInsert)
        .select();

      if (error) {
        pushToast("error", `Erro ao gerar mensalidades: ${error.message}`);
        return 0;
      }

      const created = (data as AccountEntry[]) ?? [];
      setAccounts((prev) =>
        [...prev, ...created].sort((a, b) =>
          a.due_date.localeCompare(b.due_date)
        )
      );
      pushToast(
        "success",
        `${created.length} ${
          created.length === 1
            ? "mensalidade gerada"
            : "mensalidades geradas"
        } sem duplicação.`
      );
      return created.length;
    },
    [needsV2Schema, clients, accounts, supabase, pushToast]
  );

  const generateMonthlyAccountsFromFixedCosts = useCallback(
    async (yearMonth: string): Promise<number> => {
      if (needsV2Schema) {
        pushToast(
          "error",
          "Execute a migração v2 no Supabase para gerar contas a pagar."
        );
        return 0;
      }

      const activeCosts = fixedCosts.filter((c) =>
        isCostActiveInMode(c, financeSettings.mode)
      );
      const existingKeys = new Set(
        accounts
          .filter((a) => a.fixed_cost_id && a.reference_month === yearMonth)
          .map((a) => `${a.fixed_cost_id}:${a.reference_month}`)
      );

      const categoryMap: Record<string, string> = {
        ferramentas: "Ferramentas",
        infra: "Infraestrutura",
        estrutura: "Estrutura",
        impostos: "Impostos",
      };

      const toInsert: Omit<AccountEntry, "id" | "created_at" | "updated_at">[] =
        [];

      for (const cost of activeCosts) {
        const key = `${cost.id}:${yearMonth}`;
        if (existingKeys.has(key)) continue;
        const amount = Number(
          getFixedCostMonthlyBRL(cost, financeSettings).toFixed(2)
        );
        toInsert.push({
          type: "pagar",
          description: cost.name,
          category: categoryMap[cost.category] ?? "Outros",
          amount,
          due_date: buildDateForMonthDay(yearMonth, 10),
          status: "pendente",
          paid_at: null,
          recurrence: "mensal",
          company_id: null,
          recurring_id: null,
          project_id: null,
          fixed_cost_id: cost.id,
          reference_month: yearMonth,
          notes: `Gerado do cenário ${
            financeSettings.mode === "enxuto" ? "Enxuto" : "Escala"
          }`,
        });
      }

      if (toInsert.length === 0) {
        pushToast(
          "success",
          "Todos os custos deste cenário já foram gerados para o mês."
        );
        return 0;
      }

      const { data, error } = await supabase
        .from("accounts")
        .insert(toInsert)
        .select();

      if (error) {
        pushToast("error", `Erro ao gerar contas a pagar: ${error.message}`);
        return 0;
      }

      const created = (data as AccountEntry[]) ?? [];
      setAccounts((prev) =>
        [...prev, ...created].sort((a, b) =>
          a.due_date.localeCompare(b.due_date)
        )
      );
      pushToast(
        "success",
        `${created.length} ${
          created.length === 1 ? "conta a pagar gerada" : "contas a pagar geradas"
        }.`
      );
      return created.length;
    },
    [needsV2Schema, fixedCosts, financeSettings, accounts, supabase, pushToast]
  );

  // ==================== PROJECTS CRUD ====================
  const createProject = useCallback(
    async (
      payload: Omit<Project, "id" | "created_at" | "updated_at">
    ): Promise<Project | null> => {
      // Remove optional v2 columns when v2 migration hasn't run yet
      const cleanPayload = needsV2Schema
        ? {
            lead_id: payload.lead_id,
            client_name: payload.client_name,
            decision_maker: payload.decision_maker,
            phone: payload.phone,
            project_type: ["Site Institucional", "Sistema Web", "Landing Page"].includes(
              payload.project_type
            )
              ? payload.project_type
              : "Site Institucional",
            setup_value: payload.setup_value,
            monthly_value: payload.monthly_value,
            start_date: payload.start_date,
            due_date: payload.due_date,
            status:
              payload.status === "entregue" || payload.status === "concluido"
                ? "concluido"
                : "em_producao",
            checklist: payload.checklist,
            github_url: payload.github_url,
            staging_url: payload.staging_url,
            notes: payload.notes,
          }
        : payload;

      const { data, error } = await supabase
        .from("projects")
        .insert(cleanPayload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao criar projeto: ${error.message}`);
        return null;
      }

      const created = data as Project;
      setProjects((prev) =>
        [created, ...prev].sort((a, b) => a.due_date.localeCompare(b.due_date))
      );
      pushToast("success", `"${payload.client_name}" em produção.`);
      return created;
    },
    [needsV2Schema, supabase, pushToast]
  );

  const updateProject = useCallback(
    async (id: string, patch: Partial<Project>) => {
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
    },
    [projects, supabase, pushToast]
  );

  const deleteProject = useCallback(
    async (id: string) => {
      const previous = projects;
      setProjects((prev) => prev.filter((p) => p.id !== id));

      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) {
        setProjects(previous);
        pushToast("error", `Erro ao excluir projeto: ${error.message}`);
        return;
      }
      pushToast("success", "Projeto excluído.");
    },
    [projects, supabase, pushToast]
  );

  const completeProjectAndActivateRecurring = useCallback(
    async (
      project: Project,
      recurringPayload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
    ) => {
      const completedChecklist = project.checklist.map((item) => ({
        ...item,
        done: true,
      }));

      const { data: updatedProj, error: projError } = await supabase
        .from("projects")
        .update({
          status: needsV2Schema ? "concluido" : "entregue",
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
        .insert({
          ...recurringPayload,
          ...(needsV2Schema ? {} : { company_id: project.company_id ?? null }),
        })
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
      pushToast("success", `${project.client_name} ativado em Recorrência.`);
    },
    [needsV2Schema, supabase, pushToast]
  );

  // ==================== RECURRING CLIENTS & TICKETS CRUD ====================
  const createClient = useCallback(
    async (
      payload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
    ): Promise<RecurringClient | null> => {
      const { data, error } = await supabase
        .from("clients_recurring")
        .insert(payload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao cadastrar cliente: ${error.message}`);
        return null;
      }

      const created = data as RecurringClient;
      setClients((prev) => [...prev, created]);
      pushToast("success", `"${payload.client_name}" adicionado à carteira.`);
      return created;
    },
    [supabase, pushToast]
  );

  const updateClient = useCallback(
    async (id: string, patch: Partial<RecurringClient>) => {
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
    },
    [clients, supabase, pushToast]
  );

  const togglePayment = useCallback(
    async (client: RecurringClient) => {
      const nextStatus =
        client.payment_status === "pago" ? "pendente" : "pago";
      const ym = getCurrentYearMonth();
      const lastPaidMonth = nextStatus === "pago" ? ym : client.last_paid_month;

      await updateClient(client.id, {
        payment_status: nextStatus,
        last_paid_month: lastPaidMonth,
      });

      // Sincroniza ou cria lançamento na tabela accounts (para refletir no histórico da empresa e no realizado do DRE)
      if (!needsV2Schema) {
        const existingAcc = accounts.find(
          (a) => a.recurring_id === client.id && a.reference_month === ym
        );
        if (existingAcc) {
          await updateAccount(existingAcc.id, {
            status: nextStatus === "pago" ? "pago" : "pendente",
            paid_at: nextStatus === "pago" ? new Date().toISOString() : null,
          });
        } else if (nextStatus === "pago") {
          const { data: createdAcc } = await supabase
            .from("accounts")
            .insert({
              type: "receber",
              description: `Mensalidade — ${client.client_name}`,
              category: "Mensalidade",
              amount: Number(client.monthly_value || 0),
              due_date: buildDateForMonthDay(ym, client.billing_day),
              status: "pago",
              paid_at: new Date().toISOString(),
              recurrence: "mensal",
              company_id: client.company_id ?? null,
              recurring_id: client.id,
              project_id: null,
              fixed_cost_id: null,
              reference_month: ym,
              notes: client.plan_service,
            })
            .select()
            .single();
          if (createdAcc) {
            setAccounts((prev) => [...prev, createdAcc as AccountEntry]);
          }
        }
      }

      pushToast(
        "success",
        `${client.client_name}: ${
          nextStatus === "pago" ? "Recebido" : "Pendente"
        }.`,
        {
          actionLabel: "Desfazer",
          onAction: async () => {
            await updateClient(client.id, {
              payment_status: client.payment_status,
              last_paid_month: client.last_paid_month,
            });
          },
        }
      );
    },
    [updateClient, needsV2Schema, accounts, updateAccount, supabase, pushToast]
  );

  const cycleSystemStatus = useCallback(
    async (client: RecurringClient) => {
      const order: SystemStatus[] = ["online", "manutencao", "instavel"];
      const next =
        order[(order.indexOf(client.system_status) + 1) % order.length];
      await updateClient(client.id, { system_status: next });
    },
    [updateClient]
  );

  const deleteClient = useCallback(
    async (id: string) => {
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
      pushToast("success", "Recorrência removida.");
    },
    [clients, supabase, pushToast]
  );

  const createTicket = useCallback(
    async (payload: Omit<SupportTicket, "id" | "created_at" | "updated_at">) => {
      const linked = clients.find((c) => c.id === payload.client_id);
      const insertPayload = needsV2Schema
        ? {
            client_id: payload.client_id,
            title: payload.title,
            description: payload.description,
            priority: payload.priority,
            status: payload.status,
            opened_at: payload.opened_at,
            resolved_at: payload.resolved_at,
          }
        : {
            ...payload,
            company_id: payload.company_id ?? linked?.company_id ?? null,
          };

      const { data, error } = await supabase
        .from("support_tickets")
        .insert(insertPayload)
        .select()
        .single();

      if (error) {
        pushToast("error", `Erro ao abrir chamado: ${error.message}`);
        return;
      }

      setTickets((prev) => [data as SupportTicket, ...prev]);
      pushToast("success", "Chamado registrado.");
    },
    [clients, needsV2Schema, supabase, pushToast]
  );

  const toggleTicketStatus = useCallback(
    async (ticket: SupportTicket) => {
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
    },
    [tickets, supabase, pushToast]
  );

  const deleteTicket = useCallback(
    async (id: string) => {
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
    },
    [tickets, supabase, pushToast]
  );

  // ==================== FINANCE SETTINGS & FIXED COSTS CRUD ====================
  const saveFinanceSettings = useCallback(
    async (patch: Partial<FinanceSettings>) => {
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
    },
    [financeSettings, supabase, pushToast]
  );

  const createFixedCost = useCallback(
    async (payload: Omit<FixedCost, "id" | "created_at" | "updated_at">) => {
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
    },
    [supabase, pushToast]
  );

  const updateFixedCost = useCallback(
    async (id: string, patch: Partial<FixedCost>) => {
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
    },
    [fixedCosts, supabase, pushToast]
  );

  const deleteFixedCost = useCallback(
    async (id: string) => {
      const previous = fixedCosts;
      setFixedCosts((prev) => prev.filter((c) => c.id !== id));

      const { error } = await supabase
        .from("fixed_costs")
        .delete()
        .eq("id", id);
      if (error) {
        setFixedCosts(previous);
        pushToast("error", `Erro ao excluir custo: ${error.message}`);
        return;
      }
      pushToast("success", "Custo removido.");
    },
    [fixedCosts, supabase, pushToast]
  );

  // ==================== SERVICE CATALOG CRUD ====================
  const createService = useCallback(
    async (
      payload: Omit<ServiceCatalogItem, "id" | "created_at" | "updated_at">
    ) => {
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
    },
    [supabase, pushToast]
  );

  const updateService = useCallback(
    async (id: string, patch: Partial<ServiceCatalogItem>) => {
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
    },
    [services, supabase, pushToast]
  );

  const deleteService = useCallback(
    async (id: string) => {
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
    },
    [services, supabase, pushToast]
  );

  // ==================== PROPOSALS CRUD ====================
  const createProposal = useCallback(
    async (
      payload: Omit<Proposal, "id" | "created_at" | "updated_at">
    ): Promise<Proposal | null> => {
      const cleanPayload = needsV2Schema
        ? {
            lead_id: payload.lead_id,
            client_name: payload.client_name,
            company_name: payload.company_name,
            status:
              payload.status === "expirada" ? "recusada" : payload.status,
            options_json: payload.options_json,
            negotiation_notes: payload.negotiation_notes,
            valid_until: payload.valid_until,
          }
        : payload;

      const { data, error } = await supabase
        .from("proposals")
        .insert(cleanPayload)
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
    },
    [needsV2Schema, supabase, pushToast]
  );

  const updateProposal = useCallback(
    async (id: string, patch: Partial<Proposal>) => {
      const previous = proposals;
      setProposals((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
      );

      const cleanPatch = needsV2Schema
        ? {
            ...(patch.lead_id !== undefined ? { lead_id: patch.lead_id } : {}),
            ...(patch.client_name !== undefined
              ? { client_name: patch.client_name }
              : {}),
            ...(patch.company_name !== undefined
              ? { company_name: patch.company_name }
              : {}),
            ...(patch.status !== undefined
              ? {
                  status:
                    patch.status === "expirada" ? "recusada" : patch.status,
                }
              : {}),
            ...(patch.options_json !== undefined
              ? { options_json: patch.options_json }
              : {}),
            ...(patch.negotiation_notes !== undefined
              ? { negotiation_notes: patch.negotiation_notes }
              : {}),
            ...(patch.valid_until !== undefined
              ? { valid_until: patch.valid_until }
              : {}),
          }
        : patch;

      const { data, error } = await supabase
        .from("proposals")
        .update(cleanPatch)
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
    },
    [proposals, needsV2Schema, supabase, pushToast]
  );

  const deleteProposal = useCallback(
    async (id: string) => {
      const previous = proposals;
      setProposals((prev) => prev.filter((p) => p.id !== id));

      const { error } = await supabase.from("proposals").delete().eq("id", id);
      if (error) {
        setProposals(previous);
        pushToast("error", `Erro ao excluir proposta: ${error.message}`);
        return;
      }
      pushToast("success", "Proposta excluída.");
    },
    [proposals, supabase, pushToast]
  );

  // Modal helpers
  const openNewLeadModal = useCallback((stage: LeadStage = "mapeado") => {
    setNewLeadDefaultStage(stage);
    setNewLeadOpen(true);
  }, []);

  const closeNewLeadModal = useCallback(() => setNewLeadOpen(false), []);

  const openNewTaskModal = useCallback(
    (defaults?: { companyId?: string; projectId?: string }) => {
      setNewTaskDefaults(defaults ?? {});
      setNewTaskOpen(true);
    },
    []
  );
  const closeNewTaskModal = useCallback(() => setNewTaskOpen(false), []);

  const openNewCompanyModal = useCallback(() => setNewCompanyOpen(true), []);
  const closeNewCompanyModal = useCallback(() => setNewCompanyOpen(false), []);

  const openNewProjectModal = useCallback(
    (options?: {
      lead?: Lead | null;
      company?: Company | null;
      project?: Project | null;
    }) => {
      setEditingProject(options?.project ?? null);
      setConvertingLead(options?.lead ?? null);
      setConvertingCompany(options?.company ?? null);
      setProjectModalOpen(true);
    },
    []
  );

  const closeProjectModal = useCallback(() => {
    setProjectModalOpen(false);
    setEditingProject(null);
    setConvertingLead(null);
    setConvertingCompany(null);
  }, []);

  const openClientModal = useCallback((client?: RecurringClient | null) => {
    setEditingClient(client ?? null);
    setClientModalOpen(true);
  }, []);

  const closeClientModal = useCallback(() => {
    setClientModalOpen(false);
    setEditingClient(null);
  }, []);

  const openTicketModal = useCallback((clientId?: string) => {
    setTicketDefaultClientId(clientId);
    setTicketModalOpen(true);
  }, []);

  const closeTicketModal = useCallback(() => setTicketModalOpen(false), []);

  const startProposalFromLead = useCallback(
    (lead: Lead) => {
      setProposalDraftSeed({ key: `${Date.now()}-${lead.id}`, lead });
      router.push("/propostas?nova=1");
    },
    [router]
  );

  const startProposalFromCompany = useCallback(
    (company: Company) => {
      const syntheticLead: Lead = {
        id: company.legacy_lead_id || company.id,
        company_id: company.id,
        company_name: company.name,
        decision_maker: company.contact_name || company.name,
        phone: company.whatsapp,
        niche: company.niche,
        pain_points: company.pain_points,
        stage: company.stage,
        setup_value: company.setup_value,
        monthly_value: company.monthly_value,
        next_followup_date: company.next_followup_date,
        instagram_url: company.instagram_url,
        website_url: company.website_url,
        notes_history: company.notes_history,
        position: 0,
        created_at: company.created_at,
        updated_at: company.updated_at,
      };
      setProposalDraftSeed({
        key: `${Date.now()}-${company.id}`,
        lead: syntheticLead,
      });
      router.push("/propostas?nova=1");
    },
    [router]
  );

  const startProposalFromService = useCallback(
    (service: ServiceCatalogItem) => {
      setProposalDraftSeed({ key: `${Date.now()}-${service.id}`, service });
      router.push("/propostas?nova=1");
    },
    [router]
  );

  const value: CRMContextValue = {
    userEmail: initialData.userEmail,
    leads,
    companies,
    effectiveCompanies,
    interactions,
    tasks,
    accounts,
    projects,
    clients,
    tickets,
    financeSettings,
    fixedCosts,
    services,
    proposals,
    migrationRun,
    migrationReviews,
    syncing,
    loadError,
    needsSchema,
    needsFinanceSchema,
    needsV2Schema,
    toasts,
    commandOpen,
    setCommandOpen,
    shortcutsOpen,
    setShortcutsOpen,
    newLeadOpen,
    newLeadDefaultStage,
    openNewLeadModal,
    closeNewLeadModal,
    newTaskOpen,
    newTaskDefaults,
    openNewTaskModal,
    closeNewTaskModal,
    newCompanyOpen,
    openNewCompanyModal,
    closeNewCompanyModal,
    projectModalOpen,
    editingProject,
    convertingLead,
    convertingCompany,
    openNewProjectModal,
    closeProjectModal,
    completingProject,
    setCompletingProject,
    clientModalOpen,
    editingClient,
    openClientModal,
    closeClientModal,
    ticketModalOpen,
    ticketDefaultClientId,
    openTicketModal,
    closeTicketModal,
    selectedLeadId,
    setSelectedLeadId,
    selectedLead,
    proposalDraftSeed,
    clearProposalDraftSeed: () => setProposalDraftSeed(null),
    startProposalFromLead,
    startProposalFromCompany,
    startProposalFromService,
    pushToast,
    dismissToast,
    refreshAll,
    signOut,
    createLead,
    updateLead,
    moveLead,
    deleteLead,
    createCompany,
    updateCompany,
    deleteCompany,
    createInteraction,
    resolveMigrationReview,
    createTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    createAccount,
    updateAccount,
    toggleAccountPaid,
    deleteAccount,
    generateMonthlyAccountsFromRecurring,
    generateMonthlyAccountsFromFixedCosts,
    createProject,
    updateProject,
    deleteProject,
    completeProjectAndActivateRecurring,
    createClient,
    updateClient,
    togglePayment,
    cycleSystemStatus,
    deleteClient,
    createTicket,
    toggleTicketStatus,
    deleteTicket,
    saveFinanceSettings,
    createFixedCost,
    updateFixedCost,
    deleteFixedCost,
    createService,
    updateService,
    deleteService,
    createProposal,
    updateProposal,
    deleteProposal,
  };

  return <CRMContext.Provider value={value}>{children}</CRMContext.Provider>;
}

export function useCRM() {
  const ctx = useContext(CRMContext);
  if (!ctx) {
    throw new Error("useCRM precisa estar dentro de CRMProvider.");
  }
  return ctx;
}
