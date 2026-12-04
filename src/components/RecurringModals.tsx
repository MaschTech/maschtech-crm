"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LifeBuoy, Plus, Save, X } from "lucide-react";
import type {
  RecurringClient,
  SupportTicket,
  SystemStatus,
  TicketPriority,
} from "@/types/database";

interface ClientFormModalProps {
  open: boolean;
  editingClient: RecurringClient | null;
  onClose: () => void;
  onCreateClient: (
    payload: Omit<RecurringClient, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateClient: (
    id: string,
    patch: Partial<RecurringClient>
  ) => Promise<void>;
}

export function ClientFormModal({
  open,
  editingClient,
  onClose,
  onCreateClient,
  onUpdateClient,
}: ClientFormModalProps) {
  const [clientName, setClientName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [planService, setPlanService] = useState("Manutenção & Hospedagem");
  const [monthlyValue, setMonthlyValue] = useState("250");
  const [billingDay, setBillingDay] = useState("10");
  const [systemStatus, setSystemStatus] = useState<SystemStatus>("online");
  const [liveUrl, setLiveUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingClient) {
      setClientName(editingClient.client_name);
      setContactName(editingClient.contact_name ?? "");
      setPhone(editingClient.phone ?? "");
      setPlanService(editingClient.plan_service);
      setMonthlyValue(String(editingClient.monthly_value ?? 0));
      setBillingDay(String(editingClient.billing_day ?? 10));
      setSystemStatus(editingClient.system_status);
      setLiveUrl(editingClient.live_url ?? "");
    } else {
      setClientName("");
      setContactName("");
      setPhone("");
      setPlanService("Manutenção & Hospedagem");
      setMonthlyValue("250");
      setBillingDay("10");
      setSystemStatus("online");
      setLiveUrl("");
    }
  }, [open, editingClient]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientName.trim()) return;
    setSubmitting(true);
    try {
      const safeDay = Math.min(31, Math.max(1, Number(billingDay) || 10));
      if (editingClient) {
        await onUpdateClient(editingClient.id, {
          client_name: clientName.trim(),
          contact_name: contactName.trim() || null,
          phone: phone.trim() || null,
          plan_service: planService.trim() || "Manutenção & Hospedagem",
          monthly_value: Number(monthlyValue) || 0,
          billing_day: safeDay,
          system_status: systemStatus,
          live_url: liveUrl.trim() || null,
        });
      } else {
        await onCreateClient({
          project_id: null,
          client_name: clientName.trim(),
          contact_name: contactName.trim() || null,
          phone: phone.trim() || null,
          plan_service: planService.trim() || "Manutenção & Hospedagem",
          monthly_value: Number(monthlyValue) || 0,
          billing_day: safeDay,
          payment_status: "pendente",
          last_paid_month: null,
          system_status: systemStatus,
          live_url: liveUrl.trim() || null,
          active: true,
        });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-lg rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {editingClient
                    ? "Editar Cliente Recorrente"
                    : "Novo Cliente Recorrente"}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Controle de mensalidade, vencimento e monitoramento do sistema
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Nome do Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Studio Beleza Real"
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Contato / Responsável
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ex: Mariana Costa"
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Plano / Serviço *
                  </label>
                  <input
                    type="text"
                    required
                    value={planService}
                    onChange={(e) => setPlanService(e.target.value)}
                    placeholder="Ex: Site + Hospedagem + SLA"
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="11999998888"
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Valor Mensal (R$) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={monthlyValue}
                    onChange={(e) => setMonthlyValue(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Dia Vencimento *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="31"
                    value={billingDay}
                    onChange={(e) => setBillingDay(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Status do Sistema
                  </label>
                  <select
                    value={systemStatus}
                    onChange={(e) =>
                      setSystemStatus(e.target.value as SystemStatus)
                    }
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  >
                    <option value="online">Online</option>
                    <option value="manutencao">Manutenção</option>
                    <option value="instavel">Instável</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  URL em Produção
                </label>
                <input
                  type="text"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://cliente.com.br"
                  className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-zinc-950 transition cursor-pointer"
                >
                  {editingClient ? (
                    <Save className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {submitting
                      ? "Salvando..."
                      : editingClient
                      ? "Salvar Cliente"
                      : "Adicionar Cliente"}
                  </span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface SupportTicketModalProps {
  open: boolean;
  clients: RecurringClient[];
  defaultClientId?: string;
  onClose: () => void;
  onCreateTicket: (
    payload: Omit<SupportTicket, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
}

export function SupportTicketModal({
  open,
  clients,
  defaultClientId,
  onClose,
  onCreateTicket,
}: SupportTicketModalProps) {
  const [clientId, setClientId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TicketPriority>("normal");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setClientId(defaultClientId || clients[0]?.id || "");
    setTitle("");
    setDescription("");
    setPriority("normal");
  }, [open, defaultClientId, clients]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!clientId || !title.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      await onCreateTicket({
        client_id: clientId,
        title: title.trim(),
        description: description.trim(),
        priority,
        status: "aberto",
        opened_at: new Date().toISOString(),
        resolved_at: null,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Registrar Chamado (SLA)
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Horário de abertura registrado automaticamente para controle
                  de pós-venda
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Cliente *
                  </label>
                  <select
                    required
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  >
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.client_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Prioridade
                  </label>
                  <select
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as TicketPriority)
                    }
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="normal">Normal</option>
                    <option value="urgente">Urgente</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Assunto / Solicitação *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Atualizar banner de promoção na home"
                  className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Descrição detalhada *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Descreva o ajuste solicitado pelo cliente..."
                  className="w-full resize-none rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-zinc-950 transition cursor-pointer"
                >
                  <LifeBuoy className="h-3.5 w-3.5" />
                  <span>{submitting ? "Registrando..." : "Registrar Chamado"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
