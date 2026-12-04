"use client";

import { motion } from "framer-motion";
import {
  TrendingUp,
  Briefcase,
  Clock,
  BellRing,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import type { Lead, Project, RecurringClient } from "@/types/database";
import {
  diffDaysFromToday,
  formatCurrency,
  formatDateShortBR,
} from "@/lib/format";

export type ActiveTab = "overview" | "pipeline" | "projects" | "recurring";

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
  // 1. MRR: soma de todas as mensalidades ativas
  const activeClients = clients.filter((c) => c.active);
  const mrr = activeClients.reduce((acc, c) => acc + Number(c.monthly_value || 0), 0);
  const paidCount = activeClients.filter((c) => c.payment_status === "pago").length;
  const pendingCount = activeClients.length - paidCount;

  // 2. Pipeline de Vendas: valor total em negociação (Setup + Mensal)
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

  // 3. Projetos em Produção + próximo prazo mais próximo
  const activeProjects = projects.filter((p) => p.status === "em_producao");
  const sortedByDue = [...activeProjects].sort((a, b) =>
    a.due_date.localeCompare(b.due_date)
  );
  const nearestProject = sortedByDue[0] ?? null;
  const nearestDays = nearestProject
    ? diffDaysFromToday(nearestProject.due_date)
    : null;

  let deadlineTone: "emerald" | "amber" | "red" = "emerald";
  if (nearestDays !== null) {
    if (nearestDays < 0) deadlineTone = "red";
    else if (nearestDays <= 5) deadlineTone = "amber";
  }

  // 4. Follow-ups de Hoje (e vencidos pendentes de contato)
  const dueFollowups = negotiatingLeads.filter((l) => {
    const d = diffDaysFromToday(l.next_followup_date);
    return d !== null && d <= 0;
  });
  const overdueFollowups = dueFollowups.filter((l) => {
    const d = diffDaysFromToday(l.next_followup_date);
    return d !== null && d < 0;
  });

  const kpiCards = [
    {
      id: "mrr",
      label: "MRR • Receita Recorrente",
      value: formatCurrency(mrr),
      isMono: true,
      icon: TrendingUp,
      accent: "text-emerald-500",
      iconBg: "bg-emerald-500/10 border-emerald-500/20",
      onClick: () => onSelectTab("recurring"),
      footer: (
        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>
            <strong className="font-mono text-[var(--text-secondary)]">
              {activeClients.length}
            </strong>{" "}
            {activeClients.length === 1 ? "cliente ativo" : "clientes ativos"}
          </span>
          {activeClients.length > 0 && (
            <span
              className={`font-mono ${
                pendingCount > 0 ? "text-amber-500" : "text-emerald-500"
              }`}
            >
              {paidCount}/{activeClients.length} pagos
            </span>
          )}
        </div>
      ),
    },
    {
      id: "pipeline",
      label: "Pipeline de Vendas",
      value: formatCurrency(pipelineTotal),
      isMono: true,
      icon: Briefcase,
      accent: "text-sky-400",
      iconBg: "bg-sky-500/10 border-sky-500/20",
      onClick: () => onSelectTab("pipeline"),
      footer: (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <span className="truncate">
            Setup{" "}
            <span className="font-mono text-[var(--text-secondary)]">
              {formatCurrency(pipelineSetup)}
            </span>
          </span>
          <span className="shrink-0">
            + Mensal{" "}
            <span className="font-mono text-[var(--text-secondary)]">
              {formatCurrency(pipelineMonthly)}
            </span>
          </span>
        </div>
      ),
    },
    {
      id: "projects",
      label: "Projetos em Produção",
      value: String(activeProjects.length),
      isMono: true,
      icon: Clock,
      accent:
        deadlineTone === "red"
          ? "text-red-500"
          : deadlineTone === "amber"
          ? "text-amber-500"
          : "text-emerald-500",
      iconBg:
        deadlineTone === "red"
          ? "bg-red-500/10 border-red-500/25"
          : deadlineTone === "amber"
          ? "bg-amber-500/10 border-amber-500/25"
          : "bg-emerald-500/10 border-emerald-500/20",
      onClick: () => onSelectTab("projects"),
      footer: nearestProject ? (
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="truncate text-[var(--text-secondary)]">
            Próx.: {nearestProject.client_name}
          </span>
          <span
            className={`shrink-0 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium ${
              deadlineTone === "red"
                ? "bg-red-500/15 text-red-400 border border-red-500/25"
                : deadlineTone === "amber"
                ? "bg-amber-500/15 text-amber-400 border border-amber-500/25"
                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25"
            }`}
          >
            {deadlineTone === "red" && (
              <AlertTriangle className="h-2.5 w-2.5" />
            )}
            {nearestDays !== null && nearestDays < 0
              ? `${Math.abs(nearestDays)}d atraso`
              : nearestDays === 0
              ? "Entrega HOJE"
              : `${nearestDays}d (${formatDateShortBR(nearestProject.due_date)})`}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
          <span>Sem entregas pendentes</span>
        </div>
      ),
    },
    {
      id: "followups",
      label: "Follow-ups de Hoje",
      value: String(dueFollowups.length),
      isMono: true,
      icon: BellRing,
      accent:
        overdueFollowups.length > 0
          ? "text-red-500"
          : dueFollowups.length > 0
          ? "text-amber-500"
          : "text-emerald-500",
      iconBg:
        overdueFollowups.length > 0
          ? "bg-red-500/10 border-red-500/25"
          : dueFollowups.length > 0
          ? "bg-amber-500/10 border-amber-500/25"
          : "bg-emerald-500/10 border-emerald-500/20",
      onClick: () => onSelectTab("pipeline", { filterFollowups: true }),
      footer: (
        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          {dueFollowups.length === 0 ? (
            <span className="text-emerald-500">Tudo em dia hoje</span>
          ) : (
            <>
              <span>
                {overdueFollowups.length > 0 ? (
                  <span className="text-red-400 font-medium">
                    <span className="font-mono">{overdueFollowups.length}</span>{" "}
                    {overdueFollowups.length === 1 ? "vencido" : "vencidos"}
                  </span>
                ) : (
                  <span className="text-amber-400 font-medium">
                    Ação necessária hoje
                  </span>
                )}
              </span>
              <span className="text-[var(--text-secondary)]">Ver funil →</span>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <section
      aria-label="Indicadores Executivos"
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3"
    >
      {kpiCards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <motion.button
            key={card.id}
            type="button"
            onClick={card.onClick}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.04 }}
            className="group text-left rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] p-4 transition-all duration-150 hover:bg-[var(--bg-surface-elevated)] cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                {card.label}
              </span>
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg border ${card.iconBg}`}
              >
                <Icon className={`h-3.5 w-3.5 ${card.accent}`} />
              </span>
            </div>
            <div
              className={`mt-2.5 text-2xl font-semibold tracking-tight text-[var(--text-primary)] ${
                card.isMono ? "font-mono" : ""
              }`}
            >
              {card.value}
            </div>
            <div className="mt-3 pt-2.5 border-t border-[var(--border-hairline)]">
              {card.footer}
            </div>
          </motion.button>
        );
      })}
    </section>
  );
}
