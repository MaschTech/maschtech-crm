"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  FolderKanban,
  LifeBuoy,
  MessageCircle,
  PhoneCall,
} from "lucide-react";
import type {
  Lead,
  Project,
  RecurringClient,
  SupportTicket,
} from "@/types/database";
import {
  buildWhatsAppUrl,
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateShortBR,
  formatElapsedSLA,
} from "@/lib/format";
import type { ActiveTab } from "./ExecutiveKPIs";
import { EmptyState } from "./ui/EmptyState";

interface OverviewSectionProps {
  leads: Lead[];
  projects: Project[];
  clients: RecurringClient[];
  tickets: SupportTicket[];
  onNavigate: (tab: ActiveTab, options?: { filterFollowups?: boolean }) => void;
  onOpenLead: (lead: Lead) => void;
  onTogglePayment: (client: RecurringClient) => Promise<void>;
  onResolveTicket: (ticket: SupportTicket) => Promise<void>;
}

export function OverviewSection({
  leads,
  projects,
  clients,
  tickets,
  onNavigate,
  onOpenLead,
  onTogglePayment,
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

  const pendingClients = clients
    .filter((c) => c.active && c.payment_status === "pendente")
    .sort((a, b) => a.billing_day - b.billing_day);

  const openTickets = tickets
    .filter((t) => t.status === "aberto")
    .sort((a, b) => a.opened_at.localeCompare(b.opened_at));

  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const todayDay = new Date().getDate();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {/* 1. Quem chamar hoje */}
      <section className="crm-surface rounded-xl flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
              Chamar hoje
            </h2>
            <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {dueFollowups.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("pipeline", { filterFollowups: true })}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            Funil <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] flex-1">
          {dueFollowups.length === 0 ? (
            <EmptyState
              compact
              icon={PhoneCall}
              title="Agenda de contatos livre"
              description="Nenhum follow-up vencido ou agendado para hoje."
            />
          ) : (
            dueFollowups.slice(0, 7).map((lead) => {
              const days = diffDaysFromToday(lead.next_followup_date);
              const isOverdue = days !== null && days < 0;
              const waUrl = buildWhatsAppUrl(lead);

              return (
                <div
                  key={lead.id}
                  className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--bg-surface-hover)] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenLead(lead)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {lead.company_name}
                    </p>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <span className="truncate">{lead.decision_maker}</span>
                      <span>·</span>
                      <span
                        className="font-mono shrink-0"
                        style={{
                          color: isOverdue
                            ? "var(--status-danger-text)"
                            : "var(--status-warn-text)",
                        }}
                      >
                        {isOverdue ? `${Math.abs(days!)}d atraso` : "Hoje"}
                      </span>
                    </div>
                  </button>

                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`WhatsApp: ${lead.decision_maker}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* 2. Entregas & Próximos Prazos */}
      <section className="crm-surface rounded-xl flex flex-col overflow-hidden">
        <div className="px-4 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
              Prazos de entrega
            </h2>
            <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {activeProjects.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("projects")}
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            Produção <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] flex-1">
          {activeProjects.length === 0 ? (
            <EmptyState
              compact
              icon={FolderKanban}
              title="Produção vazia"
              description="Nenhum projeto ativo em desenvolvimento no momento."
            />
          ) : (
            activeProjects.slice(0, 7).map((project) => {
              const days = diffDaysFromToday(project.due_date) ?? 0;
              const total = project.checklist.length || 1;
              const done = project.checklist.filter((i) => i.done).length;
              const pct = Math.round((done / total) * 100);
              const toneStyle =
                days < 0
                  ? { color: "var(--status-danger-text)" }
                  : days <= 5
                  ? { color: "var(--status-warn-text)" }
                  : { color: "var(--status-ok-text)" };

              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onNavigate("projects")}
                  className="w-full text-left px-4 py-3 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--text-primary)] truncate">
                      {project.client_name}
                    </span>
                    <span
                      className="font-mono text-[11px] font-medium shrink-0"
                      style={toneStyle}
                    >
                      {days < 0
                        ? `${Math.abs(days)}d atraso`
                        : days === 0
                        ? "HOJE"
                        : `${days}d · ${formatDateShortBR(project.due_date)}`}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="h-1.5 flex-1 rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--text-primary)] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      {done}/{total}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* 3. Pendências de Pagamento & Chamados Abertos */}
      <div className="md:col-span-2 lg:col-span-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4 sm:gap-5">
        {/* Mensalidades Pendentes */}
        <section className="crm-surface rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
                Pagamentos pendentes
              </h2>
              <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {pendingClients.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("recurring")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              Carteira <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] flex-1">
            {pendingClients.length === 0 ? (
              <EmptyState
                compact
                icon={CheckCircle2}
                title="Carteira em dia"
                description="Nenhuma mensalidade pendente neste mês."
              />
            ) : (
              pendingClients.slice(0, 4).map((client) => {
                const isLate = todayDay > client.billing_day;
                return (
                  <div
                    key={client.id}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {client.client_name}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                        {formatCurrencyCompact(Number(client.monthly_value || 0))}{" "}
                        ·{" "}
                        <span
                          style={
                            isLate
                              ? { color: "var(--status-danger-text)" }
                              : undefined
                          }
                        >
                          Dia {String(client.billing_day).padStart(2, "0")}
                        </span>
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onTogglePayment(client)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                    >
                      <Check className="h-3 w-3" />
                      Pago
                    </motion.button>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Chamados Abertos */}
        <section className="crm-surface rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
                Chamados abertos
              </h2>
              <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {openTickets.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("recurring")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            >
              SLA <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] flex-1">
            {openTickets.length === 0 ? (
              <EmptyState
                compact
                icon={LifeBuoy}
                title="Sem chamados abertos"
                description="Todos os clientes recorrentes estão atendidos."
              />
            ) : (
              openTickets.slice(0, 4).map((ticket) => {
                const client = clientMap.get(ticket.client_id);
                return (
                  <div
                    key={ticket.id}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                        {ticket.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">
                        {client?.client_name ?? "Cliente"} ·{" "}
                        <span className="font-mono">
                          {formatElapsedSLA(ticket.opened_at)}
                        </span>
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onResolveTicket(ticket)}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
                    >
                      Resolver
                    </motion.button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
