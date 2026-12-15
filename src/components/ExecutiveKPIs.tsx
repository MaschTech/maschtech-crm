"use client";

import { motion } from "framer-motion";
import type {
  AccountEntry,
  Company,
  Project,
  RecurringClient,
  Task,
} from "@/types/database";
import {
  diffDaysFromToday,
  formatCurrency,
  formatCurrencyCompact,
  formatDateShortBR,
  getCurrentYearMonth,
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
  companies: Company[];
  projects: Project[];
  clients: RecurringClient[];
  tasks: Task[];
  accounts: AccountEntry[];
  onNavigateHref: (href: string) => void;
}

export function ExecutiveKPIs({
  companies,
  projects,
  clients,
  tasks,
  accounts,
  onNavigateHref,
}: ExecutiveKPIsProps) {
  const currentYm = getCurrentYearMonth();

  // 1. MRR Ativo
  const activeClients = clients.filter(
    (c) => c.active && c.plan_status !== "cancelado" && c.plan_status !== "pausado"
  );
  const mrr = activeClients.reduce(
    (acc, c) => acc + Number(c.monthly_value || 0),
    0
  );
  const paidCount = activeClients.filter(
    (c) => c.payment_status === "pago"
  ).length;
  const pendingCount = activeClients.length - paidCount;

  // 2. Pipeline em Aberto
  const negotiating = companies.filter(
    (c) => c.stage !== "fechado" && c.stage !== "perdido"
  );
  const pipelineSetup = negotiating.reduce(
    (acc, c) => acc + Number(c.setup_value || 0),
    0
  );
  const pipelineMonthly = negotiating.reduce(
    (acc, c) => acc + Number(c.monthly_value || 0),
    0
  );
  const pipelineTotal = pipelineSetup + pipelineMonthly;

  // 3. Entregas Ativas & Próximo Prazo
  const activeProjects = projects.filter(
    (p) => p.status !== "concluido" && p.status !== "entregue"
  );
  const nearestProject =
    [...activeProjects].sort((a, b) => a.due_date.localeCompare(b.due_date))[0] ??
    null;
  const nearestDays = nearestProject
    ? diffDaysFromToday(nearestProject.due_date)
    : null;

  // 4. Follow-ups de Hoje / Atrasados
  const dueFollowups = negotiating.filter((c) => {
    const d = diffDaysFromToday(c.next_followup_date);
    return d !== null && d <= 0;
  });
  const overdueFollowups = dueFollowups.filter((c) => {
    const d = diffDaysFromToday(c.next_followup_date);
    return d !== null && d < 0;
  });

  // 5. Tarefas de Hoje e Atrasadas
  const openTasks = tasks.filter((t) => t.status !== "concluida");
  const dueTasks = openTasks.filter((t) => {
    const d = diffDaysFromToday(t.due_date);
    return d !== null && d <= 0;
  });
  const overdueTasks = dueTasks.filter((t) => {
    const d = diffDaysFromToday(t.due_date);
    return d !== null && d < 0;
  });

  // 6. A receber no mês (usa accounts se existentes; senão recorrentes ativos)
  const monthReceivables = accounts.filter(
    (a) =>
      a.type === "receber" &&
      (a.reference_month === currentYm || a.due_date.startsWith(currentYm))
  );
  const receivableTotal =
    monthReceivables.length > 0
      ? monthReceivables
          .filter((a) => a.status !== "pago")
          .reduce((acc, a) => acc + Number(a.amount || 0), 0)
      : activeClients
          .filter((c) => c.payment_status === "pendente")
          .reduce((acc, c) => acc + Number(c.monthly_value || 0), 0);
  const receivableReceived =
    monthReceivables.length > 0
      ? monthReceivables
          .filter((a) => a.status === "pago")
          .reduce((acc, a) => acc + Number(a.amount || 0), 0)
      : activeClients
          .filter((c) => c.payment_status === "pago")
          .reduce((acc, c) => acc + Number(c.monthly_value || 0), 0);

  // 7. Contas vencendo na semana (0..7 dias ou atrasadas, pendentes)
  const dueSoonAccounts = accounts.filter((a) => {
    if (a.status === "pago") return false;
    const d = diffDaysFromToday(a.due_date);
    return d !== null && d <= 7;
  });
  const overdueAccountsCount = dueSoonAccounts.filter((a) => {
    const d = diffDaysFromToday(a.due_date);
    return d !== null && d < 0;
  }).length;
  const dueSoonPayable = dueSoonAccounts
    .filter((a) => a.type === "pagar")
    .reduce((acc, a) => acc + Number(a.amount || 0), 0);

  return (
    <section
      aria-label="Indicadores do dia"
      className="space-y-3"
    >
      {/* Linha 1: Operação Comercial e Entregas */}
      <div className="crm-surface rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-px bg-[var(--border)]">
          {/* 1. MRR Ativo */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/clientes?filtro=recorrentes")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                MRR ativo
              </span>
              {activeClients.length > 0 && (
                <span
                  className="tabular-nums type-label shrink-0"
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
            <p className="mt-2 font-display tabular-nums text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {formatCurrency(mrr)}
            </p>
            <p className="mt-1 type-label text-[var(--text-muted)] truncate">
              {activeClients.length === 0
                ? "Sem clientes recorrentes"
                : pendingCount > 0
                ? `${pendingCount} ${
                    pendingCount === 1
                      ? "mensalidade pendente"
                      : "mensalidades pendentes"
                  }`
                : "Todas as mensalidades recebidas"}
            </p>
          </motion.button>

          {/* 2. Pipeline em Aberto */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/prospeccao")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                Pipeline em aberto
              </span>
              <span className="tabular-nums type-label text-[var(--text-muted)] shrink-0">
                {negotiating.length}{" "}
                {negotiating.length === 1 ? "lead" : "leads"}
              </span>
            </div>
            <p className="mt-2 font-display tabular-nums text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {formatCurrency(pipelineTotal)}
            </p>
            <p className="mt-1 tabular-nums type-label text-[var(--text-muted)] truncate">
              Setup {formatCurrencyCompact(pipelineSetup)} · Mensal{" "}
              {formatCurrencyCompact(pipelineMonthly)}
            </p>
          </motion.button>

          {/* 3. Entregas Ativas */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/producao")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                Entregas ativas
              </span>
              {nearestProject && nearestDays !== null && (
                <span
                  className="rounded-full px-2 py-0.5 tabular-nums type-label shrink-0"
                  style={
                    nearestDays < 0
                      ? {
                          color: "var(--danger-soft-text)",
                          backgroundColor: "var(--danger-soft)",
                        }
                      : nearestDays <= 5
                      ? {
                          color: "var(--warning-soft-text)",
                          backgroundColor: "var(--warning-soft)",
                        }
                      : {
                          color: "var(--success-soft-text)",
                          backgroundColor: "var(--success-soft)",
                        }
                  }
                >
                  {nearestDays < 0
                    ? `${Math.abs(nearestDays)}d atraso`
                    : nearestDays === 0
                    ? "Hoje"
                    : `${nearestDays}d (${formatDateShortBR(
                        nearestProject.due_date
                      )})`}
                </span>
              )}
            </div>
            <p className="mt-2 font-display tabular-nums text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {activeProjects.length}
            </p>
            <p className="mt-1 type-label text-[var(--text-muted)] truncate">
              {nearestProject
                ? `Próx.: ${nearestProject.client_name}`
                : "Nenhuma entrega em andamento"}
            </p>
          </motion.button>

          {/* 4. Follow-ups de Hoje */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/prospeccao?followups=1")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-4 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                Follow-ups de hoje
              </span>
              {overdueFollowups.length > 0 ? (
                <span
                  className="rounded-full px-2 py-0.5 tabular-nums type-label shrink-0"
                  style={{
                    color: "var(--danger-soft-text)",
                    backgroundColor: "var(--danger-soft)",
                  }}
                >
                  {overdueFollowups.length}{" "}
                  {overdueFollowups.length === 1 ? "atrasado" : "atrasados"}
                </span>
              ) : dueFollowups.length > 0 ? (
                <span
                  className="rounded-full px-2 py-0.5 type-label shrink-0"
                  style={{
                    color: "var(--warning-soft-text)",
                    backgroundColor: "var(--warning-soft)",
                  }}
                >
                  Para hoje
                </span>
              ) : (
                <span
                  className="type-label shrink-0"
                  style={{ color: "var(--success-soft-text)" }}
                >
                  Em dia
                </span>
              )}
            </div>
            <p className="mt-2 font-display tabular-nums text-[22px] leading-[28px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {dueFollowups.length}
            </p>
            <p className="mt-1 type-label text-[var(--text-muted)] truncate">
              {dueFollowups.length === 0
                ? "Nenhum contato pendente hoje"
                : "Abrir fila filtrada no funil"}
            </p>
          </motion.button>
        </div>
      </div>

      {/* Linha 2: Tarefas e Caixa do Mês */}
      <div className="crm-surface rounded-xl overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-[var(--border)]">
          {/* 5. Tarefas de Hoje / Atrasadas */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/tarefas")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-3.5 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                Tarefas hoje / atrasadas
              </span>
              {overdueTasks.length > 0 ? (
                <span
                  className="rounded-full px-2 py-0.5 tabular-nums type-label shrink-0"
                  style={{
                    color: "var(--danger-soft-text)",
                    backgroundColor: "var(--danger-soft)",
                  }}
                >
                  {overdueTasks.length}{" "}
                  {overdueTasks.length === 1 ? "atrasada" : "atrasadas"}
                </span>
              ) : (
                <span className="tabular-nums type-label text-[var(--text-muted)] shrink-0">
                  {openTasks.length} abertas
                </span>
              )}
            </div>
            <p className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {dueTasks.length}
            </p>
            <p className="mt-0.5 type-label text-[var(--text-muted)] truncate">
              {dueTasks.length === 0
                ? "Sem tarefas vencendo hoje"
                : "Abrir lista de tarefas"}
            </p>
          </motion.button>

          {/* 6. A Receber no Mês */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/contas")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-3.5 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                A receber no mês
              </span>
              <span
                className="tabular-nums type-label shrink-0"
                style={{ color: "var(--success-soft-text)" }}
              >
                Recebido {formatCurrencyCompact(receivableReceived)}
              </span>
            </div>
            <p className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {formatCurrency(receivableTotal)}
            </p>
            <p className="mt-0.5 type-label text-[var(--text-muted)] truncate">
              {receivableTotal === 0
                ? "Tudo recebido no mês atual"
                : "Abrir contas do mês"}
            </p>
          </motion.button>

          {/* 7. Contas Vencendo na Semana */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.995 }}
            onClick={() => onNavigateHref("/contas")}
            className="text-left bg-[var(--surface)] px-4 sm:px-5 py-3.5 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="type-label text-[var(--text-muted)]">
                Contas vencendo em 7 dias
              </span>
              {overdueAccountsCount > 0 ? (
                <span
                  className="rounded-full px-2 py-0.5 tabular-nums type-label shrink-0"
                  style={{
                    color: "var(--danger-soft-text)",
                    backgroundColor: "var(--danger-soft)",
                  }}
                >
                  {overdueAccountsCount}{" "}
                  {overdueAccountsCount === 1 ? "atrasada" : "atrasadas"}
                </span>
              ) : (
                <span className="tabular-nums type-label text-[var(--text-muted)] shrink-0">
                  {dueSoonAccounts.length}{" "}
                  {dueSoonAccounts.length === 1 ? "lançamento" : "lançamentos"}
                </span>
              )}
            </div>
            <p className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold tracking-[-0.02em] text-[var(--text)]">
              {dueSoonAccounts.length}
            </p>
            <p className="mt-0.5 tabular-nums type-label text-[var(--text-muted)] truncate">
              {dueSoonPayable > 0
                ? `A pagar na semana: ${formatCurrencyCompact(dueSoonPayable)}`
                : dueSoonAccounts.length > 0
                ? "Ver vencimentos da semana"
                : "Nenhuma conta vencendo nos próximos 7 dias"}
            </p>
          </motion.button>
        </div>
      </div>
    </section>
  );
}
