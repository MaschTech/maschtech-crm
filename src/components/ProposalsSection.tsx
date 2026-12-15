"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Calculator,
  Check,
  Copy,
  FileText,
  MessageCircle,
  Plus,
  Printer,
  Save,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  PROPOSAL_STATUSES,
  type Company,
  type FinanceSettings,
  type FixedCost,
  type Lead,
  type Proposal,
  type ProposalOption,
  type ProposalStatus,
  type ServiceCatalogItem,
} from "@/types/database";
import {
  buildProposalWhatsAppText,
  computeFinanceMetrics,
  computeOptionGuardrail,
  createProposalOptionFromService,
  getEffectivePixSetup,
  simulateClientBudget,
} from "@/lib/finance";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatDateBR,
} from "@/lib/format";
import { APPLE_FAST } from "@/lib/motion";
import { ProposalPrintModal } from "./ProposalPrintModal";
import { EmptyState } from "./ui/EmptyState";

export interface ProposalDraftSeed {
  key: string;
  lead?: Lead;
  company?: Company;
  service?: ServiceCatalogItem;
}

interface ProposalsSectionProps {
  settings: FinanceSettings;
  fixedCosts: FixedCost[];
  services: ServiceCatalogItem[];
  leads: Lead[];
  companies?: Company[];
  proposals: Proposal[];
  initialProposalId?: string | null;
  draftSeed: ProposalDraftSeed | null;
  onClearDraftSeed: () => void;
  onCreateProposal: (
    payload: Omit<Proposal, "id" | "created_at" | "updated_at">
  ) => Promise<Proposal | null>;
  onUpdateProposal: (id: string, patch: Partial<Proposal>) => Promise<void>;
  onDeleteProposal: (id: string) => Promise<void>;
  onNotify: (type: "success" | "error", message: string) => void;
  onApprovedProposal?: (proposal: Proposal) => void;
}

