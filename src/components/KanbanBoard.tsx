"use client";

import { useState, type DragEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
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

  const isSingleMobileStage = mobileStageFilter !== "all";

  return (
    <div className="space-y-4">
      {/* Responsive Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="relative w-full sm:flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa, contato, nicho ou dor..."
            className="crm-input w-full rounded-lg pl-9 pr-8 py-2 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onToggleOnlyFollowups}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer shrink-0"
            style={
              onlyFollowups
                ? {
                    backgroundColor: "var(--warning-soft)",
                    borderColor: "var(--status-warn-border)",
                    color: "var(--warning-soft-text)",
                  }
                : {
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--text-muted)",
                  }
            }
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Follow-ups hoje</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenNewLead("mapeado")}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Novo lead</span>
          </motion.button>
        </div>
      </div>

      {/* Mobile & Tablet Stage Filter Pills (< 1024px) */}
      <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-4 px-4 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => setMobileStageFilter("all")}
          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[12px] leading-[16px] font-medium border transition-colors cursor-pointer ${
            mobileStageFilter === "all"
              ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent font-semibold"
              : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]"
          }`}
        >
          Todas{" "}
          <span className="tabular-nums text-[12px] leading-[16px] opacity-80">
            ({filteredLeads.length})
          </span>
        </button>
        {LEAD_STAGES.map((stage) => {
          const count = filteredLeads.filter(
            (l) => l.stage === stage.id
          ).length;
          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => setMobileStageFilter(stage.id)}
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] leading-[16px] font-medium border transition-colors cursor-pointer ${
                mobileStageFilter === stage.id
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent font-semibold"
                  : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)]"
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${stage.dotColor}`} />
              <span>{stage.shortLabel}</span>
              <span className="tabular-nums text-[12px] leading-[16px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Kanban Columns — smooth horizontal scroll with snap per column on mobile/tablet */}
      <div className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-px-4 sm:scroll-px-0 snap-x snap-mandatory lg:snap-none scroll-smooth">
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
              className={`snap-start snap-always shrink-0 rounded-xl border transition-colors flex flex-col max-h-[calc(100dvh-250px)] min-h-[420px] ${
                isSingleMobileStage
                  ? "w-full max-w-none lg:w-[292px]"
                  : "w-[84vw] max-w-[320px] sm:w-[304px] lg:w-[292px]"
              } ${
                isOver
                  ? "bg-[var(--surface-muted)] border-[var(--border-strong)]"
                  : "bg-[var(--surface-muted)] border-[var(--border)]"
              }`}
            >
              {/* Column Header */}
              <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${stage.dotColor}`}
                    />
                    <h3 className="font-display text-xs font-semibold text-[var(--text)] truncate">
                      {stage.label}
                    </h3>
                    <span className="rounded bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                      {columnLeads.length}
                    </span>
                  </div>
                  <p className="mt-1 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                    {formatCurrencyCompact(columnValue)}
                  </p>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={() => onOpenNewLead(stage.id)}
                  title={`Adicionar em ${stage.label}`}
                  aria-label={`Adicionar lead em ${stage.label}`}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                </motion.button>
              </div>

              {/* Column Cards */}
              <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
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
                          className={`group crm-surface rounded-lg p-3 transition-colors cursor-pointer hover:border-[var(--border-strong)] ${
                            draggingId === lead.id ? "opacity-45" : ""
                          }`}
                          style={{
                            borderColor: isOverdue
                              ? "var(--status-danger-border)"
                              : undefined,
                          }}
                        >
                          {/* Header: Business + Contact + Quick Actions */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1">
                                <GripVertical className="hidden lg:block h-3.5 w-3.5 text-[var(--text-muted)]/40 group-hover:text-[var(--text-muted)] shrink-0 -ml-1 cursor-grab" />
                                <h4 className="font-display text-[13px] leading-[18px] font-semibold text-[var(--text)] truncate">
                                  {lead.company_name}
                                </h4>
                              </div>
                              <p className="mt-0.5 text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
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
                                aria-label={`Gerar proposta para ${lead.company_name}`}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </button>
                              {waUrl ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Abrir WhatsApp para ${lead.decision_maker}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] transition-colors"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                              ) : (
                                <span
                                  title="Sem telefone cadastrado"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-muted)]/35"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Niche & Primary Pain */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                              {lead.niche}
                            </span>
                            {primaryPain && (
                              <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 text-[12px] leading-[16px] text-[var(--text-muted)]">
                                {primaryPain}
                              </span>
                            )}
                            {lead.pain_points.length > 1 && (
                              <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                                +{lead.pain_points.length - 1}
                              </span>
                            )}
                          </div>

                          {/* Value & Follow-up Date */}
                          <div className="mt-2.5 pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                            <div className="tabular-nums text-[12px] leading-[16px] font-medium text-[var(--text)] truncate">
                              <span>
                                {formatCurrencyCompact(
                                  Number(lead.setup_value || 0)
                                )}
                              </span>
                              <span className="font-normal text-[var(--text-muted)]">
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
                                className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] font-medium shrink-0"
                                style={
                                  isOverdue
                                    ? {
                                        color: "var(--danger-soft-text)",
                                        backgroundColor:
                                          "var(--danger-soft)",
                                        borderColor:
                                          "var(--status-danger-border)",
                                      }
                                    : isToday
                                    ? {
                                        color: "var(--warning-soft-text)",
                                        backgroundColor:
                                          "var(--warning-soft)",
                                        borderColor:
                                          "var(--status-warn-border)",
                                      }
                                    : {
                                        color: "var(--text-muted)",
                                        backgroundColor: "transparent",
                                        borderColor: "var(--border)",
                                      }
                                }
                              >
                                <Calendar className="h-2.5 w-2.5" />
                                {isOverdue
                                  ? formatDateShortBR(lead.next_followup_date)
                                  : isToday
                                  ? "Hoje"
                                  : formatDateShortBR(lead.next_followup_date)}
                              </span>
                            )}
                          </div>

                          {/* Touch Stage Selector (< 1024px) */}
                          <div
                            className="mt-2.5 lg:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label="Mover etapa"
                              value={lead.stage}
                              onChange={(e) =>
                                onMoveLead(lead.id, e.target.value as LeadStage)
                              }
                              className="crm-input w-full rounded-md px-2 py-1.5 text-[12px] leading-[16px] text-[var(--text-muted)]"
                            >
                              {LEAD_STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  Etapa: {s.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Fechado -> Converter direto em Projeto em Produção */}
                          {stage.id === "fechado" && (
                            <div
                              className="mt-2.5 pt-2 border-t border-[var(--border)]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {alreadyInProduction ? (
                                <div
                                  className="flex items-center justify-center gap-1 rounded-md border px-2 py-1 text-[12px] leading-[16px] font-medium"
                                  style={{
                                    color: "var(--success-soft-text)",
                                    backgroundColor: "var(--success-soft)",
                                    borderColor: "var(--status-ok-border)",
                                  }}
                                >
                                  <Check className="h-3 w-3" />
                                  <span>Em produção</span>
                                </div>
                              ) : (
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => onConvertLeadToProject(lead)}
                                  className="w-full inline-flex items-center justify-center gap-1 rounded-md bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-2.5 py-1.5 font-display text-[12px] leading-[16px] font-semibold text-[var(--primary-fg)] transition cursor-pointer"
                                >
                                  <span>Converter em produção</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </motion.button>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {columnLeads.length === 0 && (
                  <div className="rounded-lg border border-dashed border-[var(--border)] py-7 px-3 text-center">
                    <p className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                      Nenhum lead nesta etapa
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
