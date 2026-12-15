"use client";

import { useState, type DragEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Check,
  FileText,
  Filter,
  GripVertical,
  MessageCircle,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  LEAD_STAGES,
  type Lead,
  type LeadStage,
  type Project,
} from "@/types/database";
import {
  buildWhatsAppUrl,
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateShortBR,
} from "@/lib/format";
import { APPLE_FAST } from "@/lib/motion";

interface KanbanBoardProps {
  leads: Lead[];
  projects: Project[];
  onlyFollowups: boolean;
  onToggleOnlyFollowups: () => void;
  onMoveLead: (leadId: string, newStage: LeadStage) => Promise<void>;
  onSelectLead: (lead: Lead) => void;
  onOpenNewLead: (defaultStage?: LeadStage) => void;
  onConvertLeadToProject: (lead: Lead) => void;
  onGenerateProposalFromLead: (lead: Lead) => void;
}

export function KanbanBoard({
  leads,
  projects,
  onlyFollowups,
  onToggleOnlyFollowups,
  onMoveLead,
  onSelectLead,
  onOpenNewLead,
  onConvertLeadToProject,
  onGenerateProposalFromLead,
}: KanbanBoardProps) {
  const [search, setSearch] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [mobileStageFilter, setMobileStageFilter] = useState<LeadStage | "all">(
    "all"
  );

  const convertedLeadIds = new Set(
    projects.map((p) => p.lead_id).filter((id): id is string => Boolean(id))
  );

  const normalizedQuery = search.trim().toLowerCase();

  const filteredLeads = leads.filter((lead) => {
    if (onlyFollowups) {
      if (lead.stage === "fechado" || lead.stage === "perdido") return false;
      const d = diffDaysFromToday(lead.next_followup_date);
      if (d === null || d > 0) return false;
    }

    if (!normalizedQuery) return true;
    return (
      lead.company_name.toLowerCase().includes(normalizedQuery) ||
      lead.decision_maker.toLowerCase().includes(normalizedQuery) ||
      lead.niche.toLowerCase().includes(normalizedQuery) ||
      lead.pain_points.some((p) => p.toLowerCase().includes(normalizedQuery))
    );
  });

  function handleDragStart(e: DragEvent<HTMLDivElement>, leadId: string) {
    setDraggingId(leadId);
    e.dataTransfer.setData("text/plain", leadId);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverStage(null);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, stageId: LeadStage) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStage !== stageId) {
      setDragOverStage(stageId);
    }
  }

  async function handleDrop(e: DragEvent<HTMLDivElement>, stageId: LeadStage) {
    e.preventDefault();
    const leadId = e.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    setDragOverStage(null);

    if (!leadId) return;
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.stage === stageId) return;

    await onMoveLead(leadId, stageId);
  }

  const visibleStages =
    mobileStageFilter === "all"
      ? LEAD_STAGES
      : LEAD_STAGES.filter((s) => s.id === mobileStageFilter);

  return (
    <div className="space-y-3.5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar empresa, contato, nicho ou dor..."
              className="w-full rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] pl-9 pr-8 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleOnlyFollowups}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer shrink-0"
            style={
              onlyFollowups
                ? {
                    backgroundColor: "var(--status-warn-bg)",
                    borderColor: "var(--status-warn-border)",
                    color: "var(--status-warn-text)",
                  }
                : {
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-hairline)",
                    color: "var(--text-secondary)",
                  }
            }
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Follow-ups hoje</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenNewLead("mapeado")}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] active:scale-[0.99] px-3.5 py-2 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo lead</span>
        </button>
      </div>

      {/* Mobile Stage Filter Pills */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setMobileStageFilter("all")}
          className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
            mobileStageFilter === "all"
              ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-transparent"
              : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
          }`}
        >
          Todas ({filteredLeads.length})
        </button>
        {LEAD_STAGES.map((stage) => {
          const count = filteredLeads.filter((l) => l.stage === stage.id).length;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setMobileStageFilter(stage.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                mobileStageFilter === stage.id
                  ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-transparent"
                  : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${stage.dotColor}`} />
              {stage.shortLabel}
              <span className="font-mono text-[10px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Kanban Columns */}
      <div className="flex gap-3 overflow-x-auto pb-3 -mx-1 px-1 snap-x snap-mandatory md:snap-none">
        {visibleStages.map((stage) => {
          const columnLeads = filteredLeads.filter((l) => l.stage === stage.id);
          const columnValue = columnLeads.reduce(
            (acc, l) =>
              acc + Number(l.setup_value || 0) + Number(l.monthly_value || 0),
            0
          );
          const isOver = dragOverStage === stage.id;

          return (
            <div
              key={stage.id}
              onDragOver={(e) => handleDragOver(e, stage.id)}
              onDragLeave={() => {
                if (dragOverStage === stage.id) setDragOverStage(null);
              }}
              onDrop={(e) => handleDrop(e, stage.id)}
              className={`snap-start shrink-0 w-[86vw] sm:w-[296px] lg:w-[286px] rounded-xl border transition-colors flex flex-col max-h-[calc(100vh-260px)] min-h-[420px] ${
                isOver
                  ? "bg-[var(--bg-surface-hover)] border-[var(--border-strong)]"
                  : "bg-[var(--bg-subtle)] border-[var(--border-hairline)]"
              }`}
            >
              {/* Column Header */}
              <div className="px-3 py-2.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${stage.dotColor}`}
                    />
                    <h3 className="font-display text-xs font-semibold text-[var(--text-primary)] truncate">
                      {stage.label}
                    </h3>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {columnLeads.length}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    {formatCurrencyCompact(columnValue)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNewLead(stage.id)}
                  title={`Adicionar em ${stage.label}`}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Column Cards */}
              <div className="flex-1 overflow-y-auto p-2 space-y-2">
                <AnimatePresence initial={false}>
                  {columnLeads.map((lead) => {
                    const followupDays = diffDaysFromToday(
                      lead.next_followup_date
                    );
                    const isOverdue =
                      followupDays !== null &&
                      followupDays < 0 &&
                      lead.stage !== "fechado" &&
                      lead.stage !== "perdido";
                    const isToday =
                      followupDays === 0 &&
                      lead.stage !== "fechado" &&
                      lead.stage !== "perdido";
                    const waUrl = buildWhatsAppUrl(lead);
                    const alreadyInProduction = convertedLeadIds.has(lead.id);
                    const primaryPain = lead.pain_points[0];

                    return (
                      <motion.div
                        key={lead.id}
                        layout
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                        transition={APPLE_FAST}
                      >
                        <div
                          draggable
                          onDragStart={(e) => handleDragStart(e, lead.id)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onSelectLead(lead)}
                          className={`group rounded-lg bg-[var(--bg-surface)] border p-3 transition-colors cursor-pointer hover:border-[var(--border-strong)] ${
                            draggingId === lead.id ? "opacity-45" : ""
                          }`}
                          style={{
                            borderColor: isOverdue
                              ? "var(--status-danger-border)"
                              : undefined,
                          }}
                        >
                          {/* Header: Business + Contact + Direct WhatsApp */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1">
                                <GripVertical className="hidden md:block h-3.5 w-3.5 text-[var(--text-muted)]/40 group-hover:text-[var(--text-muted)] shrink-0 -ml-1 cursor-grab" />
                                <h4 className="font-display text-[13px] font-semibold text-[var(--text-primary)] truncate">
                                  {lead.company_name}
                                </h4>
                              </div>
                              <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] truncate">
                                {lead.decision_maker}
                              </p>
                            </div>

                            <div
                              className="flex items-center gap-1 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => onGenerateProposalFromLead(lead)}
                                title={`Gerar Proposta para ${lead.company_name}`}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </button>
                              {waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Abrir WhatsApp para ${lead.decision_maker}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <span
                                  title="Sem telefone cadastrado"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)]/35"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Niche & Primary Pain */}
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                              {lead.niche}
                            </span>
                            {primaryPain && (
                              <span className="rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                                {primaryPain}
                              </span>
                            )}
                            {lead.pain_points.length > 1 && (
                              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                +{lead.pain_points.length - 1}
                              </span>
                            )}
                          </div>

                          {/* Value & Follow-up Date */}
                          <div className="mt-2.5 pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                            <div className="font-mono text-[11px] text-[var(--text-primary)] truncate">
                              <span>
                                {formatCurrencyCompact(
                                  Number(lead.setup_value || 0)
                                )}
                              </span>
                              <span className="text-[var(--text-muted)]">
                                {" "}
                                +{" "}
                                {formatCurrencyCompact(
                                  Number(lead.monthly_value || 0)
                                )}
                                /m
                              </span>
                            </div>

                            {lead.next_followup_date && (
                              <span
                                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium shrink-0"
                                style={
                                  isOverdue
                                    ? {
                                        color: "var(--status-danger-text)",
                                        backgroundColor:
                                          "var(--status-danger-bg)",
                                        borderColor:
                                          "var(--status-danger-border)",
                                      }
                                    : isToday
                                    ? {
                                        color: "var(--status-warn-text)",
                                        backgroundColor:
                                          "var(--status-warn-bg)",
                                        borderColor:
                                          "var(--status-warn-border)",
                                      }
                                    : {
                                        color: "var(--text-muted)",
                                        backgroundColor: "transparent",
                                        borderColor: "var(--border-hairline)",
                                      }
                                }
                              >
                                <Calendar className="h-2.5 w-2.5" />
                                {isOverdue
                                  ? `${formatDateShortBR(
                                      lead.next_followup_date
                                    )}`
                                  : isToday
                                  ? "Hoje"
                                  : formatDateShortBR(lead.next_followup_date)}
                              </span>
                            )}
                          </div>

                          {/* Mobile Stage Selector */}
                          <div
                            className="mt-2 md:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label="Mover etapa"
                              value={lead.stage}
                              onChange={(e) =>
                                onMoveLead(lead.id, e.target.value as LeadStage)
                              }
                              className="w-full rounded-md bg-[var(--bg-input)] border border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-secondary)] focus:outline-none"
                            >
                              {LEAD_STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Fechado -> Converter direto em Projeto em Produção */}
                          {stage.id === "fechado" && (
                            <div
                              className="mt-2.5 pt-2 border-t border-[var(--border-hairline)]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {alreadyInProduction ? (
                                <div
                                  className="flex items-center justify-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium"
                                  style={{
                                    color: "var(--status-ok-text)",
                                    backgroundColor: "var(--status-ok-bg)",
                                    borderColor: "var(--status-ok-border)",
                                  }}
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Em produção</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onConvertLeadToProject(lead)}
                                  className="w-full inline-flex items-center justify-center gap-1 rounded-md bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-2.5 py-1.5 font-display text-[11px] font-semibold text-[var(--accent-fg)] transition cursor-pointer"
                                >
                                  <span>Converter em produção</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {columnLeads.length === 0 && (
                  <p className="py-6 text-center text-[11px] text-[var(--text-muted)]">
                    Vazio
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
