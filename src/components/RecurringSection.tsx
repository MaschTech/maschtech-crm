"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  Clock,
  ExternalLink,
  LifeBuoy,
  MessageCircle,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type {
  RecurringClient,
  SupportTicket,
  SystemStatus,
} from "@/types/database";
import {
  buildClientWhatsAppUrl,
  formatCurrency,
  formatDateTimeBR,
  formatElapsedSLA,
  normalizeUrl,
} from "@/lib/format";
import { APPLE_FAST, APPLE_SPRING } from "@/lib/motion";
import { EmptyState } from "./ui/EmptyState";

interface RecurringSectionProps {
  clients: RecurringClient[];
  tickets: SupportTicket[];
  onOpenNewClient: () => void;
  onEditClient: (client: RecurringClient) => void;
  onTogglePayment: (client: RecurringClient) => Promise<void>;
  onCycleSystemStatus: (client: RecurringClient) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onOpenNewTicket: (defaultClientId?: string) => void;
  onToggleTicketStatus: (ticket: SupportTicket) => Promise<void>;
  onDeleteTicket: (id: string) => Promise<void>;
}

const SYSTEM_STATUS_UI: Record<
  SystemStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  online: {
    label: "Online",
    color: "var(--status-ok-text)",
    bg: "var(--status-ok-bg)",
    border: "var(--status-ok-border)",
  },
  manutencao: {
    label: "Manutenção",
    color: "var(--status-warn-text)",
    bg: "var(--status-warn-bg)",
    border: "var(--status-warn-border)",
  },
  instavel: {
    label: "Instável",
    color: "var(--status-danger-text)",
    bg: "var(--status-danger-bg)",
    border: "var(--status-danger-border)",
  },
};

