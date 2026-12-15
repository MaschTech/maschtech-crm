"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  FileText,
  FolderKanban,
  LifeBuoy,
  MessageCircle,
  PhoneCall,
  Plus,
  Send,
  Wallet,
} from "lucide-react";
import {
  TASK_PRIORITIES,
  type AccountEntry,
  type Company,
  type Project,
  type Proposal,
  type RecurringClient,
  type SupportTicket,
  type Task,
} from "@/types/database";
import {
  buildCollectionWhatsAppUrl,
  buildWhatsAppUrl,
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateShortBR,
  formatRemainingSLA,
} from "@/lib/format";
import { Badge } from "./ui/Badge";
import { EmptyState } from "./ui/EmptyState";

interface OverviewSectionProps {
  companies: Company[];
  tasks: Task[];
  projects: Project[];
  clients: RecurringClient[];
  tickets: SupportTicket[];
  accounts: AccountEntry[];
  proposals: Proposal[];
  onNavigateHref: (href: string) => void;
  onLogContact: (company: Company) => void;
  onToggleTaskComplete: (task: Task) => Promise<void>;
  onOpenTask: (task: Task) => void;
  onNewTask: () => void;
  onTogglePayment: (client: RecurringClient) => Promise<void>;
  onToggleAccountPaid: (entry: AccountEntry) => Promise<void>;
  onResolveTicket: (ticket: SupportTicket) => Promise<void>;
}

interface UpcomingEvent {
  id: string;
  date: string;
  days: number;
  kind: "followup" | "entrega" | "conta" | "proposta";
  title: string;
  subtitle: string;
  href: string;
}

function priorityTone(priority: Task["priority"]): "danger" | "warning" | "neutral" {
  if (priority === "alta") return "danger";
  if (priority === "media") return "warning";
  return "neutral";
}

