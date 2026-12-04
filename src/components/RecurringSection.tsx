"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  LifeBuoy,
  MessageCircle,
  Pencil,
  Plus,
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
  { label: string; dot: string; pill: string }
> = {
  online: {
    label: "Online",
    dot: "bg-emerald-500",
    pill: "bg-emerald-500/12 text-emerald-400 border-emerald-500/25",
  },
  manutencao: {
    label: "Manutenção",
    dot: "bg-amber-500",
    pill: "bg-amber-500/12 text-amber-400 border-amber-500/25",
  },
  instavel: {
    label: "Instável",
    dot: "bg-red-500",
    pill: "bg-red-500/12 text-red-400 border-red-500/25",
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
  const [ticketFilter, setTicketFilter] = useState<"aberto" | "resolvido" | "all">(
    "aberto"
  );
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
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Carteira Recorrente (Mensalidades)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Clique no status do pagamento para alternar Pago/Pendente com 1
              clique
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenNewTicket(activeClients[0]?.id)}
              disabled={activeClients.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] disabled:opacity-40 px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition cursor-pointer"
            >
              <LifeBuoy className="h-3.5 w-3.5 text-amber-500" />
              <span>Abrir Chamado SLA</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewClient}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] px-3.5 py-2 text-xs font-semibold text-zinc-950 shadow-[0_4px_16px_rgba(16,185,129,0.25)] transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Novo Cliente</span>
            </button>
          </div>
        </div>

        {activeClients.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] py-12 px-6 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[var(--text-muted)]/60 mb-3" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Nenhum cliente recorrente cadastrado
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)] max-w-md mx-auto">
              Conclua um projeto em produção ou cadastre um cliente ativo para
              acompanhar MRR, vencimentos e SLA.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Clean Table */}
            <div className="hidden md:block overflow-hidden rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="py-3 px-4">Cliente</th>
                      <th className="py-3 px-4">Plano / Serviço</th>
                      <th className="py-3 px-4">Valor Mensal</th>
                      <th className="py-3 px-4">Vencimento</th>
                      <th className="py-3 px-4">Pagamento do Mês</th>
                      <th className="py-3 px-4">Sistema</th>
                      <th className="py-3 px-4 text-right">Ações</th>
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
                          className="group hover:bg-[var(--bg-subtle)] transition"
                        >
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="font-semibold text-[var(--text-primary)]">
                                    {client.client_name}
                                  </span>
                                  {liveHref && (
                                    <a
                                      href={liveHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Abrir site/sistema em produção"
                                      className="text-[var(--text-muted)] hover:text-emerald-500 transition"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  )}
                                  {openForClient > 0 && (
                                    <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 font-mono text-[10px] text-amber-400">
                                      {openForClient} SLA
                                    </span>
                                  )}
                                </div>
                                {client.contact_name && (
                                  <p className="text-[11px] text-[var(--text-muted)]">
                                    {client.contact_name}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[var(--text-secondary)]">
                            {client.plan_service}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-medium text-[var(--text-primary)]">
                            {formatCurrency(Number(client.monthly_value || 0))}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[var(--text-secondary)]">
                            <span
                              className={isLate ? "text-red-400 font-medium" : ""}
                            >
                              Dia {String(client.billing_day).padStart(2, "0")}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => onTogglePayment(client)}
                              title="Clique para alternar Pago / Pendente"
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition active:scale-[0.97] cursor-pointer ${
                                client.payment_status === "pago"
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25"
                                  : isLate
                                  ? "bg-red-500/15 border-red-500/30 text-red-400 hover:bg-red-500/25"
                                  : "bg-amber-500/15 border-amber-500/30 text-amber-400 hover:bg-amber-500/25"
                              }`}
                            >
                              {client.payment_status === "pago" ? (
                                <>
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Pago</span>
                                </>
                              ) : (
                                <>
                                  <Clock className="h-3 w-3" />
                                  <span>{isLate ? "Em Atraso" : "Pendente"}</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => onCycleSystemStatus(client)}
                              title="Clique para alternar status do sistema"
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${sys.pill}`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${sys.dot} ${
                                  client.system_status === "online"
                                    ? "animate-pulse"
                                    : ""
                                }`}
                              />
                              <span>{sys.label}</span>
                            </button>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center justify-end gap-1.5">
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="WhatsApp do cliente"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-emerald-500 hover:bg-emerald-500/15 transition"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenNewTicket(client.id)}
                                title="Registrar chamado SLA"
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-amber-400 hover:border-amber-500/30 transition cursor-pointer"
                              >
                                <LifeBuoy className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditClient(client)}
                                title="Editar cliente"
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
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
                                  className="rounded-lg bg-red-500/15 border border-red-500/40 px-2 py-1 text-[10px] font-medium text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                                >
                                  Excluir?
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setDeletingClientId(client.id)}
                                  title="Remover cliente"
                                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-red-400 hover:border-red-500/30 transition cursor-pointer"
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

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {activeClients.map((client) => {
                const sys =
                  SYSTEM_STATUS_UI[client.system_status] ??
                  SYSTEM_STATUS_UI.online;
                const isLate =
                  client.payment_status === "pendente" &&
                  todayDay > client.billing_day;

                return (
                  <div
                    key={client.id}
                    className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                          {client.client_name}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)]">
                          {client.plan_service}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCycleSystemStatus(client)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] font-medium ${sys.pill}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${sys.dot}`} />
                        {sys.label}
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                          {formatCurrency(Number(client.monthly_value || 0))}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--text-muted)]">
                          Venc. Dia {String(client.billing_day).padStart(2, "0")}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onTogglePayment(client)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                            client.payment_status === "pago"
                              ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                              : isLate
                              ? "bg-red-500/15 border-red-500/30 text-red-400"
                              : "bg-amber-500/15 border-amber-500/30 text-amber-400"
                          }`}
                        >
                          {client.payment_status === "pago" ? "Pago" : "Pendente"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenNewTicket(client.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-amber-400"
                        >
                          <LifeBuoy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditClient(client)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Histórico & Registro de Chamados SLA */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Pós-Venda &amp; Chamados (SLA)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Controle de ajustes, manutenção e tempo de resposta por cliente
            </p>
          </div>

          <div className="inline-flex items-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-1 self-start">
            <button
              type="button"
              onClick={() => setTicketFilter("aberto")}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition cursor-pointer ${
                ticketFilter === "aberto"
                  ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Abertos{" "}
              <span className="ml-1 font-mono text-[10px]">
                {openTicketsCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTicketFilter("resolvido")}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition cursor-pointer ${
                ticketFilter === "resolvido"
                  ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Resolvidos{" "}
              <span className="ml-1 font-mono text-[10px]">
                {resolvedTicketsCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTicketFilter("all")}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition cursor-pointer ${
                ticketFilter === "all"
                  ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              Todos
            </button>
          </div>
        </div>

        {visibleTickets.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] py-8 px-4 text-center">
            <p className="text-xs text-[var(--text-muted)]">
              Nenhum chamado SLA nesta visualização.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {visibleTickets.map((ticket) => {
              const client = clientMap.get(ticket.client_id);
              const isOpen = ticket.status === "aberto";

              return (
                <motion.div
                  key={ticket.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl bg-[var(--bg-surface)] border p-4 flex flex-col justify-between gap-3 ${
                    isOpen && ticket.priority === "urgente"
                      ? "border-red-500/35"
                      : "border-[var(--border-hairline)]"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {ticket.priority === "urgente" && (
                            <AlertTriangle className="h-3.5 w-3.5 text-red-500 shrink-0" />
                          )}
                          <h3 className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {ticket.title}
                          </h3>
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                          {client?.client_name ?? "Cliente removido"}
                        </p>
                      </div>

                      <span
                        className={`shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-medium ${
                          isOpen
                            ? "bg-amber-500/15 border-amber-500/30 text-amber-400"
                            : "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                        }`}
                      >
                        {isOpen ? "Aberto" : "Resolvido"}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed whitespace-pre-wrap">
                      {ticket.description}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                      <span>Aberto: {formatDateTimeBR(ticket.opened_at)}</span>
                      <span>•</span>
                      <span
                        className={
                          isOpen ? "text-amber-400" : "text-emerald-400"
                        }
                      >
                        SLA: {formatElapsedSLA(ticket.opened_at, ticket.resolved_at)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleTicketStatus(ticket)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                          isOpen
                            ? "bg-emerald-500/12 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-zinc-950"
                            : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {isOpen ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Marcar Resolvido</span>
                          </>
                        ) : (
                          <>
                            <RotateCcw className="h-3 w-3" />
                            <span>Reabrir</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTicket(ticket.id)}
                        title="Excluir chamado"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-red-400 transition cursor-pointer"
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