export function RecurringSection({
  clients,
  tickets,
  onOpenNewClient,
  onEditClient,
  onTogglePayment,
  onCycleSystemStatus,
  onDeleteClient,
  onOpenNewTicket,
  onToggleTicketStatus,
  onDeleteTicket,
}: RecurringSectionProps) {
  const [ticketFilter, setTicketFilter] = useState<
    "aberto" | "resolvido" | "all"
  >("aberto");
  const [deletingClientId, setDeletingClientId] = useState<string | null>(null);

  const activeClients = clients
    .filter((c) => c.active)
    .sort((a, b) => a.billing_day - b.billing_day);

  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const openTicketsCount = tickets.filter((t) => t.status === "aberto").length;
  const resolvedTicketsCount = tickets.filter(
    (t) => t.status === "resolvido"
  ).length;

  const visibleTickets = tickets
    .filter((t) => {
      if (ticketFilter === "all") return true;
      return t.status === ticketFilter;
    })
    .sort((a, b) => b.opened_at.localeCompare(a.opened_at));

  const todayDay = new Date().getDate();

  return (
    <div className="space-y-6">
      {/* Carteira Recorrente */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Carteira recorrente
            </h2>
            <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {activeClients.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => onOpenNewTicket(activeClients[0]?.id)}
              disabled={activeClients.length === 0}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] disabled:opacity-40 px-3 py-2 sm:py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <LifeBuoy className="h-3.5 w-3.5" />
              <span>Abrir chamado</span>
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onOpenNewClient}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3.5 py-2 sm:py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Novo cliente</span>
            </motion.button>
          </div>
        </div>

        {activeClients.length === 0 ? (
          <EmptyState
            bordered
            icon={Repeat}
            title="Nenhum cliente recorrente"
            description="Conclua um projeto em produção ou cadastre um cliente ativo para acompanhar MRR e SLA."
            action={
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={onOpenNewClient}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Cadastrar cliente</span>
              </motion.button>
            }
          />
        ) : (
          <>
            {/* Desktop Table (>= 1024px) with clean internal scroll fallback */}
            <div className="hidden lg:block crm-surface rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                      <th className="py-3 px-4 font-medium">Cliente</th>
                      <th className="py-3 px-4 font-medium">Plano</th>
                      <th className="py-3 px-4 font-medium">Mensal</th>
                      <th className="py-3 px-4 font-medium">Venc.</th>
                      <th className="py-3 px-4 font-medium">Mês</th>
                      <th className="py-3 px-4 font-medium">Sistema</th>
                      <th className="py-3 px-4 font-medium text-right">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-xs">
                    {activeClients.map((client) => {
                      const sys =
                        SYSTEM_STATUS_UI[client.system_status] ??
                        SYSTEM_STATUS_UI.online;
                      const isLate =
                        client.payment_status === "pendente" &&
                        todayDay > client.billing_day;
                      const openForClient = tickets.filter(
                        (t) =>
                          t.client_id === client.id && t.status === "aberto"
                      ).length;
                      const liveHref = normalizeUrl(client.live_url);
                      const waUrl = buildClientWhatsAppUrl(
                        client.phone,
                        client.client_name,
                        client.contact_name
                      );

                      return (
                        <tr
                          key={client.id}
                          className="hover:bg-[var(--bg-surface-hover)] transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-[var(--text-primary)]">
                                {client.client_name}
                              </span>
                              {liveHref && (
                                <a
                                  href={liveHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Abrir sistema"
                                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {openForClient > 0 && (
                                <span
                                  className="rounded-md border px-1.5 py-0.5 font-mono text-[10px]"
                                  style={{
                                    color: "var(--status-warn-text)",
                                    backgroundColor: "var(--status-warn-bg)",
                                    borderColor: "var(--status-warn-border)",
                                  }}
                                >
                                  {openForClient} SLA
                                </span>
                              )}
                            </div>
                            {client.contact_name && (
                              <p className="text-[11px] text-[var(--text-muted)]">
                                {client.contact_name}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[var(--text-secondary)]">
                            {client.plan_service}
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-[var(--text-primary)] whitespace-nowrap">
                            {formatCurrency(Number(client.monthly_value || 0))}
                          </td>
                          <td className="py-3 px-4 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                            <span
                              style={
                                isLate
                                  ? { color: "var(--status-danger-text)" }
                                  : undefined
                              }
                            >
                              Dia {String(client.billing_day).padStart(2, "0")}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => onTogglePayment(client)}
                              title="Alternar Pago / Pendente"
                              className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition cursor-pointer"
                              style={
                                client.payment_status === "pago"
                                  ? {
                                      color: "var(--status-ok-text)",
                                      backgroundColor: "var(--status-ok-bg)",
                                      borderColor: "var(--status-ok-border)",
                                    }
                                  : isLate
                                  ? {
                                      color: "var(--status-danger-text)",
                                      backgroundColor:
                                        "var(--status-danger-bg)",
                                      borderColor:
                                        "var(--status-danger-border)",
                                    }
                                  : {
                                      color: "var(--status-warn-text)",
                                      backgroundColor: "var(--status-warn-bg)",
                                      borderColor: "var(--status-warn-border)",
                                    }
                              }
                            >
                              {client.payment_status === "pago" ? (
                                <>
                                  <Check className="h-3 w-3" />
                                  <span>Pago</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3" />
                                  <span>
                                    {isLate ? "Atrasado" : "Pendente"}
                                  </span>
                                </>
                              )}
                            </motion.button>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.96 }}
                              onClick={() => onCycleSystemStatus(client)}
                              title="Alternar status do sistema"
                              className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition cursor-pointer"
                              style={{
                                color: sys.color,
                                backgroundColor: sys.bg,
                                borderColor: sys.border,
                              }}
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: sys.color }}
                              />
                              <span>{sys.label}</span>
                            </motion.button>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="WhatsApp"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenNewTicket(client.id)}
                                title="Registrar chamado"
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                              >
                                <LifeBuoy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditClient(client)}
                                title="Editar cliente"
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {deletingClientId === client.id ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteClient(client.id);
                                    setDeletingClientId(null);
                                  }}
                                  className="rounded-md border px-2 py-1 text-[10px] font-medium cursor-pointer"
                                  style={{
                                    color: "var(--status-danger-text)",
                                    backgroundColor: "var(--status-danger-bg)",
                                    borderColor: "var(--status-danger-border)",
                                  }}
                                >
                                  Confirmar
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletingClientId(client.id)}
                                  title="Remover cliente"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile & Tablet Stacked Cards (< 1024px) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
              {activeClients.map((client) => {
                const sys =
                  SYSTEM_STATUS_UI[client.system_status] ??
                  SYSTEM_STATUS_UI.online;
                const isLate =
                  client.payment_status === "pendente" &&
                  todayDay > client.billing_day;
                const openForClient = tickets.filter(
                  (t) => t.client_id === client.id && t.status === "aberto"
                ).length;
                const liveHref = normalizeUrl(client.live_url);
                const waUrl = buildClientWhatsAppUrl(
                  client.phone,
                  client.client_name,
                  client.contact_name
                );

                return (
                  <div
                    key={client.id}
                    className="crm-surface rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-display text-sm font-semibold text-[var(--text-primary)] truncate">
                            {client.client_name}
                          </h3>
                          {liveHref && (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Abrir sistema"
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] shrink-0"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {openForClient > 0 && (
                            <span
                              className="rounded-md border px-1.5 py-0.5 font-mono text-[10px] shrink-0"
                              style={{
                                color: "var(--status-warn-text)",
                                backgroundColor: "var(--status-warn-bg)",
                                borderColor: "var(--status-warn-border)",
                              }}
                            >
                              {openForClient} SLA
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)] truncate">
                          {client.plan_service}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCycleSystemStatus(client)}
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-medium shrink-0 cursor-pointer"
                        style={{
                          color: sys.color,
                          backgroundColor: sys.bg,
                          borderColor: sys.border,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: sys.color }}
                        />
                        {sys.label}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border-hairline)]">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                          {formatCurrency(Number(client.monthly_value || 0))}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--text-muted)]">
                          Venc.{" "}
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

                      <div className="flex flex-wrap items-center gap-1.5">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => onTogglePayment(client)}
                          className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium cursor-pointer"
                          style={
                            client.payment_status === "pago"
                              ? {
                                  color: "var(--status-ok-text)",
                                  backgroundColor: "var(--status-ok-bg)",
                                  borderColor: "var(--status-ok-border)",
                                }
                              : isLate
                              ? {
                                  color: "var(--status-danger-text)",
                                  backgroundColor: "var(--status-danger-bg)",
                                  borderColor: "var(--status-danger-border)",
                                }
                              : {
                                  color: "var(--status-warn-text)",
                                  backgroundColor: "var(--status-warn-bg)",
                                  borderColor: "var(--status-warn-border)",
                                }
                          }
                        >
                          {client.payment_status === "pago" ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          <span>
                            {client.payment_status === "pago"
                              ? "Pago"
                              : isLate
                              ? "Atrasado"
                              : "Pendente"}
                          </span>
                        </motion.button>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenNewTicket(client.id)}
                          aria-label="Abrir chamado"
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
                        >
                          <LifeBuoy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditClient(client)}
                          aria-label="Editar cliente"
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {deletingClientId === client.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteClient(client.id);
                              setDeletingClientId(null);
                            }}
                            className="rounded-md border px-2 py-1 text-[10px] font-medium cursor-pointer"
                            style={{
                              color: "var(--status-danger-text)",
                              backgroundColor: "var(--status-danger-bg)",
                              borderColor: "var(--status-danger-border)",
                            }}
                          >
                            Confirmar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingClientId(client.id)}
                            aria-label="Remover cliente"
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Chamados & Pós-Venda (SLA) */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Chamados &amp; pós-venda
            </h2>
            <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
              {openTicketsCount} abertos
            </span>
          </div>

          <div className="inline-flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-1 self-start overflow-x-auto max-w-full no-scrollbar">
            {(
              [
                { id: "aberto", label: "Abertos", count: openTicketsCount },
                {
                  id: "resolvido",
                  label: "Resolvidos",
                  count: resolvedTicketsCount,
                },
                { id: "all", label: "Todos", count: tickets.length },
              ] as const
            ).map((tab) => {
              const active = ticketFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTicketFilter(tab.id)}
                  className={`relative shrink-0 rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="tickets-filter-pill"
                      transition={APPLE_SPRING}
                      className="absolute inset-0 rounded-md bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)]"
                    />
                  )}
                  <span className="relative z-10">
                    {tab.label}{" "}
                    <span className="ml-1 font-mono text-[10px] opacity-75">
                      {tab.count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {visibleTickets.length === 0 ? (
          <EmptyState
            bordered
            compact
            icon={LifeBuoy}
            title="Nenhum chamado neste filtro"
            description="Quando houver solicitações de suporte ou ajustes de SLA, elas aparecerão aqui."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {visibleTickets.map((ticket) => {
              const client = clientMap.get(ticket.client_id);
              const isOpen = ticket.status === "aberto";

              return (
                <motion.div
                  key={ticket.id}
                  layout
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={APPLE_FAST}
                  className="crm-surface rounded-xl p-4 flex flex-col justify-between gap-3"
                  style={{
                    borderColor:
                      isOpen && ticket.priority === "urgente"
                        ? "var(--status-danger-border)"
                        : undefined,
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {ticket.priority === "urgente" && (
                            <AlertTriangle
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: "var(--status-danger-text)" }}
                            />
                          )}
                          <h3 className="font-display text-xs font-semibold text-[var(--text-primary)] truncate">
                            {ticket.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                          {client?.client_name ?? "Cliente removido"}
                        </p>
                      </div>

                      <span
                        className="shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-medium"
                        style={
                          isOpen
                            ? {
                                color: "var(--status-warn-text)",
                                backgroundColor: "var(--status-warn-bg)",
                                borderColor: "var(--status-warn-border)",
                              }
                            : {
                                color: "var(--status-ok-text)",
                                backgroundColor: "var(--status-ok-bg)",
                                borderColor: "var(--status-ok-border)",
                              }
                        }
                      >
                        {isOpen ? "Aberto" : "Resolvido"}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                      {ticket.description}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      <span>{formatDateTimeBR(ticket.opened_at)}</span>
                      <span>·</span>
                      <span>
                        SLA:{" "}
                        {formatElapsedSLA(ticket.opened_at, ticket.resolved_at)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onToggleTicketStatus(ticket)}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        {isOpen ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Resolver</span>
                          </>
                        ) : (
                          <>
                            <RotateCcw className="h-3 w-3" />
                            <span>Reabrir</span>
                          </>
                        )}
                      </motion.button>
                      <button
                        type="button"
                        onClick={() => onDeleteTicket(ticket.id)}
                        title="Excluir chamado"
                        aria-label="Excluir chamado"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
