"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckSquare,
  Clock,
  Copy,
  ExternalLink,
  FileText,
  FolderKanban,
  Globe,
  History,
  Instagram,
  LifeBuoy,
  MessageCircle,
  Plus,
  Repeat,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  DEFAULT_NICHES,
  DEFAULT_PAIN_POINTS,
  INTERACTION_TYPES,
  LEAD_ORIGINS,
  LEAD_STAGES,
  PROPOSAL_STATUSES,
  type InteractionType,
  type LeadOrigin,
  type LeadStage,
} from "@/types/database";
import {
  addDaysISO,
  buildCollectionWhatsAppUrl,
  buildWhatsAppUrl,
  diffDaysFromToday,
  formatCurrency,
  formatCurrencyCompact,
  formatDateBR,
  formatDateTimeBR,
  formatRemainingSLA,
  maskPhoneBR,
  normalizeCompanyName,
  normalizeUrl,
} from "@/lib/format";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { EmptyState } from "./ui/EmptyState";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";
import { LogInteractionModal } from "./LogInteractionModal";
import { LossReasonModal } from "./LossReasonModal";

type ProfileTab =
  | "resumo"
  | "historico"
  | "propostas"
  | "projetos"
  | "recorrencia"
  | "tarefas";

const TABS: { id: ProfileTab; label: string; icon: typeof Building2 }[] = [
  { id: "resumo", label: "Resumo", icon: Building2 },
  { id: "historico", label: "Histórico", icon: History },
  { id: "propostas", label: "Propostas", icon: FileText },
  { id: "projetos", label: "Projetos", icon: FolderKanban },
  { id: "recorrencia", label: "Recorrência & Pagamentos", icon: Repeat },
  { id: "tarefas", label: "Tarefas", icon: CheckSquare },
];