export function OverviewSection({
  companies,
  tasks,
  projects,
  clients,
  tickets,
  accounts,
  proposals,
  onNavigateHref,
  onLogContact,
  onToggleTaskComplete,
  onOpenTask,
  onNewTask,
  onTogglePayment,
  onToggleAccountPaid,
  onResolveTicket,
}: OverviewSectionProps) {
  const companyMap = new Map(companies.map((c) => [c.id, c]));
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  // 1. Chamar hoje (follow-ups vencidos ou de hoje)
  const dueFollowups = companies
    .filter((c) => {
      if (c.stage === "fechado" || c.stage === "perdido") return false;
      const d = diffDaysFromToday(c.next_followup_date);
      return d !== null && d <= 0;
    })
    .sort((a, b) =>
      (a.next_followup_date ?? "").localeCompare(b.next_followup_date ?? "")
    );

  // 2. Tarefas de hoje e atrasadas
  const dueTasks = tasks
    .filter((t) => {
      if (t.status === "concluida") return false;
      const d = diffDaysFromToday(t.due_date);
      return d !== null && d <= 0;
    })
    .sort((a, b) => {
      const dateCmp = (a.due_date ?? "").localeCompare(b.due_date ?? "");
      if (dateCmp !== 0) return dateCmp;
      const prioOrder = { alta: 0, media: 1, baixa: 2 };
      return prioOrder[a.priority] - prioOrder[b.priority];
    });

  // 3. Próximos 7 dias (follow-ups futuros, entregas, contas, propostas expirando)
  const upcomingEvents: UpcomingEvent[] = [];

  for (const c of companies) {
    if (c.stage === "fechado" || c.stage === "perdido") continue;
    const d = diffDaysFromToday(c.next_followup_date);
    if (d !== null && d >= 1 && d <= 7 && c.next_followup_date) {
      upcomingEvents.push({
        id: `fu-${c.id}`,
        date: c.next_followup_date,
        days: d,
        kind: "followup",
        title: c.name,
        subtitle: c.next_action?.trim() || `Follow-up com ${c.contact_name}`,
        href: `/clientes/${c.id}`,
      });
    }
  }

  for (const p of projects) {
    if (p.status === "concluido" || p.status === "entregue") continue;
    const d = diffDaysFromToday(p.due_date);
    if (d !== null && d >= 0 && d <= 7) {
      upcomingEvents.push({
        id: `proj-${p.id}`,
        date: p.due_date,
        days: d,
        kind: "entrega",
        title: p.client_name,
        subtitle: `Entrega de ${p.project_type}`,
        href: "/producao",
      });
    }
  }

  for (const acc of accounts) {
    if (acc.status === "pago") continue;
    const d = diffDaysFromToday(acc.due_date);
    if (d !== null && d >= 0 && d <= 7) {
      upcomingEvents.push({
        id: `acc-${acc.id}`,
        date: acc.due_date,
        days: d,
        kind: "conta",
        title: acc.description,
        subtitle: `${
          acc.type === "receber" ? "Receber" : "Pagar"
        } ${formatCurrencyCompact(Number(acc.amount || 0))}`,
        href: "/contas",
      });
    }
  }

  for (const prop of proposals) {
    if (prop.status !== "enviada" && prop.status !== "rascunho") continue;
    if (!prop.valid_until) continue;
    const d = diffDaysFromToday(prop.valid_until);
    if (d !== null && d >= 0 && d <= 7) {
      upcomingEvents.push({
        id: `prop-${prop.id}`,
        date: prop.valid_until,
        days: d,
        kind: "proposta",
        title: `Proposta ${prop.client_name}`,
        subtitle: d === 0 ? "Expira hoje" : `Expira em ${d}d`,
        href: `/propostas/${prop.id}`,
      });
    }
  }

  upcomingEvents.sort((a, b) => a.date.localeCompare(b.date));

  // 4. Pagamentos pendentes / atrasados (accounts a receber pendentes OU recorrentes pendentes)
  const todayDay = new Date().getDate();
  const pendingReceivableAccounts = accounts
    .filter((a) => a.type === "receber" && a.status !== "pago")
    .sort((a, b) => a.due_date.localeCompare(b.due_date));

  const pendingClients = clients
    .filter(
      (c) =>
        c.active &&
        c.plan_status !== "cancelado" &&
        c.plan_status !== "pausado" &&
        c.payment_status === "pendente"
    )
    .sort((a, b) => a.billing_day - b.billing_day);

  const useAccountsForPayments = pendingReceivableAccounts.length > 0;

  // 5. Chamados abertos
  const openTickets = tickets
    .filter((t) => t.status === "aberto")
    .sort((a, b) => a.opened_at.localeCompare(b.opened_at));

  return (
    <div className="space-y-5">
      {/* Linha superior: Chamar hoje + Tarefas de hoje e atrasadas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* 1. Chamar hoje */}
        <section className="crm-surface rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="type-card-title text-[var(--text)] truncate">
                Chamar hoje
              </h2>
              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                {dueFollowups.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateHref("/prospeccao?followups=1")}
              className="inline-flex items-center gap-1 type-label text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer shrink-0"
            >
              Funil <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border)] flex-1">
            {dueFollowups.length === 0 ? (
              <EmptyState
                compact
                icon={PhoneCall}
                title="Agenda de contatos livre"
                description="Nenhum follow-up vencido ou agendado para hoje."
              />
            ) : (
              dueFollowups.slice(0, 7).map((company) => {
                const days = diffDaysFromToday(company.next_followup_date);
                const isOverdue = days !== null && days < 0;
                const waUrl = buildWhatsAppUrl({
                  phone: company.whatsapp,
                  decision_maker: company.contact_name,
                  company_name: company.name,
                  stage: company.stage,
                  pain_points: company.pain_points,
                });

                return (
                  <div
                    key={company.id}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <Link
                      href={`/clientes/${company.id}`}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="type-body font-medium text-[var(--text)] truncate">
                        {company.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 type-label text-[var(--text-muted)]">
                        <span className="truncate">{company.contact_name}</span>
                        <span>·</span>
                        <span
                          className="tabular-nums font-semibold shrink-0"
                          style={{
                            color: isOverdue
                              ? "var(--danger-soft-text)"
                              : "var(--warning-soft-text)",
                          }}
                        >
                          {isOverdue ? `${Math.abs(days!)}d atraso` : "Hoje"}
                        </span>
                        {company.next_action && (
                          <>
                            <span>·</span>
                            <span className="truncate">{company.next_action}</span>
                          </>
                        )}
                      </div>
                    </Link>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onLogContact(company)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] transition-colors cursor-pointer"
                        title="Registrar contato e atualizar follow-up"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Contato</span>
                      </button>

                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Abrir WhatsApp de ${company.contact_name}`}
                          title={`WhatsApp: ${company.contact_name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--success-soft-text)] hover:bg-[var(--success-soft)] transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 2. Tarefas de hoje e atrasadas */}
        <section className="crm-surface rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="type-card-title text-[var(--text)] truncate">
                Tarefas de hoje e atrasadas
              </h2>
              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                {dueTasks.length}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onNewTask}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2 py-1 type-label text-[var(--primary)] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Nova</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateHref("/tarefas")}
                className="inline-flex items-center gap-1 type-label text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
              >
                Ver todas <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[var(--border)] flex-1">
            {dueTasks.length === 0 ? (
              <EmptyState
                compact
                icon={CheckCircle2}
                title="Sem tarefas pendentes hoje"
                description="Crie uma tarefa rápida ou revise o planejamento semanal."
                action={
                  <button
                    type="button"
                    onClick={onNewTask}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-3 type-label text-[var(--text)] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Nova tarefa
                  </button>
                }
              />
            ) : (
              dueTasks.slice(0, 7).map((task) => {
                const days = diffDaysFromToday(task.due_date);
                const isOverdue = days !== null && days < 0;
                const linkedCompany = task.company_id
                  ? companyMap.get(task.company_id)
                  : null;
                const prioLabel =
                  TASK_PRIORITIES.find((p) => p.id === task.priority)?.label ??
                  task.priority;

                return (
                  <div
                    key={task.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleTaskComplete(task)}
                        aria-label={`Concluir tarefa ${task.title}`}
                        className="mt-0.5 text-[var(--text-muted)] hover:text-[var(--success)] transition-colors cursor-pointer shrink-0"
                      >
                        <Circle className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenTask(task)}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="type-body font-medium text-[var(--text)] truncate">
                          {task.title}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 type-label text-[var(--text-muted)]">
                          <span
                            className="tabular-nums font-semibold"
                            style={{
                              color: isOverdue
                                ? "var(--danger-soft-text)"
                                : "var(--warning-soft-text)",
                            }}
                          >
                            {isOverdue ? `${Math.abs(days!)}d atraso` : "Hoje"}
                          </span>
                          {linkedCompany && (
                            <>
                              <span>·</span>
                              <span className="truncate">
                                {linkedCompany.name}
                              </span>
                            </>
                          )}
                          {task.checklist.length > 0 && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">
                                {task.checklist.filter((c) => c.done).length}/
                                {task.checklist.length} itens
                              </span>
                            </>
                          )}
                        </div>
                      </button>
                    </div>

                    <Badge tone={priorityTone(task.priority)}>
                      {prioLabel}
                    </Badge>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Linha inferior: Próximos 7 dias + Pagamentos + Chamados */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* 3. Próximos 7 dias */}
        <section className="crm-surface rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="type-card-title text-[var(--text)] truncate">
                Próximos 7 dias
              </h2>
              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                {upcomingEvents.length}
              </span>
            </div>
            <Calendar className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          </div>

          <div className="divide-y divide-[var(--border)] flex-1">
            {upcomingEvents.length === 0 ? (
              <EmptyState
                compact
                icon={Calendar}
                title="Semana tranquila"
                description="Nenhum vencimento, entrega, follow-up ou proposta expirando nos próximos 7 dias."
              />
            ) : (
              upcomingEvents.slice(0, 8).map((ev) => {
                const Icon =
                  ev.kind === "entrega"
                    ? FolderKanban
                    : ev.kind === "conta"
                    ? Wallet
                    : ev.kind === "proposta"
                    ? FileText
                    : PhoneCall;
                const kindLabel =
                  ev.kind === "entrega"
                    ? "Entrega"
                    : ev.kind === "conta"
                    ? "Conta"
                    : ev.kind === "proposta"
                    ? "Proposta"
                    : "Follow-up";

                return (
                  <Link
                    key={ev.id}
                    href={ev.href}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Icon className="h-4 w-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="type-secondary font-medium text-[var(--text)] truncate">
                          {ev.title}
                        </p>
                        <p className="type-label text-[var(--text-muted)] truncate">
                          {kindLabel} · {ev.subtitle}
                        </p>
                      </div>
                    </div>
                    <span
                      className="tabular-nums type-label shrink-0"
                      style={{
                        color:
                          ev.days <= 2
                            ? "var(--warning-soft-text)"
                            : "var(--text-muted)",
                      }}
                    >
                      {ev.days === 0
                        ? "Hoje"
                        : ev.days === 1
                        ? "Amanhã"
                        : formatDateShortBR(ev.date)}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </section>

        {/* 4. Pagamentos pendentes / atrasados */}
        <section className="crm-surface rounded-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="type-card-title text-[var(--text)] truncate">
                Pagamentos pendentes
              </h2>
              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                {useAccountsForPayments
                  ? pendingReceivableAccounts.length
                  : pendingClients.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateHref("/contas")}
              className="inline-flex items-center gap-1 type-label text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer shrink-0"
            >
              Contas <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border)] flex-1">
            {useAccountsForPayments ? (
              pendingReceivableAccounts.slice(0, 6).map((acc) => {
                const days = diffDaysFromToday(acc.due_date) ?? 0;
                const isLate = days < 0;
                const linkedCompany = acc.company_id
                  ? companyMap.get(acc.company_id)
                  : null;
                const linkedClient = acc.recurring_id
                  ? clientMap.get(acc.recurring_id)
                  : null;
                const waUrl = buildCollectionWhatsAppUrl(
                  linkedCompany?.whatsapp ?? linkedClient?.phone,
                  linkedCompany?.name ?? linkedClient?.client_name ?? acc.description,
                  linkedCompany?.contact_name ?? null,
                  Number(acc.amount || 0),
                  formatDateShortBR(acc.due_date)
                );

                return (
                  <div
                    key={acc.id}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="type-secondary font-medium text-[var(--text)] truncate">
                        {acc.description}
                      </p>
                      <p className="mt-0.5 tabular-nums type-label text-[var(--text-muted)]">
                        {formatCurrencyCompact(Number(acc.amount || 0))} ·{" "}
                        <span
                          style={
                            isLate
                              ? { color: "var(--danger-soft-text)" }
                              : undefined
                          }
                        >
                          {isLate
                            ? `${Math.abs(days)}d atraso`
                            : `Vence ${formatDateShortBR(acc.due_date)}`}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Cobrar ${acc.description} no WhatsApp`}
                          title="Enviar cobrança no WhatsApp"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--success-soft-text)] hover:bg-[var(--success-soft)] transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onToggleAccountPaid(acc)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] transition-colors cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Recebido
                      </motion.button>
                    </div>
                  </div>
                );
              })
            ) : pendingClients.length === 0 ? (
              <EmptyState
                compact
                icon={CheckCircle2}
                title="Carteira em dia"
                description="Nenhuma mensalidade pendente neste mês."
              />
            ) : (
              pendingClients.slice(0, 6).map((client) => {
                const daysLate = todayDay - client.billing_day;
                const isLate = daysLate > 0;
                const linkedCompany = client.company_id
                  ? companyMap.get(client.company_id)
                  : null;
                const waUrl = buildCollectionWhatsAppUrl(
                  client.phone ?? linkedCompany?.whatsapp,
                  client.client_name,
                  linkedCompany?.contact_name ?? null,
                  Number(client.monthly_value || 0),
                  `dia ${String(client.billing_day).padStart(2, "0")}`
                );

                return (
                  <div
                    key={client.id}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="type-secondary font-medium text-[var(--text)] truncate">
                        {client.client_name}
                      </p>
                      <p className="mt-0.5 tabular-nums type-label text-[var(--text-muted)]">
                        {formatCurrencyCompact(Number(client.monthly_value || 0))}{" "}
                        ·{" "}
                        <span
                          style={
                            isLate
                              ? { color: "var(--danger-soft-text)" }
                              : undefined
                          }
                        >
                          {isLate
                            ? `${daysLate}d atraso`
                            : `Dia ${String(client.billing_day).padStart(2, "0")}`}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Cobrar ${client.client_name} no WhatsApp`}
                          title="Enviar cobrança no WhatsApp"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--success-soft-text)] hover:bg-[var(--success-soft)] transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onTogglePayment(client)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] transition-colors cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Recebido
                      </motion.button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* 5. Chamados abertos (com tempo restante de SLA) */}
        <section className="crm-surface rounded-xl flex flex-col overflow-hidden md:col-span-2 lg:col-span-1">
          <div className="px-4 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="type-card-title text-[var(--text)] truncate">
                Chamados abertos
              </h2>
              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                {openTickets.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateHref("/clientes?filtro=chamados")}
              className="inline-flex items-center gap-1 type-label text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer shrink-0"
            >
              SLA <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[var(--border)] flex-1">
            {openTickets.length === 0 ? (
              <EmptyState
                compact
                icon={LifeBuoy}
                title="Sem chamados abertos"
                description="Todos os clientes recorrentes estão atendidos dentro do SLA."
              />
            ) : (
              openTickets.slice(0, 6).map((ticket) => {
                const client = clientMap.get(ticket.client_id);
                const sla = formatRemainingSLA(
                  ticket.opened_at,
                  client?.sla_hours ?? 24
                );

                return (
                  <div
                    key={ticket.id}
                    className="px-4 py-3 flex items-center justify-between gap-2.5 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="type-secondary font-medium text-[var(--text)] truncate">
                        {ticket.title}
                      </p>
                      <p className="mt-0.5 type-label text-[var(--text-muted)] truncate">
                        {client?.client_name ?? "Cliente"} ·{" "}
                        <span
                          className="tabular-nums font-semibold"
                          style={{
                            color: sla.breached
                              ? "var(--danger-soft-text)"
                              : "var(--info-soft-text)",
                          }}
                        >
                          {sla.label}
                        </span>
                      </p>
                    </div>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => onResolveTicket(ticket)}
                      className="inline-flex h-8 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] transition-colors cursor-pointer shrink-0"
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
