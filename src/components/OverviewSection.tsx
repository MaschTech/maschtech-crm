"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  LifeBuoy,
  MessageCircle,
  Rocket,
  AlertTriangle,
} from "lucide-react";
import {
  LEAD_STAGES,
  type Lead,
  type Project,
  type RecurringClient,
  type SupportTicket,
} from "@/types/database";
import {
  buildWhatsAppUrl,
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateShortBR,
  formatElapsedSLA,
} from "@/lib/format";
import type { ActiveTab } from "./ExecutiveKPIs";

interface OverviewSectionProps {
  leads: Lead[];
  projects: Project[];
  clients: RecurringClient[];
  tickets: SupportTicket[];
  onNavigate: (tab: ActiveTab, options?: { filterFollowups?: boolean }) => void;
  onOpenLead: (lead: Lead) => void;
  onResolveTicket: (ticket: SupportTicket) => void;
}

export function OverviewSection({
  leads,
  projects,
  clients,
  tickets,
  onNavigate,
  onOpenLead,
  onResolveTicket,
}: OverviewSectionProps) {
  const dueFollowups = leads
    .filter((l) => {
      if (l.stage === "fechado" || l.stage === "perdido") return false;
      const d = diffDaysFromToday(l.next_followup_date);
      return d !== null && d <= 0;
    })
    .sort((a, b) =>
      (a.next_followup_date ?? "").localeCompare(b.next_followup_date ?? "")
    );

  const activeProjects = projects
    .filter((p) => p.status === "em_producao")
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const openTickets = tickets
    .filter((t) => t.status === "aberto")
    .sort((a, b) => a.opened_at.localeCompare(b.opened_at));

  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const maxStageCount = Math.max(
    1,
    ...LEAD_STAGES.map((s) => leads.filter((l) => l.stage === s.id).length)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-4"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Follow-ups de Hoje & Vencidos */}
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-semibold tracking-tight">
                Fila de Follow-up
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("pipeline", { filterFollowups: true })}
              className="text-xs text-[var(--text-muted)] hover:text-emerald-500 inline-flex items-center gap-1 transition cursor-pointer"
            >
              Funil <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {dueFollowups.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-7 w-7 text-emerald-500/70 mb-2" />
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Nenhum follow-up atrasado ou para hoje
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Seu comercial está em dia.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {dueFollowups.slice(0, 5).map((lead) => {
                const days = diffDaysFromToday(lead.next_followup_date);
                const isOverdue = days !== null && days < 0;
                const waUrl = buildWhatsAppUrl(lead);

                return (
                  <div
                    key={lead.id}
                    className="group flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-3 py-2.5 transition"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenLead(lead)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {lead.company_name}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="truncate">{lead.decision_maker}</span>
                        <span>•</span>
                        <span
                          className={`font-mono ${
                            isOverdue ? "text-red-400" : "text-amber-400"
                          }`}
                        >
                          {isOverdue
                            ? `${Math.abs(days!)}d atrasado`
                            : "Hoje"}
                        </span>
                      </div>
                    </button>

                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Abrir WhatsApp com mensagem pronta"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 hover:bg-emerald-500 hover:text-zinc-950 transition"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 2: Garantia de Prazo (Projetos Ativos) */}
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Rocket className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold tracking-tight">
                Próximas Entregas
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("projects")}
              className="text-xs text-[var(--text-muted)] hover:text-emerald-500 inline-flex items-center gap-1 transition cursor-pointer"
            >
              Produção <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {activeProjects.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <Rocket className="h-7 w-7 text-[var(--text-muted)]/50 mb-2" />
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Nenhum projeto em produção
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Feche um lead no funil para iniciar uma entrega.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeProjects.slice(0, 5).map((project) => {
                const days = diffDaysFromToday(project.due_date) ?? 0;
                const total = project.checklist.length || 1;
                const done = project.checklist.filter((i) => i.done).length;
                const pct = Math.round((done / total) * 100);
                const statusTone =
                  days < 0
                    ? "text-red-400 bg-red-500/15 border-red-500/25"
                    : days <= 5
                    ? "text-amber-400 bg-amber-500/15 border-amber-500/25"
                    : "text-emerald-400 bg-emerald-500/15 border-emerald-500/25";
                const barColor =
                  days < 0
                    ? "bg-red-500"
                    : days <= 5
                    ? "bg-amber-500"
                    : "bg-emerald-500";

                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => onNavigate("projects")}
                    className="w-full text-left rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] p-3 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {project.client_name}
                      </span>
                      <span
                        className={`shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium ${statusTone}`}
                      >
                        {days < 0
                          ? `${Math.abs(days)}d atraso`
                          : days === 0
                          ? "HOJE"
                          : `${days}d • ${formatDateShortBR(project.due_date)}`}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-[var(--border-hairline)] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        {pct}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Column 3: Chamados SLA em Aberto */}
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-semibold tracking-tight">
                Chamados SLA Abertos
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("recurring")}
              className="text-xs text-[var(--text-muted)] hover:text-emerald-500 inline-flex items-center gap-1 transition cursor-pointer"
            >
              Carteira <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {openTickets.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-7 w-7 text-emerald-500/70 mb-2" />
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Zero chamados pendentes
              </p>
              <p className="text-[11px] text-[var(--text-muted)] mt-1">
                Todos os clientes recorrentes estão atendidos.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {openTickets.slice(0, 5).map((ticket) => {
                const client = clientMap.get(ticket.client_id);
                return (
                  <div
                    key={ticket.id}
                    className="rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3 flex items-start justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {ticket.priority === "urgente" && (
                          <AlertTriangle className="h-3 w-3 text-red-500 shrink-0" />
                        )}
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {ticket.title}
                        </p>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5 truncate">
                        {client?.client_name ?? "Cliente"} • aberto há{" "}
                        <span className="font-mono text-[var(--text-secondary)]">
                          {formatElapsedSLA(ticket.opened_at)}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onResolveTicket(ticket)}
                      className="shrink-0 rounded-lg bg-emerald-500/10 hover:bg-emerald-500 hover:text-zinc-950 border border-emerald-500/25 px-2 py-1 text-[11px] font-medium text-emerald-500 transition cursor-pointer"
                    >
                      Resolver
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Summary Strip: Snapshot do Funil Comercial */}
      <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4">
        <div className="flex items-center justify-between mb-3.5">
          <div>
            <h2 className="text-sm font-semibold tracking-tight">
              Distribuição do Funil de Prospecção
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Visão consolidada por etapa comercial da Masch Tech
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("pipeline")}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition cursor-pointer"
          >
            Abrir Kanban
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {LEAD_STAGES.map((stage) => {
            const stageLeads = leads.filter((l) => l.stage === stage.id);
            const stageVal = stageLeads.reduce(
              (acc, l) => acc + Number(l.setup_value || 0) + Number(l.monthly_value || 0),
              0
            );
            const widthPct = Math.round((stageLeads.length / maxStageCount) * 100);

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => onNavigate("pipeline")}
                className="text-left rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] p-3 transition cursor-pointer"
              >
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${stage.dotColor}`} />
                  <span className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                    {stage.shortLabel}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-1">
                  <span className="font-mono text-lg font-semibold text-[var(--text-primary)]">
                    {stageLeads.length}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                    {formatCurrencyCompact(stageVal)}
                  </span>
                </div>
                <div className="mt-2 h-1 w-full rounded-full bg-[var(--border-hairline)] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${stage.dotColor} opacity-80 transition-all duration-300`}
                    style={{ width: `${stageLeads.length === 0 ? 0 : Math.max(10, widthPct)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