export function CompanyProfileView({ id }: { id: string }) {
  const router = useRouter();
  const {
    effectiveCompanies,
    interactions,
    proposals,
    projects,
    clients,
    tickets,
    accounts,
    tasks,
    updateCompany,
    deleteCompany,
    createInteraction,
    createProposal,
    createTask,
    toggleTaskComplete,
    togglePayment,
    toggleTicketStatus,
    openNewProjectModal,
    openClientModal,
    openTicketModal,
    openNewTaskModal,
    startProposalFromCompany,
  } = useCRM();

  const company = effectiveCompanies.find(
    (c) => c.id === id || c.legacy_lead_id === id
  );

  const [activeTab, setActiveTab] = useState<ProfileTab>("resumo");
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [lossModalOpen, setLossModalOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Editable Resumo state
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [niche, setNiche] = useState("");
  const [origin, setOrigin] = useState<LeadOrigin>("outro");
  const [hasWebsite, setHasWebsite] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [setupValue, setSetupValue] = useState("0");
  const [monthlyValue, setMonthlyValue] = useState("0");
  const [nextFollowupDate, setNextFollowupDate] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [painPoints, setPainPoints] = useState<string[]>([]);
  const [customPain, setCustomPain] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline quick interaction form
  const [quickType, setQuickType] = useState<InteractionType>("whatsapp");
  const [quickSummary, setQuickSummary] = useState("");
  const [quickNextAction, setQuickNextAction] = useState("");
  const [quickNextDate, setQuickNextDate] = useState(addDaysISO(3));

  // Inline quick task input
  const [quickTaskTitle, setQuickTaskTitle] = useState("");

  useEffect(() => {
    if (!company) return;
    setName(company.name);
    setContactName(company.contact_name);
    setWhatsapp(company.whatsapp ?? "");
    setNiche(company.niche);
    setOrigin(company.origin ?? "outro");
    setHasWebsite(company.has_website);
    setWebsiteUrl(company.website_url ?? "");
    setInstagramUrl(company.instagram_url ?? "");
    setSetupValue(String(company.setup_value ?? 0));
    setMonthlyValue(String(company.monthly_value ?? 0));
    setNextFollowupDate(company.next_followup_date ?? "");
    setNextAction(company.next_action ?? "");
    setPainPoints(company.pain_points ?? []);
    setNotes(company.notes ?? "");
  }, [company]);

  const normName = company ? normalizeCompanyName(company.name) : "";

  const companyProposals = useMemo(
    () =>
      !company
        ? []
        : proposals.filter(
            (p) =>
              p.company_id === company.id ||
              (company.legacy_lead_id && p.lead_id === company.legacy_lead_id) ||
              normalizeCompanyName(p.company_name) === normName
          ),
    [company, proposals, normName]
  );

  const companyProjects = useMemo(
    () =>
      !company
        ? []
        : projects.filter(
            (p) =>
              p.company_id === company.id ||
              (company.legacy_lead_id && p.lead_id === company.legacy_lead_id) ||
              normalizeCompanyName(p.client_name) === normName
          ),
    [company, projects, normName]
  );

  const companyRecurring = useMemo(
    () =>
      !company
        ? []
        : clients.filter(
            (c) =>
              c.company_id === company.id ||
              normalizeCompanyName(c.client_name) === normName
          ),
    [company, clients, normName]
  );

  const recurringIds = new Set(companyRecurring.map((r) => r.id));

  const companyTickets = useMemo(
    () =>
      !company
        ? []
        : tickets.filter(
            (t) =>
              t.company_id === company.id || recurringIds.has(t.client_id)
          ),
    [company, tickets, recurringIds]
  );

  const companyAccounts = useMemo(
    () =>
      !company
        ? []
        : accounts
            .filter(
              (a) =>
                a.company_id === company.id ||
                (a.recurring_id && recurringIds.has(a.recurring_id))
            )
            .sort((a, b) => b.due_date.localeCompare(a.due_date)),
    [company, accounts, recurringIds]
  );

  const companyTasks = useMemo(
    () =>
      !company
        ? []
        : tasks.filter((t) => t.company_id === company.id),
    [company, tasks]
  );

  const companyInteractions = useMemo(
    () =>
      !company
        ? []
        : interactions.filter((i) => i.company_id === company.id),
    [company, interactions]
  );

  // Unified chronological timeline
  const timeline = useMemo(() => {
    if (!company) return [];
    const events: {
      id: string;
      at: string;
      badge: string;
      tone: "neutral" | "primary" | "success" | "warning" | "danger" | "info";
      text: string;
      meta?: string;
    }[] = [];

    for (const inter of companyInteractions) {
      const typeLabel =
        INTERACTION_TYPES.find((t) => t.id === inter.type)?.label ??
        (inter.type === "mudanca_etapa" ? "Etapa" : inter.type);
      events.push({
        id: `int-${inter.id}`,
        at: inter.occurred_at,
        badge: typeLabel,
        tone: inter.type === "mudanca_etapa" ? "primary" : "info",
        text: inter.summary,
        meta: inter.next_action
          ? `Próxima ação: ${inter.next_action}${
              inter.next_action_date
                ? ` (${formatDateBR(inter.next_action_date)})`
                : ""
            }`
          : undefined,
      });
    }

    for (const prop of companyProposals) {
      events.push({
        id: `prop-${prop.id}`,
        at: prop.updated_at || prop.created_at,
        badge: "Proposta",
        tone:
          prop.status === "aprovada"
            ? "success"
            : prop.status === "recusada"
            ? "danger"
            : "warning",
        text: `Proposta (${
          PROPOSAL_STATUSES.find((s) => s.id === prop.status)?.label ??
          prop.status
        }) com ${prop.options_json.length} opção(ões).`,
      });
    }

    for (const acc of companyAccounts.filter(
      (a) => a.type === "receber" && a.status === "pago"
    )) {
      events.push({
        id: `acc-${acc.id}`,
        at: acc.paid_at || acc.due_date,
        badge: "Pagamento",
        tone: "success",
        text: `${acc.description} — ${formatCurrency(Number(acc.amount))}`,
      });
    }

    for (const tk of companyTickets) {
      events.push({
        id: `tk-${tk.id}`,
        at: tk.opened_at,
        badge: "Chamado",
        tone: tk.status === "aberto" ? "warning" : "success",
        text: `${tk.title} (${tk.status === "aberto" ? "Aberto" : "Resolvido"})`,
      });
    }

    return events.sort((a, b) => b.at.localeCompare(a.at));
  }, [
    company,
    companyInteractions,
    companyProposals,
    companyAccounts,
    companyTickets,
  ]);

  if (!company) {
    return (
      <div className="space-y-4">
        <Link
          href="/clientes"
          className="inline-flex items-center gap-1.5 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Clientes
        </Link>
        <EmptyState
          bordered
          icon={Building2}
          title="Empresa não encontrada"
          description="Este registro pode ter sido excluído ou fundido em outra empresa."
        />
      </div>
    );
  }

  const stageMeta = LEAD_STAGES.find((s) => s.id === company.stage);
  const waHref = buildWhatsAppUrl({
    phone: company.whatsapp,
    decision_maker: company.contact_name || company.name,
    company_name: company.name,
    stage: company.stage,
    pain_points: company.pain_points,
  });
  const igHref = normalizeUrl(company.instagram_url);
  const siteHref = normalizeUrl(company.website_url);

  const totalAlreadyPaid = companyAccounts
    .filter((a) => a.type === "receber" && a.status === "pago")
    .reduce((acc, a) => acc + Number(a.amount || 0), 0);

  const activeMonthly = companyRecurring
    .filter((r) => r.active && r.plan_status !== "cancelado")
    .reduce((acc, r) => acc + Number(r.monthly_value || 0), 0);

  const openProposalsCount = companyProposals.filter(
    (p) => p.status === "rascunho" || p.status === "enviada"
  ).length;

  async function handleSaveResumo(e: FormEvent) {
    e.preventDefault();
    if (!company || !name.trim()) return;
    setSaving(true);
    try {
      await updateCompany(company.id, {
        name: name.trim(),
        contact_name: contactName.trim(),
        whatsapp: whatsapp.trim() || null,
        niche: niche.trim() || "Comércio",
        origin,
        has_website: hasWebsite || Boolean(websiteUrl.trim()),
        website_url: websiteUrl.trim() || null,
        instagram_url: instagramUrl.trim() || null,
        setup_value: Number(setupValue) || 0,
        monthly_value: Number(monthlyValue) || 0,
        next_followup_date: nextFollowupDate || null,
        next_action: nextAction.trim() || null,
        pain_points: painPoints,
        notes: notes.trim() || null,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleStageChange(nextStage: LeadStage) {
    if (!company || nextStage === company.stage) return;
    if (nextStage === "perdido") {
      setLossModalOpen(true);
      return;
    }
    await updateCompany(company.id, { stage: nextStage });
  }

  async function handleQuickInteraction(e: FormEvent) {
    e.preventDefault();
    if (!company || !quickSummary.trim()) return;
    const created = await createInteraction({
      company_id: company.id,
      type: quickType,
      summary: quickSummary.trim(),
      next_action: quickNextAction.trim() || null,
      next_action_date: quickNextDate || null,
      occurred_at: new Date().toISOString(),
    });
    if (created) {
      setQuickSummary("");
      setQuickNextAction("");
    }
  }

  async function handleQuickTask(e: FormEvent) {
    e.preventDefault();
    if (!company || !quickTaskTitle.trim()) return;
    const created = await createTask({
      title: quickTaskTitle.trim(),
      description: null,
      status: "a_fazer",
      priority: "media",
      due_date: addDaysISO(2),
      due_time: null,
      estimate_minutes: null,
      tags: [],
      checklist: [],
      company_id: company.id,
      project_id: null,
      recurrence: "nenhuma",
      history: [],
      completed_at: null,
    });
    if (created) setQuickTaskTitle("");
  }

  async function handleDuplicateProposal(
    prop: (typeof companyProposals)[number]
  ) {
    const created = await createProposal({
      company_id: company?.id ?? prop.company_id ?? null,
      lead_id: prop.lead_id,
      client_name: prop.client_name,
      company_name: prop.company_name,
      status: "rascunho",
      options_json: prop.options_json,
      negotiation_notes: prop.negotiation_notes,
      valid_until: addDaysISO(7),
    });
    if (created) {
      router.push(`/propostas/${created.id}`);
    }
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Link
        href="/clientes"
        className="inline-flex items-center gap-1.5 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Voltar para Clientes</span>
      </Link>

      {/* Cabeçalho 360° */}
      <Card padded className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="type-page-title text-[var(--text)]">
                {company.name}
              </h1>
              {stageMeta && (
                <Badge dotColor={stageMeta.colorHex}>{stageMeta.label}</Badge>
              )}
              {!company.has_website && <Badge tone="warning">Sem site</Badge>}
            </div>

            <p className="type-body text-[var(--text-muted)]">
              {company.contact_name} · {company.niche}
              {company.next_action && (
                <> · Próxima ação: <strong className="text-[var(--text)]">{company.next_action}</strong></>
              )}
            </p>

            {/* Links diretos */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <select
                aria-label="Etapa do funil"
                value={company.stage}
                onChange={(e) => handleStageChange(e.target.value as LeadStage)}
                className="crm-input px-2.5 py-1.5 text-[13px]"
              >
                {LEAD_STAGES.map((s) => (
                  <option key={s.id} value={s.id}>
                    Etapa: {s.label}
                  </option>
                ))}
              </select>

              {igHref && (
                <a
                  href={igHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 type-label text-[var(--text)] hover:border-[var(--border-strong)]"
                >
                  <Instagram className="h-3.5 w-3.5" />
                  <span>Instagram</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              )}
              {siteHref && (
                <a
                  href={siteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5 type-label text-[var(--text)] hover:border-[var(--border-strong)]"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Site</span>
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              )}
            </div>
          </div>

          {/* Ações rápidas */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-3 type-secondary font-medium text-[var(--text)] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>WhatsApp</span>
              </a>
            )}
            <Button
              variant="secondary"
              size="md"
              onClick={() => setLogModalOpen(true)}
            >
              <Send className="h-4 w-4" />
              <span>Registrar contato</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => startProposalFromCompany(company)}
            >
              <FileText className="h-4 w-4" />
              <span>Nova proposta</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => openNewProjectModal({ company })}
            >
              <FolderKanban className="h-4 w-4" />
              <span>Novo projeto</span>
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => openNewTaskModal({ companyId: company.id })}
            >
              <Plus className="h-4 w-4" />
              <span>Nova tarefa</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* Barra de 6 Abas */}
      <div
        role="tablist"
        aria-label="Seções da ficha da empresa"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[var(--border)] pb-2"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const count =
            tab.id === "historico"
              ? timeline.length
              : tab.id === "propostas"
              ? companyProposals.length
              : tab.id === "projetos"
              ? companyProjects.length
              : tab.id === "tarefas"
              ? companyTasks.filter((t) => t.status !== "concluida").length
              : undefined;

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 inline-flex items-center gap-2 rounded-lg px-3.5 py-2 type-secondary font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {typeof count === "number" && count > 0 && (
                <span className="rounded-full bg-[var(--surface)] px-2 py-0.5 type-label tabular-nums">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ==================== ABA 1: RESUMO ==================== */}
      {activeTab === "resumo" && (
        <div className="space-y-5">
          {/* Indicadores da empresa */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card padded>
              <p className="type-label text-[var(--text-muted)]">
                Total já pago
              </p>
              <p className="mt-1 type-section-title tabular-nums text-[var(--success)]">
                {formatCurrency(totalAlreadyPaid)}
              </p>
            </Card>
            <Card padded>
              <p className="type-label text-[var(--text-muted)]">
                Mensalidade atual
              </p>
              <p className="mt-1 type-section-title tabular-nums text-[var(--text)]">
                {formatCurrency(activeMonthly)}
              </p>
            </Card>
            <Card padded>
              <p className="type-label text-[var(--text-muted)]">
                Propostas abertas
              </p>
              <p className="mt-1 type-section-title tabular-nums text-[var(--text)]">
                {openProposalsCount}
              </p>
            </Card>
          </div>

          <Card padded>
            <form onSubmit={handleSaveResumo} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border)]">
                <h2 className="type-card-title text-[var(--text)]">
                  Dados cadastrais e qualificação
                </h2>
                <div className="flex items-center gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteDialogOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>Excluir</span>
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    loading={saving}
                  >
                    <Save className="h-4 w-4" />
                    <span>Salvar alterações</span>
                  </Button>
                </div>
              </div>

              {company.loss_reason && (
                <div className="rounded-lg bg-[var(--danger-soft)] px-3.5 py-2.5 type-secondary text-[var(--danger-soft-text)]">
                  <strong>Motivo da perda:</strong> {company.loss_reason}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <FieldWrapper label="Nome da empresa" required>
                  <TextInput
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </FieldWrapper>
                <FieldWrapper label="Contato principal" required>
                  <TextInput
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
                </FieldWrapper>
                <FieldWrapper label="WhatsApp">
                  <TextInput
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(maskPhoneBR(e.target.value))}
                    className="tabular-nums"
                  />
                </FieldWrapper>
                <FieldWrapper label="Nicho">
                  <TextInput
                    list="profile-niches"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                  />
                  <datalist id="profile-niches">
                    {DEFAULT_NICHES.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </FieldWrapper>
                <FieldWrapper label="Origem do lead">
                  <SelectInput
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value as LeadOrigin)}
                  >
                    {LEAD_ORIGINS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Follow-up">
                  <TextInput
                    type="date"
                    value={nextFollowupDate}
                    onChange={(e) => setNextFollowupDate(e.target.value)}
                    className="tabular-nums"
                  />
                </FieldWrapper>
                <FieldWrapper label="Setup estimado (R$)">
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={setupValue}
                    onChange={(e) => setSetupValue(e.target.value)}
                    className="tabular-nums"
                  />
                </FieldWrapper>
                <FieldWrapper label="Mensalidade estimada (R$)">
                  <TextInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={monthlyValue}
                    onChange={(e) => setMonthlyValue(e.target.value)}
                    className="tabular-nums"
                  />
                </FieldWrapper>
                <FieldWrapper label="Próxima ação">
                  <TextInput
                    value={nextAction}
                    onChange={(e) => setNextAction(e.target.value)}
                    placeholder="Próximo passo objetivo"
                  />
                </FieldWrapper>
                <FieldWrapper label="Instagram">
                  <TextInput
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                  />
                </FieldWrapper>
                <FieldWrapper label="Site">
                  <TextInput
                    value={websiteUrl}
                    onChange={(e) => {
                      setWebsiteUrl(e.target.value);
                      if (e.target.value.trim()) setHasWebsite(true);
                    }}
                  />
                </FieldWrapper>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 type-secondary text-[var(--text)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hasWebsite}
                      onChange={(e) => setHasWebsite(e.target.checked)}
                    />
                    <span>Possui site</span>
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <p className="type-label text-[var(--text-muted)]">Dores</p>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set([...DEFAULT_PAIN_POINTS, ...painPoints])
                  ).map((tag) => {
                    const active = painPoints.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setPainPoints((prev) =>
                            prev.includes(tag)
                              ? prev.filter((t) => t !== tag)
                              : [...prev, tag]
                          )
                        }
                        className={`rounded-full px-3 py-1 type-label border transition-colors cursor-pointer ${
                          active
                            ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                            : "bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 max-w-sm">
                  <TextInput
                    value={customPain}
                    onChange={(e) => setCustomPain(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const clean = customPain.trim();
                        if (clean && !painPoints.includes(clean)) {
                          setPainPoints((prev) => [...prev, clean]);
                        }
                        setCustomPain("");
                      }
                    }}
                    placeholder="Adicionar dor personalizada..."
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const clean = customPain.trim();
                      if (clean && !painPoints.includes(clean)) {
                        setPainPoints((prev) => [...prev, clean]);
                      }
                      setCustomPain("");
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <FieldWrapper label="Anotações gerais">
                <TextareaInput
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </FieldWrapper>
            </form>
          </Card>
        </div>
      )}

      {/* ==================== ABA 2: HISTÓRICO ==================== */}
      {activeTab === "historico" && (
        <div className="space-y-5">
          <Card padded>
            <form onSubmit={handleQuickInteraction} className="space-y-3">
              <h2 className="type-card-title text-[var(--text)]">
                Registrar contato ou nota
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <SelectInput
                  value={quickType}
                  onChange={(e) =>
                    setQuickType(e.target.value as InteractionType)
                  }
                >
                  {INTERACTION_TYPES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </SelectInput>
                <TextInput
                  value={quickNextAction}
                  onChange={(e) => setQuickNextAction(e.target.value)}
                  placeholder="Próxima ação (opcional)"
                />
                <TextInput
                  type="date"
                  value={quickNextDate}
                  onChange={(e) => setQuickNextDate(e.target.value)}
                  className="tabular-nums"
                />
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <TextInput
                  required
                  value={quickSummary}
                  onChange={(e) => setQuickSummary(e.target.value)}
                  placeholder="Resumo do contato..."
                  className="flex-1"
                />
                <Button type="submit" variant="primary" size="md">
                  <Send className="h-4 w-4" />
                  <span>Registrar</span>
                </Button>
              </div>
            </form>
          </Card>

          {timeline.length === 0 ? (
            <EmptyState
              bordered
              icon={History}
              title="Sem registros no histórico"
              description="Registre o primeiro contato acima para montar a linha do tempo desta empresa."
            />
          ) : (
            <Card className="divide-y divide-[var(--border)]">
              {timeline.map((ev) => (
                <div
                  key={ev.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge tone={ev.tone}>{ev.badge}</Badge>
                      <span className="type-label tabular-nums text-[var(--text-muted)]">
                        {formatDateTimeBR(ev.at)}
                      </span>
                    </div>
                    <p className="type-body text-[var(--text)]">{ev.text}</p>
                    {ev.meta && (
                      <p className="type-label text-[var(--text-muted)]">
                        {ev.meta}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}

      {/* ==================== ABA 3: PROPOSTAS ==================== */}
      {activeTab === "propostas" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="type-section-title text-[var(--text)]">
              Propostas ({companyProposals.length})
            </h2>
            <Button
              variant="primary"
              size="sm"
              onClick={() => startProposalFromCompany(company)}
            >
              <Plus className="h-4 w-4" />
              <span>Nova proposta</span>
            </Button>
          </div>

          {companyProposals.length === 0 ? (
            <EmptyState
              bordered
              icon={FileText}
              title="Nenhuma proposta enviada ainda"
              description="Crie uma proposta ancorada já vinculada a esta empresa."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => startProposalFromCompany(company)}
                >
                  <Plus className="h-4 w-4" />
                  <span>Montar proposta</span>
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companyProposals.map((prop) => {
                const daysLeft = diffDaysFromToday(prop.valid_until);
                const mainOpt =
                  prop.options_json.find((o) => o.highlighted) ??
                  prop.options_json[0];
                return (
                  <Card key={prop.id} padded className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="type-card-title text-[var(--text)]">
                          {mainOpt?.service_name ?? "Proposta comercial"}
                        </p>
                        <p className="type-label tabular-nums text-[var(--text-muted)]">
                          {prop.options_json.length} opção(ões) · Validade{" "}
                          {formatDateBR(prop.valid_until)}
                        </p>
                      </div>
                      <Badge
                        tone={
                          prop.status === "aprovada"
                            ? "success"
                            : prop.status === "recusada" ||
                              prop.status === "expirada"
                            ? "danger"
                            : prop.status === "enviada"
                            ? "warning"
                            : "neutral"
                        }
                      >
                        {PROPOSAL_STATUSES.find((s) => s.id === prop.status)
                          ?.label ?? prop.status}
                      </Badge>
                    </div>

                    {mainOpt && (
                      <p className="type-body font-semibold tabular-nums text-[var(--text)]">
                        Setup {formatCurrencyCompact(mainOpt.setup_price)}
                        {mainOpt.monthly_price > 0 &&
                          ` + ${formatCurrencyCompact(mainOpt.monthly_price)}/mês`}
                      </p>
                    )}

                    {daysLeft !== null &&
                      daysLeft <= 2 &&
                      daysLeft >= 0 &&
                      prop.status === "enviada" && (
                        <Badge tone="warning">
                          Vence em {daysLeft === 0 ? "hoje" : `${daysLeft}d`}
                        </Badge>
                      )}

                    <div className="pt-2 border-t border-[var(--border)] flex items-center justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleDuplicateProposal(prop)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Duplicar</span>
                      </Button>
                      <Link
                        href={`/propostas/${prop.id}`}
                        className="inline-flex h-8 items-center rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3 type-label font-semibold text-[var(--primary-fg)]"
                      >
                        Abrir no construtor
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== ABA 4: PROJETOS ==================== */}
      {activeTab === "projetos" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="type-section-title text-[var(--text)]">
              Projetos ({companyProjects.length})
            </h2>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openNewProjectModal({ company })}
            >
              <Plus className="h-4 w-4" />
              <span>Novo projeto</span>
            </Button>
          </div>

          {companyProjects.length === 0 ? (
            <EmptyState
              bordered
              icon={FolderKanban}
              title="Nenhum projeto vinculado"
              description="Crie um projeto em produção para acompanhar prazo, etapas e entrega."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companyProjects.map((proj) => {
                const linkedTasks = tasks.filter(
                  (t) => t.project_id === proj.id
                );
                const total =
                  linkedTasks.length > 0
                    ? linkedTasks.length
                    : proj.checklist.length;
                const done =
                  linkedTasks.length > 0
                    ? linkedTasks.filter((t) => t.status === "concluida").length
                    : proj.checklist.filter((c) => c.done).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;

                return (
                  <Card key={proj.id} padded className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="type-card-title text-[var(--text)]">
                          {proj.project_type}
                        </p>
                        <p className="type-label tabular-nums text-[var(--text-muted)]">
                          Prazo {formatDateBR(proj.due_date)} · Setup{" "}
                          {formatCurrencyCompact(Number(proj.setup_value))}
                        </p>
                      </div>
                      <Badge
                        tone={
                          proj.status === "entregue" ||
                          proj.status === "concluido"
                            ? "success"
                            : "primary"
                        }
                      >
                        {proj.status}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between type-label tabular-nums text-[var(--text-muted)]">
                        <span>
                          Progresso ({done}/{total})
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--primary)]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== ABA 5: RECORRÊNCIA & PAGAMENTOS ==================== */}
      {activeTab === "recorrencia" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-section-title text-[var(--text)]">
              Recorrência, SLA e histórico de pagamentos
            </h2>
            <div className="flex items-center gap-2">
              {companyRecurring[0] && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openTicketModal(companyRecurring[0].id)}
                >
                  <LifeBuoy className="h-4 w-4" />
                  <span>Abrir chamado</span>
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={() => openClientModal(companyRecurring[0] ?? null)}
              >
                <Plus className="h-4 w-4" />
                <span>
                  {companyRecurring.length > 0
                    ? "Editar plano"
                    : "Ativar recorrência"}
                </span>
              </Button>
            </div>
          </div>

          {companyRecurring.length === 0 ? (
            <EmptyState
              bordered
              icon={Repeat}
              title="Empresa sem plano recorrente"
              description="Ative a recorrência para controlar mensalidades, dia de vencimento e SLA."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companyRecurring.map((rc) => {
                const collectWa = buildCollectionWhatsAppUrl(
                  rc.phone ?? company.whatsapp,
                  company.name,
                  company.contact_name,
                  Number(rc.monthly_value || 0),
                  `dia ${rc.billing_day}`
                );
                return (
                  <Card key={rc.id} padded className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="type-card-title text-[var(--text)]">
                          {rc.plan_service}
                        </p>
                        <p className="type-label tabular-nums text-[var(--text-muted)]">
                          Vencimento dia {String(rc.billing_day).padStart(2, "0")}{" "}
                          · SLA {rc.sla_hours ?? 24}h
                        </p>
                      </div>
                      <Badge
                        tone={
                          rc.payment_status === "pago" ? "success" : "warning"
                        }
                      >
                        {rc.payment_status === "pago" ? "Pago" : "Pendente"}
                      </Badge>
                    </div>
                    <p className="type-section-title tabular-nums text-[var(--text)]">
                      {formatCurrency(Number(rc.monthly_value || 0))}/mês
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border)]">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => togglePayment(rc)}
                      >
                        <Check className="h-4 w-4" />
                        <span>
                          {rc.payment_status === "pago"
                            ? "Marcar pendente"
                            : "Marcar recebido"}
                        </span>
                      </Button>
                      {collectWa && rc.payment_status === "pendente" && (
                        <a
                          href={collectWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-3 type-label text-[var(--text)]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>Cobrar no WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Histórico mês a mês de contas a receber */}
          <Card className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[var(--border)]">
              <h3 className="type-card-title text-[var(--text)]">
                Histórico de pagamentos mês a mês
              </h3>
            </div>
            {companyAccounts.filter((a) => a.type === "receber").length === 0 ? (
              <EmptyState
                compact
                icon={Clock}
                title="Sem lançamentos mensais registrados"
                description="Gere as mensalidades em Contas do mês ou marque a mensalidade como paga."
              />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {companyAccounts
                  .filter((a) => a.type === "receber")
                  .map((acc) => {
                    const dueDiff = diffDaysFromToday(acc.due_date) ?? 0;
                    const paidLate =
                      acc.status === "pago" &&
                      acc.paid_at &&
                      acc.paid_at.slice(0, 10) > acc.due_date;
                    return (
                      <div
                        key={acc.id}
                        className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div>
                          <p className="type-body font-medium text-[var(--text)]">
                            {acc.description}
                          </p>
                          <p className="type-label tabular-nums text-[var(--text-muted)]">
                            Venc. {formatDateBR(acc.due_date)}
                            {acc.paid_at
                              ? ` · Pago em ${formatDateBR(acc.paid_at)}`
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="type-body font-semibold tabular-nums text-[var(--text)]">
                            {formatCurrency(Number(acc.amount))}
                          </span>
                          {acc.status === "pago" ? (
                            <Badge tone={paidLate ? "warning" : "success"}>
                              {paidLate ? "Pago atrasado" : "Pago em dia"}
                            </Badge>
                          ) : dueDiff < 0 ? (
                            <Badge tone="danger">
                              Atrasado há {Math.abs(dueDiff)}d
                            </Badge>
                          ) : (
                            <Badge tone="warning">Pendente</Badge>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </Card>

          {/* Chamados da empresa */}
          {companyTickets.length > 0 && (
            <Card className="overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border)]">
                <h3 className="type-card-title text-[var(--text)]">
                  Chamados de suporte ({companyTickets.length})
                </h3>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {companyTickets.map((tk) => {
                  const sla = formatRemainingSLA(
                    tk.opened_at,
                    tk.sla_hours ?? companyRecurring[0]?.sla_hours ?? 24
                  );
                  return (
                    <div
                      key={tk.id}
                      className="px-5 py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <p className="type-body font-medium text-[var(--text)]">
                          {tk.title}
                        </p>
                        <p className="type-label text-[var(--text-muted)]">
                          {tk.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {tk.status === "aberto" ? (
                          <Badge tone={sla.breached ? "danger" : "warning"}>
                            {sla.label}
                          </Badge>
                        ) : (
                          <Badge tone="success">Resolvido</Badge>
                        )}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => toggleTicketStatus(tk)}
                        >
                          {tk.status === "aberto" ? "Resolver" : "Reabrir"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ==================== ABA 6: TAREFAS ==================== */}
      {activeTab === "tarefas" && (
        <div className="space-y-4">
          <form onSubmit={handleQuickTask} className="flex gap-2">
            <TextInput
              value={quickTaskTitle}
              onChange={(e) => setQuickTaskTitle(e.target.value)}
              placeholder={`Nova tarefa para ${company.name}... (Enter para criar)`}
              className="flex-1"
            />
            <Button type="submit" variant="primary" size="md">
              <Plus className="h-4 w-4" />
              <span>Criar</span>
            </Button>
          </form>

          {companyTasks.length === 0 ? (
            <EmptyState
              bordered
              icon={CheckSquare}
              title="Nenhuma tarefa vinculada"
              description="Digite acima e aperte Enter para criar uma tarefa já ligada a esta empresa."
            />
          ) : (
            <Card className="divide-y divide-[var(--border)]">
              {companyTasks.map((task) => {
                const done = task.status === "concluida";
                return (
                  <div
                    key={task.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task)}
                      className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          done
                            ? "bg-[var(--primary)] border-transparent text-[var(--primary-fg)]"
                            : "border-[var(--border-strong)] bg-[var(--bg-input)]"
                        }`}
                      >
                        {done && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span
                        className={`type-body truncate ${
                          done
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text)]"
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <Badge
                        tone={
                          task.priority === "alta"
                            ? "danger"
                            : task.priority === "media"
                            ? "warning"
                            : "neutral"
                        }
                      >
                        {task.priority === "alta"
                          ? "Alta"
                          : task.priority === "media"
                          ? "Média"
                          : "Baixa"}
                      </Badge>
                      {task.due_date && (
                        <span className="type-label tabular-nums text-[var(--text-muted)]">
                          {formatDateBR(task.due_date)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </Card>
          )}
        </div>
      )}

      {/* Modais */}
      <LogInteractionModal
        open={logModalOpen}
        companyId={company.id}
        companyName={company.name}
        onClose={() => setLogModalOpen(false)}
        onSubmit={createInteraction}
      />

      <LossReasonModal
        open={lossModalOpen}
        companyName={company.name}
        onClose={() => setLossModalOpen(false)}
        onConfirm={async (reason) => {
          await updateCompany(company.id, {
            stage: "perdido",
            loss_reason: reason,
          });
        }}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Excluir empresa"
        recordName={company.name}
        description="Esta ação remove o cadastro principal da empresa. Projetos e propostas mantêm histórico sem vínculo."
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={async () => {
          await deleteCompany(company.id);
          setDeleteDialogOpen(false);
          router.push("/clientes");
        }}
      />
    </div>
  );
}
