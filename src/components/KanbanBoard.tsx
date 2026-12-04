"use client";

import { useState, type DragEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Filter,
  GripVertical,
  MessageCircle,
  Plus,
  Rocket,
  Search,
  Sparkles,
  User,
  X,
  Check,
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

interface KanbanBoardProps {
  leads: Lead[];
  projects: Project[];
  onlyFollowups: boolean;
  onToggleOnlyFollowups: () => void;
  onMoveLead: (leadId: string, newStage: LeadStage) => Promise<void>;
  onSelectLead: (lead: Lead) => void;
  onOpenNewLead: (defaultStage?: LeadStage) => void;
  onConvertLeadToProject: (lead: Lead) => void;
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
}: KanbanBoardProps) {
  const [search, setSearch] = useState("");
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [mobileStageFilter, setMobileStageFilter] = useState<LeadStage | "all">("all");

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
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar empresa, decisor, nicho ou dor..."
              className="w-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] pl-9 pr-8 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/50 transition"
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
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer shrink-0 ${
              onlyFollowups
                ? "bg-amber-500/15 border-amber-500/35 text-amber-400"
                : "bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span className="hidden xs:inline">Follow-ups Hoje</span>
            <span className="xs:hidden">Hoje</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenNewLead("mapeado")}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] px-3.5 py-2 text-xs font-semibold text-zinc-950 shadow-[0_4px_16px_rgba(16,185,129,0.25)] transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo Lead</span>
        </button>
      </div>

      {/* Mobile Stage Pills */}
      <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setMobileStageFilter("all")}
          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition cursor-pointer ${
            mobileStageFilter === "all"
              ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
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
              className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium border transition cursor-pointer ${
                mobileStageFilter === stage.id
                  ? "bg-emerald-500/15 border-emerald-500/35 text-emerald-400"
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
              className={`snap-start shrink-0 w-[86vw] sm:w-[300px] lg:w-[292px] rounded-2xl border transition-all duration-150 flex flex-col max-h-[calc(100vh-280px)] min-h-[420px] ${
                isOver
                  ? "bg-emerald-500/[0.06] border-emerald-500/50 ring-1 ring-emerald-500/30"
                  : "bg-[var(--bg-surface)]/70 border-[var(--border-hairline)]"
              }`}
            >
              {/* Column Header */}
              <div className="p-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${stage.dotColor}`}
                    />
                    <h3 className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {stage.label}
                    </h3>
                    <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                      {columnLeads.length}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[var(--text-muted)]">
                    {formatCurrencyCompact(columnValue)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNewLead(stage.id)}
                  title={`Adicionar lead em ${stage.label}`}
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Cards Container */}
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

                    return (
                      <motion.div
                        key={lead.id}
                        layout
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.18 }}
                      >
                        <div
                          draggable
                          onDragStart={(e) => handleDragStart(e, lead.id)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onSelectLead(lead)}
                          className={`group relative rounded-xl bg-[var(--bg-surface)] border p-3 transition-all duration-150 cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] ${
                            draggingId === lead.id
                              ? "opacity-45 scale-[0.98] border-emerald-500/40"
                              : isOverdue
                              ? "border-red-500/35"
                              : "border-[var(--border-hairline)]"
                          }`}
                        >
                          {/* Top row: Company + Drag handle + WhatsApp quick action */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <GripVertical className="hidden md:block h-3.5 w-3.5 text-[var(--text-muted)]/50 group-hover:text-[var(--text-muted)] shrink-0 -ml-1 cursor-grab" />
                                <h4 className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                                  {lead.company_name}
                                </h4>
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                                <User className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
                                <span className="truncate">
                                  {lead.decision_maker}
                                </span>
                              </div>
                            </div>

                            {waUrl ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                title={`Abrir WhatsApp para ${lead.decision_maker}`}
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 border border-emerald-500/25 text-emerald-500 hover:bg-emerald-500 hover:text-zinc-950 transition"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </a>
                            ) : (
                              <span
                                title="Adicione o telefone no card para ativar o WhatsApp"
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-muted)]/40"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </span>
                            )}
                          </div>

                          {/* Niche & Pain Tags */}
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                              {lead.niche}
                            </span>
                            {lead.pain_points.slice(0, 2).map((pain) => (
                              <span
                                key={pain}
                                className="inline-flex items-center rounded-md bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 text-[10px] font-medium text-amber-400"
                              >
                                {pain}
                              </span>
                            ))}
                            {lead.pain_points.length > 2 && (
                              <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                                +{lead.pain_points.length - 2}
                              </span>
                            )}
                          </div>

                          {/* Financial Values */}
                          <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 font-mono text-[11px]">
                              <span className="text-[var(--text-primary)] font-medium">
                                {formatCurrencyCompact(Number(lead.setup_value || 0))}
                              </span>
                              <span className="text-[var(--text-muted)]">+</span>
                              <span className="text-emerald-500">
                                {formatCurrencyCompact(Number(lead.monthly_value || 0))}
                                /m
                              </span>
                            </div>

                            {/* Follow-up date badge */}
                            {lead.next_followup_date && (
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                                  isOverdue
                                    ? "bg-red-500/15 text-red-400 border border-red-500/30"
                                    : isToday
                                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                    : "bg-[var(--bg-subtle)] text-[var(--text-muted)] border border-[var(--border-hairline)]"
                                }`}
                              >
                                <Calendar className="h-2.5 w-2.5" />
                                {isOverdue
                                  ? `${formatDateShortBR(lead.next_followup_date)}!`
                                  : isToday
                                  ? "Hoje"
                                  : formatDateShortBR(lead.next_followup_date)}
                              </span>
                            )}
                          </div>

                          {/* Quick Stage Switcher (ideal for mobile & rapid triage) */}
                          <div
                            className="mt-2.5 flex items-center justify-between gap-2 md:hidden"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label="Alterar etapa do lead"
                              value={lead.stage}
                              onChange={(e) =>
                                onMoveLead(lead.id, e.target.value as LeadStage)
                              }
                              className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-secondary)] focus:outline-none focus:border-emerald-500/50"
                            >
                              {LEAD_STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  Etapa: {s.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Fechado -> Send to Production button */}
                          {stage.id === "fechado" && (
                            <div
                              className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)]"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {alreadyInProduction ? (
                                <div className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 text-[11px] font-medium text-emerald-400">
                                  <Check className="h-3 w-3" />
                                  <span>Já em Produção</span>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onConvertLeadToProject(lead)}
                                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-950 transition cursor-pointer"
                                >
                                  <Rocket className="h-3 w-3" />
                                  <span>Enviar para Produção</span>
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
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-hairline)] py-8 px-4 text-center">
                    <Sparkles className="h-4 w-4 text-[var(--text-muted)]/50 mb-1.5" />
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Arraste um card ou clique em +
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
