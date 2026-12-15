"use client";

import type { Lead, Project, RecurringClient } from "@/types/database";
import {
  diffDaysFromToday,
  formatCurrency,
  formatCurrencyCompact,
  formatDateShortBR,
} from "@/lib/format";

export type ActiveTab =
  | "overview"
  | "pipeline"
  | "projects"
  | "recurring"
  | "finance_costs"
  | "service_catalog"
  | "proposals"
  | "dre_simulator";

interface ExecutiveKPIsProps {
  leads: Lead[];
  projects: Project[];
  clients: RecurringClient[];
  onSelectTab: (tab: ActiveTab, options?: { filterFollowups?: boolean }) => void;
}

export function ExecutiveKPIs({
  leads,
  projects,
  clients,
  onSelectTab,
}: ExecutiveKPIsProps) {
  // 1. MRR Ativo
  const activeClients = clients.filter((c) => c.active);
  const mrr = activeClients.reduce(
    (acc, c) => acc + Number(c.monthly_value || 0),
    0
  );
  const paidCount = activeClients.filter(
    (c) => c.payment_status === "pago"
  ).length;
  const pendingCount = activeClients.length - paidCount;

  // 2. Pipeline em Aberto
  const negotiatingLeads = leads.filter(
    (l) => l.stage !== "fechado" && l.stage !== "perdido"
  );
  const pipelineSetup = negotiatingLeads.reduce(
    (acc, l) => acc + Number(l.setup_value || 0),
    0
  );
  const pipelineMonthly = negotiatingLeads.reduce(
    (acc, l) => acc + Number(l.monthly_value || 0),
    0
  );
  const pipelineTotal = pipelineSetup + pipelineMonthly;

  // 3. Entregas Ativas & Próximo Prazo
  const activeProjects = projects.filter((p) => p.status === "em_producao");
  const nearestProject =
    [...activeProjects].sort((a, b) => a.due_date.localeCompare(b.due_date))[0] ??
    null;
  const nearestDays = nearestProject
    ? diffDaysFromToday(nearestProject.due_date)
    : null;

  const deadlineStatusStyle =
    nearestDays !== null && nearestDays < 0
      ? {
          color: "var(--status-danger-text)",
          backgroundColor: "var(--status-danger-bg)",
          borderColor: "var(--status-danger-border)",
        }
      : nearestDays !== null && nearestDays <= 5
      ? {
          color: "var(--status-warn-text)",
          backgroundColor: "var(--status-warn-bg)",
          borderColor: "var(--status-warn-border)",
        }
      : {
          color: "var(--status-ok-text)",
          backgroundColor: "var(--status-ok-bg)",
          borderColor: "var(--status-ok-border)",
        };

  // 4. Follow-ups de Hoje / Atrasados
  const dueFollowups = negotiatingLeads.filter((l) => {
    const d = diffDaysFromToday(l.next_followup_date);
    return d !== null && d <= 0;
  });
  const overdueFollowups = dueFollowups.filter((l) => {
    const d = diffDaysFromToday(l.next_followup_date);
    return d !== null && d < 0;
  });

  return (
    <section
      aria-label="Resumo Operacional"
      className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)]">
        {/* 1. MRR Ativo */}
        <button
          type="button"
          onClick={() => onSelectTab("recurring")}
          className="text-left px-4 py-3.5 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              MRR Ativo
            </span>
            {activeClients.length > 0 && (
              <span
                className="font-mono text-[11px]"
                style={{
                  color:
                    pendingCount > 0
                      ? "var(--status-warn-text)"
                      : "var(--status-ok-text)",
                }}
              >
                {paidCount}/{activeClients.length} em dia
              </span>
            )}
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {formatCurrency(mrr)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {activeClients.length === 0
              ? "Sem clientes recorrentes"
              : pendingCount > 0
              ? `${pendingCount} ${
                  pendingCount === 1
                    ? "mensalidade pendente"
                    : "mensalidades pendentes"
                }`
              : "Todas as mensalidades pagas"}
          </p>
        </button>

        {/* 2. Pipeline em Aberto */}
        <button
          type="button"
          onClick={() => onSelectTab("pipeline")}
          className="text-left px-4 py-3.5 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Pipeline em Aberto
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {negotiatingLeads.length}{" "}
              {negotiatingLeads.length === 1 ? "lead" : "leads"}
            </span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {formatCurrency(pipelineTotal)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)] truncate">
            Setup {formatCurrencyCompact(pipelineSetup)} · Mensal{" "}
            {formatCurrencyCompact(pipelineMonthly)}
          </p>
        </button>

        {/* 3. Entregas Ativas & Próximo Prazo */}
        <button
          type="button"
          onClick={() => onSelectTab("projects")}
          className="text-left px-4 py-3.5 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer sm:border-t xl:border-t-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Entregas Ativas
            </span>
            {nearestProject && nearestDays !== null && (
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                style={deadlineStatusStyle}
              >
                {nearestDays < 0
                  ? `${Math.abs(nearestDays)}d atraso`
                  : nearestDays === 0
                  ? "HOJE"
                  : `${nearestDays}d (${formatDateShortBR(
                      nearestProject.due_date
                    )})`}
              </span>
            )}
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {activeProjects.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)] truncate">
            {nearestProject
              ? `Próx.: ${nearestProject.client_name}`
              : "Nenhuma entrega em andamento"}
          </p>
        </button>

        {/* 4. Follow-ups Hoje / Atrasados */}
        <button
          type="button"
          onClick={() => onSelectTab("pipeline", { filterFollowups: true })}
          className="text-left px-4 py-3.5 hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer sm:border-t xl:border-t-0"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Follow-ups Hoje
            </span>
            {overdueFollowups.length > 0 ? (
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                style={{
                  color: "var(--status-danger-text)",
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                }}
              >
                {overdueFollowups.length}{" "}
                {overdueFollowups.length === 1 ? "atrasado" : "atrasados"}
              </span>
            ) : dueFollowups.length > 0 ? (
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                style={{
                  color: "var(--status-warn-text)",
                  backgroundColor: "var(--status-warn-bg)",
                  borderColor: "var(--status-warn-border)",
                }}
              >
                Para hoje
              </span>
            ) : (
              <span
                className="font-mono text-[11px]"
                style={{ color: "var(--status-ok-text)" }}
              >
                Em dia
              </span>
            )}
          </div>
          <p className="mt-1.5 font-mono text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {dueFollowups.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {dueFollowups.length === 0
              ? "Nenhum contato pendente hoje"
              : "Abrir fila filtrada no funil"}
          </p>
        </button>
      </div>
    </section>
  );
}
