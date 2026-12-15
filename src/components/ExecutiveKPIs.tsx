"use client";

import { motion } from "framer-motion";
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
          color: "var(--danger-soft-text)",
          backgroundColor: "var(--danger-soft)",
          borderColor: "var(--status-danger-border)",
        }
      : nearestDays !== null && nearestDays <= 5
      ? {
          color: "var(--warning-soft-text)",
          backgroundColor: "var(--warning-soft)",
          borderColor: "var(--status-warn-border)",
        }
      : {
          color: "var(--success-soft-text)",
          backgroundColor: "var(--success-soft)",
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
      className="crm-surface rounded-xl overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[var(--border)]">
        {/* 1. MRR Ativo */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.995 }}
          onClick={() => onSelectTab("recurring")}
          className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              MRR Ativo
            </span>
            {activeClients.length > 0 && (
              <span
                className="tabular-nums text-[12px] leading-[16px] font-medium shrink-0"
                style={{
                  color:
                    pendingCount > 0
                      ? "var(--warning-soft-text)"
                      : "var(--success-soft-text)",
                }}
              >
                {paidCount}/{activeClients.length} em dia
              </span>
            )}
          </div>
          <p className="mt-2 tabular-nums text-xl sm:text-[22px] font-semibold tracking-tight text-[var(--text)]">
            {formatCurrency(mrr)}
          </p>
          <p className="mt-1 text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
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
        </motion.button>

        {/* 2. Pipeline em Aberto */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.995 }}
          onClick={() => onSelectTab("pipeline")}
          className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              Pipeline em Aberto
            </span>
            <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] shrink-0">
              {negotiatingLeads.length}{" "}
              {negotiatingLeads.length === 1 ? "lead" : "leads"}
            </span>
          </div>
          <p className="mt-2 tabular-nums text-xl sm:text-[22px] font-semibold tracking-tight text-[var(--text)]">
            {formatCurrency(pipelineTotal)}
          </p>
          <p className="mt-1 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
            Setup {formatCurrencyCompact(pipelineSetup)} · Mensal{" "}
            {formatCurrencyCompact(pipelineMonthly)}
          </p>
        </motion.button>

        {/* 3. Entregas Ativas & Próximo Prazo */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.995 }}
          onClick={() => onSelectTab("projects")}
          className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              Entregas Ativas
            </span>
            {nearestProject && nearestDays !== null && (
              <span
                className="rounded-md border px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] font-medium shrink-0"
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
          <p className="mt-2 tabular-nums text-xl sm:text-[22px] font-semibold tracking-tight text-[var(--text)]">
            {activeProjects.length}
          </p>
          <p className="mt-1 text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
            {nearestProject
              ? `Próx.: ${nearestProject.client_name}`
              : "Nenhuma entrega em andamento"}
          </p>
        </motion.button>

        {/* 4. Follow-ups Hoje / Atrasados */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.995 }}
          onClick={() => onSelectTab("pipeline", { filterFollowups: true })}
          className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              Follow-ups Hoje
            </span>
            {overdueFollowups.length > 0 ? (
              <span
                className="rounded-md border px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] font-medium shrink-0"
                style={{
                  color: "var(--danger-soft-text)",
                  backgroundColor: "var(--danger-soft)",
                  borderColor: "var(--status-danger-border)",
                }}
              >
                {overdueFollowups.length}{" "}
                {overdueFollowups.length === 1 ? "atrasado" : "atrasados"}
              </span>
            ) : dueFollowups.length > 0 ? (
              <span
                className="rounded-md border px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] font-medium shrink-0"
                style={{
                  color: "var(--warning-soft-text)",
                  backgroundColor: "var(--warning-soft)",
                  borderColor: "var(--status-warn-border)",
                }}
              >
                Para hoje
              </span>
            ) : (
              <span
                className="tabular-nums text-[12px] leading-[16px] font-medium shrink-0"
                style={{ color: "var(--success-soft-text)" }}
              >
                Em dia
              </span>
            )}
          </div>
          <p className="mt-2 tabular-nums text-xl sm:text-[22px] font-semibold tracking-tight text-[var(--text)]">
            {dueFollowups.length}
          </p>
          <p className="mt-1 text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
            {dueFollowups.length === 0
              ? "Nenhum contato pendente hoje"
              : "Abrir fila filtrada no funil"}
          </p>
        </motion.button>
      </div>
    </section>
  );
}