function addDaysISO(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const OPTION_LABELS = ["Essencial", "Recomendada", "Completa"];

export function ProposalsSection({
  settings,
  fixedCosts,
  services,
  leads,
  companies = [],
  proposals,
  initialProposalId = null,
  draftSeed,
  onClearDraftSeed,
  onCreateProposal,
  onUpdateProposal,
  onDeleteProposal,
  onNotify,
  onApprovedProposal,
}: ProposalsSectionProps) {
  const metrics = useMemo(
    () => computeFinanceMetrics(settings, fixedCosts),
    [settings, fixedCosts]
  );

  const activeServices = useMemo(
    () => services.filter((s) => s.active),
    [services]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string>("");
  const [leadId, setLeadId] = useState<string>("");
  const [clientName, setClientName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [status, setStatus] = useState<ProposalStatus>("rascunho");
  const [validUntil, setValidUntil] = useState(addDaysISO(7));
  const [negotiationNotes, setNegotiationNotes] = useState("");
  const [options, setOptions] = useState<ProposalOption[]>(() => {
    if (activeServices.length >= 2) {
      return [
        createProposalOptionFromService(activeServices[0], "Essencial", false),
        createProposalOptionFromService(activeServices[1], "Recomendada", true),
      ];
    }
    if (activeServices.length === 1) {
      return [
        createProposalOptionFromService(activeServices[0], "Recomendada", true),
      ];
    }
    return [];
  });

  const [simSetupBudget, setSimSetupBudget] = useState("");
  const [simMonthlyBudget, setSimMonthlyBudget] = useState("");
  const [saving, setSaving] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialProposalId) return;
    const found = proposals.find((p) => p.id === initialProposalId);
    if (found && editingId !== found.id) {
      setEditingId(found.id);
      setCompanyId(found.company_id ?? "");
      setLeadId(found.lead_id ?? "");
      setClientName(found.client_name);
      setCompanyName(found.company_name);
      setStatus(found.status);
      setValidUntil(found.valid_until ?? addDaysISO(7));
      setNegotiationNotes(found.negotiation_notes ?? "");
      setOptions(found.options_json ?? []);
    }
  }, [initialProposalId, proposals, editingId]);

  useEffect(() => {
    if (!draftSeed) return;

    setEditingId(null);
    setStatus("rascunho");
    setValidUntil(addDaysISO(7));
    setNegotiationNotes("");

    if (draftSeed.company) {
      setCompanyId(draftSeed.company.id);
      setLeadId(draftSeed.company.legacy_lead_id ?? "");
      setClientName(draftSeed.company.contact_name);
      setCompanyName(draftSeed.company.name);
      if (activeServices.length >= 2) {
        setOptions([
          createProposalOptionFromService(activeServices[0], "Essencial", false),
          createProposalOptionFromService(activeServices[1], "Recomendada", true),
        ]);
      } else if (activeServices.length === 1) {
        setOptions([
          createProposalOptionFromService(activeServices[0], "Recomendada", true),
        ]);
      }
    } else if (draftSeed.lead) {
      setCompanyId(draftSeed.lead.company_id ?? "");
      setLeadId(draftSeed.lead.id);
      setClientName(draftSeed.lead.decision_maker);
      setCompanyName(draftSeed.lead.company_name);
      if (activeServices.length >= 2) {
        setOptions([
          createProposalOptionFromService(activeServices[0], "Essencial", false),
          createProposalOptionFromService(activeServices[1], "Recomendada", true),
        ]);
      } else if (activeServices.length === 1) {
        setOptions([
          createProposalOptionFromService(activeServices[0], "Recomendada", true),
        ]);
      }
    } else if (draftSeed.service) {
      setLeadId("");
      setClientName("");
      setCompanyName("");
      setOptions([
        createProposalOptionFromService(draftSeed.service, "Recomendada", true),
      ]);
    }

    onClearDraftSeed();
  }, [draftSeed, activeServices, onClearDraftSeed]);

  function resetNewProposal() {
    setEditingId(null);
    setCompanyId("");
    setLeadId("");
    setClientName("");
    setCompanyName("");
    setStatus("rascunho");
    setValidUntil(addDaysISO(7));
    setNegotiationNotes("");
    if (activeServices.length >= 2) {
      setOptions([
        createProposalOptionFromService(activeServices[0], "Essencial", false),
        createProposalOptionFromService(activeServices[1], "Recomendada", true),
      ]);
    } else if (activeServices.length === 1) {
      setOptions([
        createProposalOptionFromService(activeServices[0], "Recomendada", true),
      ]);
    } else {
      setOptions([]);
    }
  }

  function loadProposal(proposal: Proposal) {
    setEditingId(proposal.id);
    setCompanyId(proposal.company_id ?? "");
    setLeadId(proposal.lead_id ?? "");
    setClientName(proposal.client_name);
    setCompanyName(proposal.company_name);
    setStatus(proposal.status);
    setValidUntil(proposal.valid_until ?? addDaysISO(7));
    setNegotiationNotes(proposal.negotiation_notes ?? "");
    setOptions(proposal.options_json ?? []);
  }

  function handleSelectCompany(selectedId: string) {
    setCompanyId(selectedId);
    const foundCompany = companies.find((c) => c.id === selectedId);
    if (foundCompany) {
      setCompanyName(foundCompany.name);
      setClientName(foundCompany.contact_name);
      setLeadId(foundCompany.legacy_lead_id ?? "");
      return;
    }
    const foundLead = leads.find((l) => l.id === selectedId);
    if (foundLead) {
      setLeadId(foundLead.id);
      setClientName(foundLead.decision_maker);
      setCompanyName(foundLead.company_name);
    }
  }

  function addOption() {
    if (options.length >= 3) return;
    const nextIdx = options.length;
    const defaultService =
      activeServices[Math.min(nextIdx, activeServices.length - 1)];

    if (defaultService) {
      setOptions((prev) => [
        ...prev,
        createProposalOptionFromService(
          defaultService,
          OPTION_LABELS[nextIdx] ?? `Opção ${nextIdx + 1}`,
          nextIdx === 1
        ),
      ]);
    } else {
      setOptions((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          label: OPTION_LABELS[nextIdx] ?? `Opção ${nextIdx + 1}`,
          highlighted: nextIdx === 0,
          service_id: null,
          service_name: "Projeto Personalizado",
          description: "",
          setup_hours: 16,
          monthly_hours: 0,
          extra_monthly_cost: 0,
          floor_setup_price: 1000,
          floor_monthly_price: 0,
          setup_price: 1490,
          monthly_price: 0,
          delivery_days: 14,
          deliverables: [],
          pix_discount_pct: 0,
          fidelity_6m: false,
        },
      ]);
    }
  }

  function updateOption(optionId: string, patch: Partial<ProposalOption>) {
    setOptions((prev) =>
      prev.map((opt) => (opt.id === optionId ? { ...opt, ...patch } : opt))
    );
  }

  function setOptionService(optionId: string, serviceId: string) {
    const svc = services.find((s) => s.id === serviceId);
    if (!svc) return;
    setOptions((prev) =>
      prev.map((opt) => {
        if (opt.id !== optionId) return opt;
        return {
          ...opt,
          service_id: svc.id,
          service_name: svc.name,
          description: svc.description ?? "",
          setup_hours: Number(svc.setup_hours) || 0,
          monthly_hours: Number(svc.monthly_hours) || 0,
          extra_monthly_cost: Number(svc.extra_monthly_cost) || 0,
          floor_setup_price: Number(svc.floor_setup_price) || 0,
          floor_monthly_price: Number(svc.floor_monthly_price) || 0,
          setup_price: Number(svc.table_setup_price) || 0,
          monthly_price: Number(svc.table_monthly_price) || 0,
          deliverables: [...(svc.deliverables ?? [])],
          pix_discount_pct: 0,
          fidelity_6m: false,
        };
      })
    );
  }

  function toggleFidelity6m(opt: ProposalOption) {
    const next = !opt.fidelity_6m;
    const svc = services.find((s) => s.id === opt.service_id);
    const nextSetup = next
      ? opt.floor_setup_price > 0
        ? opt.floor_setup_price
        : opt.setup_price
      : svc
      ? Number(svc.table_setup_price)
      : opt.setup_price;

    updateOption(opt.id, {
      fidelity_6m: next,
      setup_price: nextSetup,
    });
  }

  function removeOption(optionId: string) {
    if (options.length <= 1) return;
    setOptions((prev) => prev.filter((o) => o.id !== optionId));
  }

  function setHighlightedOption(optionId: string) {
    setOptions((prev) =>
      prev.map((o) => ({ ...o, highlighted: o.id === optionId }))
    );
  }

  const budgetSuggestions = useMemo(() => {
    const maxSetup = Number(simSetupBudget);
    const maxMonthly = simMonthlyBudget ? Number(simMonthlyBudget) : null;
    return simulateClientBudget(maxSetup, maxMonthly, activeServices, metrics);
  }, [simSetupBudget, simMonthlyBudget, activeServices, metrics]);

  function applySuggestionToProposal(
    suggestion: ReturnType<typeof simulateClientBudget>[number]
  ) {
    const newOpt = createProposalOptionFromService(
      suggestion.service,
      "Ajustada ao Orçamento",
      true
    );
    newOpt.setup_price = suggestion.suggestedSetup;
    newOpt.monthly_price = suggestion.suggestedMonthly;
    newOpt.pix_discount_pct = suggestion.usePix10 ? 10 : 0;
    newOpt.fidelity_6m = suggestion.useFidelity6m;

    setOptions((prev) => {
      if (prev.length === 0) return [newOpt];
      if (prev.length < 3) return [...prev, newOpt];
      return [...prev.slice(0, 2), newOpt];
    });
    onNotify("success", `"${suggestion.service.name}" aplicada na cotação.`);
  }

  async function handleSaveProposal() {
    if (!companyName.trim() || !clientName.trim()) {
      onNotify("error", "Informe o nome do cliente e da empresa.");
      return;
    }
    if (options.length === 0) {
      onNotify("error", "Adicione pelo menos 1 opção na proposta.");
      return;
    }

    setSaving(true);
    try {
      const prevStatus = editingId
        ? proposals.find((p) => p.id === editingId)?.status
        : null;

      const payload = {
        company_id: companyId || null,
        lead_id: leadId || null,
        client_name: clientName.trim(),
        company_name: companyName.trim(),
        status,
        options_json: options,
        negotiation_notes: negotiationNotes.trim() || null,
        valid_until: validUntil || null,
      };

      if (editingId) {
        await onUpdateProposal(editingId, payload);
        if (status === "aprovada" && prevStatus !== "aprovada" && onApprovedProposal) {
          onApprovedProposal({
            id: editingId,
            ...payload,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
      } else {
        const created = await onCreateProposal(payload);
        if (created) {
          setEditingId(created.id);
          if (status === "aprovada" && onApprovedProposal) {
            onApprovedProposal(created);
          }
        }
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyWhatsApp() {
    const text = buildProposalWhatsAppText({
      client_name: clientName || "Cliente",
      company_name: companyName || "Empresa",
      options_json: options,
      valid_until: validUntil || null,
    });
    try {
      await navigator.clipboard.writeText(text);
      onNotify("success", "Resumo copiado para o WhatsApp.");
    } catch {
      onNotify("error", "Não foi possível copiar para a área de transferência.");
    }
  }

  const linkedCompany = companies.find((c) => c.id === companyId);
  const linkedLead = leads.find((l) => l.id === leadId);
  const directWaHref = useMemo(() => {
    const rawDigits = (
      linkedCompany?.whatsapp ??
      linkedLead?.phone ??
      ""
    ).replace(/\D/g, "");
    if (!rawDigits) return null;
    const fullNumber = rawDigits.startsWith("55") ? rawDigits : `55${rawDigits}`;
    const text = buildProposalWhatsAppText({
      client_name:
        clientName ||
        linkedCompany?.contact_name ||
        linkedLead?.decision_maker ||
        "Cliente",
      company_name:
        companyName ||
        linkedCompany?.name ||
        linkedLead?.company_name ||
        "Empresa",
      options_json: options,
      valid_until: validUntil || null,
    });
    return `https://wa.me/${fullNumber}?text=${encodeURIComponent(text)}`;
  }, [linkedCompany, linkedLead, clientName, companyName, options, validUntil]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* Left Sidebar: Saved Proposals */}
      <aside className="no-print xl:col-span-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--text)]">
              Propostas
            </h2>
            <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              {proposals.length}
            </span>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={resetNewProposal}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-2.5 py-1.5 font-display text-[12px] leading-[16px] font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nova</span>
          </motion.button>
        </div>

        <div className="crm-surface rounded-xl divide-y divide-[var(--border)] max-h-[260px] xl:max-h-[600px] overflow-y-auto">
          {proposals.length === 0 ? (
            <EmptyState
              compact
              icon={FileText}
              title="Sem propostas salvas"
              description="Monte uma proposta ao lado e salve para acompanhar."
            />
          ) : (
            proposals.map((prop) => {
              const active = editingId === prop.id;
              const statusStyle =
                prop.status === "aprovada"
                  ? {
                      color: "var(--success-soft-text)",
                      backgroundColor: "var(--success-soft)",
                      borderColor: "var(--status-ok-border)",
                    }
                  : prop.status === "enviada"
                  ? {
                      color: "var(--warning-soft-text)",
                      backgroundColor: "var(--warning-soft)",
                      borderColor: "var(--status-warn-border)",
                    }
                  : prop.status === "recusada"
                  ? {
                      color: "var(--danger-soft-text)",
                      backgroundColor: "var(--danger-soft)",
                      borderColor: "var(--status-danger-border)",
                    }
                  : undefined;

              return (
                <div
                  key={prop.id}
                  className={`p-3.5 transition-colors ${
                    active
                      ? "bg-[var(--surface-muted)]"
                      : "hover:bg-[var(--surface-muted)]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => loadProposal(prop)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="font-display text-xs font-semibold text-[var(--text)] truncate">
                        {prop.company_name}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
                        {prop.client_name} · {(prop.options_json ?? []).length}{" "}
                        {(prop.options_json ?? []).length === 1
                          ? "opção"
                          : "opções"}
                      </p>
                    </button>

                    <span
                      className="rounded-md border border-[var(--border)] px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] shrink-0"
                      style={statusStyle}
                    >
                      {PROPOSAL_STATUSES.find((s) => s.id === prop.status)
                        ?.label ?? prop.status}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                      {prop.valid_until
                        ? `Val. ${formatDateBR(prop.valid_until)}`
                        : formatDateBR(prop.created_at)}
                    </span>

                    {deletingId === prop.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteProposal(prop.id);
                          if (editingId === prop.id) resetNewProposal();
                          setDeletingId(null);
                        }}
                        className="rounded-md border px-1.5 py-0.5 text-[12px] leading-[16px] font-medium cursor-pointer"
                        style={{
                          color: "var(--danger-soft-text)",
                          backgroundColor: "var(--danger-soft)",
                          borderColor: "var(--status-danger-border)",
                        }}
                      >
                        Excluir?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(prop.id)}
                        className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                        title="Excluir proposta"
                        aria-label={`Excluir proposta de ${prop.company_name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Proposal Builder */}
      <div className="no-print xl:col-span-9 space-y-4 sm:space-y-5">
        {/* Top Action Bar & Metadata */}
        <section className="crm-surface rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <h2 className="font-display text-sm font-bold text-[var(--text)]">
                {editingId ? "Editando Proposta" : "Nova Proposta Comercial"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Copiar WhatsApp</span>
              </motion.button>

              {directWaHref && (
                <a
                  href={directWaHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Enviar WhatsApp</span>
                </a>
              )}

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => setPrintOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Visualizar / PDF</span>
              </motion.button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                disabled={saving}
                onClick={handleSaveProposal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Salvando..." : "Salvar proposta"}</span>
              </motion.button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                Vincular Empresa
              </label>
              <select
                value={companyId || leadId}
                onChange={(e) => handleSelectCompany(e.target.value)}
                className="crm-input w-full rounded-lg px-2.5 py-2 text-xs"
              >
                <option value="">Selecionar empresa...</option>
                {companies.length > 0
                  ? companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.contact_name})
                      </option>
                    ))
                  : leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.company_name} ({l.decision_maker})
                      </option>
                    ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                Empresa *
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Nome da empresa"
                className="crm-input w-full rounded-lg px-2.5 py-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                Decisor / Contato *
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Nome do cliente"
                className="crm-input w-full rounded-lg px-2.5 py-2 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProposalStatus)}
                className="crm-input w-full rounded-lg px-2.5 py-2 text-xs"
              >
                {PROPOSAL_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                Validade
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="crm-input w-full rounded-lg px-2.5 py-2 tabular-nums text-xs"
              />
            </div>
          </div>
        </section>

        {/* Smart Negotiation Lever: "Cliente só tem R$ X" Simulator */}
        <section className="crm-surface rounded-xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              <Calculator className="h-4 w-4 text-[var(--text-muted)] shrink-0 mt-0.5 sm:mt-0" />
              <div>
                <h3 className="font-display text-xs font-bold text-[var(--text)]">
                  Simulador &ldquo;Cliente só tem R$ X&rdquo;
                </h3>
                <p className="mt-0.5 text-[12px] leading-[16px] text-[var(--text-muted)]">
                  Digite o teto do cliente para sugerir escopos que cabem no
                  orçamento sem operar abaixo do custo base
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:flex items-center gap-2 w-full md:w-auto shrink-0">
              <input
                type="number"
                min="0"
                step="50"
                value={simSetupBudget}
                onChange={(e) => setSimSetupBudget(e.target.value)}
                placeholder="Setup máx. (R$)"
                className="crm-input w-full md:w-36 rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
              />
              <input
                type="number"
                min="0"
                step="50"
                value={simMonthlyBudget}
                onChange={(e) => setSimMonthlyBudget(e.target.value)}
                placeholder="Mensal máx. (opc.)"
                className="crm-input w-full md:w-36 rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
              />
            </div>
          </div>

          {Number(simSetupBudget) > 0 && (
            <div className="pt-3 border-t border-[var(--border)]">
              {budgetSuggestions.length === 0 ? (
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: "var(--warning-soft-text)" }}
                >
                  Nenhum serviço do cardápio cobre o custo base dentro de{" "}
                  <span className="tabular-nums">
                    {formatCurrency(Number(simSetupBudget))}
                  </span>
                  . Considere um escopo reduzido de entrada (ex.: página única
                  ou apenas gestão mensal).
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {budgetSuggestions.slice(0, 3).map((sug) => (
                    <div
                      key={sug.service.id}
                      className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="font-display text-xs font-semibold text-[var(--text)] truncate">
                            {sug.service.name}
                          </span>
                          <span className="rounded border border-[var(--border)] px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] shrink-0">
                            {sug.fitLabel}
                          </span>
                        </div>
                        <p className="mt-1 tabular-nums text-[12px] leading-[16px] font-medium text-[var(--text)]">
                          Setup {formatCurrencyCompact(sug.suggestedSetup)}
                          {sug.suggestedMonthly > 0 &&
                            ` + ${formatCurrencyCompact(
                              sug.suggestedMonthly
                            )}/m`}
                        </p>
                        <p className="mt-0.5 text-[12px] leading-[16px] text-[var(--text-muted)] leading-snug">
                          {sug.note}
                        </p>
                      </div>

                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => applySuggestionToProposal(sug)}
                        className="w-full rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] py-1.5 text-[12px] leading-[16px] font-medium text-[var(--text)] transition-colors cursor-pointer"
                      >
                        Aplicar na cotação
                      </motion.button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Anchored Options (1 to 3) */}
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xs font-bold text-[var(--text-muted)]">
              Opções Ancoradas ({options.length}/3)
            </h3>
            {options.length < 3 && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={addOption}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar opção</span>
              </motion.button>
            )}
          </div>

          <div
            className={`grid grid-cols-1 gap-4 ${
              options.length >= 2 ? "lg:grid-cols-2" : ""
            }`}
          >
            {options.map((opt, idx) => {
              const guardrail = computeOptionGuardrail(opt, metrics);
              const pixFinal = getEffectivePixSetup(opt);

              return (
                <motion.div
                  key={opt.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={APPLE_FAST}
                  className="crm-surface rounded-xl p-4 sm:p-5 space-y-3.5 flex flex-col justify-between"
                  style={{
                    borderColor:
                      guardrail.level === "below_cost"
                        ? "var(--status-danger-border)"
                        : guardrail.level === "below_floor"
                        ? "var(--status-warn-border)"
                        : opt.highlighted
                        ? "var(--border-strong)"
                        : undefined,
                  }}
                >
                  <div className="space-y-3">
                    {/* Option Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] shrink-0">
                          0{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={opt.label}
                          onChange={(e) =>
                            updateOption(opt.id, { label: e.target.value })
                          }
                          className="w-full rounded-md bg-transparent font-display text-xs font-bold text-[var(--text)] focus:outline-none focus:bg-[var(--bg-input)] px-1.5 py-0.5"
                        />
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => setHighlightedOption(opt.id)}
                          title="Marcar como recomendada"
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] leading-[16px] font-medium border transition-colors cursor-pointer ${
                            opt.highlighted
                              ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                              : "border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          <Star className="h-2.5 w-2.5" />
                          <span>Destaque</span>
                        </button>
                        {options.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeOption(opt.id)}
                            title="Remover opção"
                            aria-label="Remover opção"
                            className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Service Selector */}
                    <div className="space-y-1">
                      <label className="text-[12px] leading-[16px] tabular-nums text-[var(--text-muted)]">
                        Base do Cardápio
                      </label>
                      <select
                        value={opt.service_id ?? ""}
                        onChange={(e) =>
                          setOptionService(opt.id, e.target.value)
                        }
                        className="crm-input w-full rounded-lg px-2.5 py-2 text-xs"
                      >
                        <option value="">Personalizado</option>
                        {services.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Service Title */}
                    <div className="space-y-1">
                      <label className="text-[12px] leading-[16px] tabular-nums text-[var(--text-muted)]">
                        Título exibido ao cliente
                      </label>
                      <input
                        type="text"
                        value={opt.service_name}
                        onChange={(e) =>
                          updateOption(opt.id, { service_name: e.target.value })
                        }
                        className="crm-input w-full rounded-lg px-2.5 py-2 text-xs"
                      />
                    </div>

                    {/* Prices + Delivery */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[12px] leading-[16px] tabular-nums text-[var(--text-muted)]">
                          Setup (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={opt.setup_price}
                          onChange={(e) =>
                            updateOption(opt.id, {
                              setup_price: Number(e.target.value) || 0,
                            })
                          }
                          className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[12px] leading-[16px] tabular-nums text-[var(--text-muted)]">
                          Mensal (R$)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          value={opt.monthly_price}
                          onChange={(e) =>
                            updateOption(opt.id, {
                              monthly_price: Number(e.target.value) || 0,
                            })
                          }
                          className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[12px] leading-[16px] tabular-nums text-[var(--text-muted)]">
                          Prazo (dias)
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={opt.delivery_days}
                          onChange={(e) =>
                            updateOption(opt.id, {
                              delivery_days: Math.max(
                                1,
                                Number(e.target.value) || 7
                              ),
                            })
                          }
                          className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
                        />
                      </div>
                    </div>

                    {/* Alavanca 1 (Pix 5% / 10%) & Alavanca 2 (Fidelidade 6m) */}
                    <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                          Pix à vista (Setup):
                        </span>
                        <div className="inline-flex rounded-md border border-[var(--border)] p-0.5 bg-[var(--bg-input)]">
                          {([0, 5, 10] as const).map((pct) => (
                            <button
                              key={pct}
                              type="button"
                              onClick={() =>
                                updateOption(opt.id, { pix_discount_pct: pct })
                              }
                              className={`rounded px-2 py-0.5 tabular-nums text-[12px] leading-[16px] transition-colors cursor-pointer ${
                                opt.pix_discount_pct === pct
                                  ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
                              }`}
                            >
                              {pct === 0 ? "0%" : `-${pct}%`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {opt.pix_discount_pct > 0 && opt.setup_price > 0 && (
                        <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text)]">
                          À vista no Pix:{" "}
                          <strong>{formatCurrency(pixFinal)}</strong>{" "}
                          <span className="text-[var(--text-muted)]">
                            (parcelado: {formatCurrency(opt.setup_price)})
                          </span>
                        </p>
                      )}

                      {opt.monthly_price > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleFidelity6m(opt)}
                          className={`w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[12px] leading-[16px] transition-colors cursor-pointer ${
                            opt.fidelity_6m
                              ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent font-medium"
                              : "bg-[var(--bg-input)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          <span>Setup Piso c/ Fidelidade 6 meses</span>
                          <Check
                            className={`h-3.5 w-3.5 shrink-0 ${
                              opt.fidelity_6m ? "opacity-100" : "opacity-25"
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {/* Visual Guardrail */}
                    {guardrail.level !== "ok" ? (
                      <div
                        className="rounded-lg border p-2.5 space-y-1 text-[12px] leading-[16px]"
                        style={
                          guardrail.level === "below_cost"
                            ? {
                                color: "var(--danger-soft-text)",
                                backgroundColor: "var(--danger-soft)",
                                borderColor: "var(--status-danger-border)",
                              }
                            : {
                                color: "var(--warning-soft-text)",
                                backgroundColor: "var(--warning-soft)",
                                borderColor: "var(--status-warn-border)",
                              }
                        }
                      >
                        <div className="flex items-center gap-1.5 font-semibold">
                          {guardrail.level === "below_cost" ? (
                            <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>
                            {guardrail.level === "below_cost"
                              ? "Prejuízo operacional"
                              : "Abaixo do Preço Piso"}
                          </span>
                        </div>
                        {guardrail.messages.map((m, i) => (
                          <p key={i} className="leading-snug">
                            {m}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] px-1">
                        <span>
                          Piso: {formatCurrencyCompact(opt.floor_setup_price)}
                          {opt.floor_monthly_price > 0
                            ? ` + ${formatCurrencyCompact(
                                opt.floor_monthly_price
                              )}/m`
                            : ""}
                        </span>
                        <span style={{ color: "var(--success-soft-text)" }}>
                          Margem protegida
                        </span>
                      </div>
                    )}

                    {/* Editable Deliverables */}
                    <div className="space-y-1">
                      <label className="text-[12px] leading-[16px] tabular-nums text-[var(--text-muted)]">
                        Entregáveis (1 por linha)
                      </label>
                      <textarea
                        rows={4}
                        value={opt.deliverables.join("\n")}
                        onChange={(e) =>
                          updateOption(opt.id, {
                            deliverables: e.target.value
                              .split("\n")
                              .map((line) => line.trimEnd()),
                          })
                        }
                        className="crm-input w-full resize-none rounded-lg px-2.5 py-2 text-[12px] leading-[16px] leading-relaxed"
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Internal Negotiation Notes (never exported to PDF) */}
        <section className="crm-surface rounded-xl p-4 sm:p-5 space-y-2">
          <label className="block tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
            Notas internas de negociação (não aparece no PDF do cliente)
          </label>
          <textarea
            rows={2}
            value={negotiationNotes}
            onChange={(e) => setNegotiationNotes(e.target.value)}
            placeholder="Ex: Cliente mencionou teto de R$ 1.200 no setup; oferecer opção com fidelidade de 6m se pedir desconto."
            className="crm-input w-full resize-none rounded-lg px-3 py-2 text-xs"
          />
        </section>
      </div>

      {/* Print / PDF Modal */}
      <ProposalPrintModal
        open={printOpen}
        clientName={clientName}
        companyName={companyName}
        validUntil={validUntil || null}
        options={options.map((o) => ({
          ...o,
          deliverables: o.deliverables.filter((d) => d.trim().length > 0),
        }))}
        onClose={() => setPrintOpen(false)}
        onCopyWhatsApp={handleCopyWhatsApp}
      />
    </div>
  );
}
