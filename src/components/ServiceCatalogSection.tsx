"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FileText,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import type {
  FinanceSettings,
  FixedCost,
  ServiceCatalogItem,
} from "@/types/database";
import {
  computeFinanceMetrics,
  computeServiceEconomics,
  formatPct,
} from "@/lib/finance";
import { formatCurrencyCompact } from "@/lib/format";
import { APPLE_FAST, APPLE_MODAL } from "@/lib/motion";

interface ServiceCatalogSectionProps {
  settings: FinanceSettings;
  fixedCosts: FixedCost[];
  services: ServiceCatalogItem[];
  onCreateService: (
    payload: Omit<ServiceCatalogItem, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateService: (
    id: string,
    patch: Partial<ServiceCatalogItem>
  ) => Promise<void>;
  onDeleteService: (id: string) => Promise<void>;
  onUseInNewProposal: (service: ServiceCatalogItem) => void;
}

function getMarginStyle(pct: number | null) {
  if (pct === null) return undefined;
  if (pct < 0) {
    return {
      color: "var(--status-danger-text)",
      backgroundColor: "var(--status-danger-bg)",
      borderColor: "var(--status-danger-border)",
    };
  }
  if (pct < 20) {
    return {
      color: "var(--status-warn-text)",
      backgroundColor: "var(--status-warn-bg)",
      borderColor: "var(--status-warn-border)",
    };
  }
  return {
    color: "var(--status-ok-text)",
    backgroundColor: "var(--status-ok-bg)",
    borderColor: "var(--status-ok-border)",
  };
}

export function ServiceCatalogSection({
  settings,
  fixedCosts,
  services,
  onCreateService,
  onUpdateService,
  onDeleteService,
  onUseInNewProposal,
}: ServiceCatalogSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] =
    useState<ServiceCatalogItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const metrics = computeFinanceMetrics(settings, fixedCosts);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Cardápio de Serviços &amp; Preço Piso
          </h2>
          <p className="font-mono text-[11px] text-[var(--text-muted)] mt-0.5">
            Base de cálculo: Valor/Hora Mínimo{" "}
            <strong className="text-[var(--text-primary)]">
              {formatCurrencyCompact(metrics.minHourlyRate)}/h
            </strong>{" "}
            (Cenário {settings.mode === "enxuto" ? "Enxuto" : "Escala"})
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => {
            setEditingService(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo serviço</span>
        </motion.button>
      </div>

      {/* Services Grid */}
      {services.length === 0 ? (
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] py-12 px-6 text-center">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Nenhum serviço no cardápio.
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            Execute a migração SQL ou cadastre serviços manualmente acima.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {services.map((service) => {
            const econ = computeServiceEconomics(service, metrics);
            const hasMonthly =
              Number(service.table_monthly_price) > 0 ||
              Number(service.monthly_hours) > 0;

            return (
              <motion.article
                key={service.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={APPLE_FAST}
                className={`rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-col justify-between gap-4 ${
                  service.active ? "" : "opacity-55"
                }`}
              >
                <div className="space-y-3.5">
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                        {service.name}
                      </h3>
                      {service.description && (
                        <p className="mt-1 text-xs text-[var(--text-secondary)] leading-relaxed">
                          {service.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium"
                        style={getMarginStyle(econ.overallMarginPct)}
                        title="Margem líquida acima do custo fixo + pró-labore (1º mês)"
                      >
                        {formatPct(econ.overallMarginPct)} líq.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingService(service);
                          setModalOpen(true);
                        }}
                        title="Editar serviço"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Hours & Base Cost Row */}
                  <div className="grid grid-cols-3 gap-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-2.5">
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        Horas
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                        {Number(service.setup_hours)}h setup
                        {hasMonthly ? ` · ${Number(service.monthly_hours)}h/m` : ""}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        Custo Base Setup
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                        {formatCurrencyCompact(econ.setupBaseCost)}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        Custo Base Mensal
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                        {hasMonthly
                          ? formatCurrencyCompact(econ.monthlyBaseCost)
                          : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Table Price vs Floor Price Comparison */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {/* Preço de Tabela */}
                    <div className="rounded-lg border border-[var(--border-hairline)] p-3">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          Preço de Tabela
                        </span>
                        {econ.setupNetMarginPct !== null && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatPct(econ.setupNetMarginPct, 0)} setup
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
                        {formatCurrencyCompact(Number(service.table_setup_price))}
                        {hasMonthly && (
                          <span className="text-xs font-normal text-[var(--text-secondary)]">
                            {" "}
                            +{" "}
                            {formatCurrencyCompact(
                              Number(service.table_monthly_price)
                            )}
                            /m
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Preço Piso */}
                    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="font-mono text-[10px] uppercase tracking-wider font-medium"
                          style={{ color: "var(--status-warn-text)" }}
                        >
                          Preço Piso
                        </span>
                        {econ.monthlyNetMarginPct !== null && (
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatPct(econ.monthlyNetMarginPct, 0)} mensal
                          </span>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-base font-semibold text-[var(--text-primary)]">
                        {formatCurrencyCompact(Number(service.floor_setup_price))}
                        {hasMonthly && (
                          <span className="text-xs font-normal text-[var(--text-secondary)]">
                            {" "}
                            +{" "}
                            {formatCurrencyCompact(
                              Number(service.floor_monthly_price)
                            )}
                            /m
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Deliverables preview */}
                  {service.deliverables.length > 0 && (
                    <ul className="space-y-1 text-[11px] text-[var(--text-secondary)]">
                      {service.deliverables.slice(0, 3).map((item, i) => (
                        <li key={i} className="truncate">
                          · {item}
                        </li>
                      ))}
                      {service.deliverables.length > 3 && (
                        <li className="font-mono text-[10px] text-[var(--text-muted)]">
                          +{service.deliverables.length - 3} entregáveis
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {deletingId === service.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteService(service.id);
                          setDeletingId(null);
                        }}
                        className="rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer"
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
                        onClick={() => setDeletingId(service.id)}
                        title="Excluir serviço"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {Number(service.extra_monthly_cost) > 0 && (
                      <span className="font-mono text-[10px] text-[var(--text-muted)]">
                        Extra: {formatCurrencyCompact(Number(service.extra_monthly_cost))}/m
                      </span>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onUseInNewProposal(service)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3 py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Usar em Nova Proposta</span>
                  </motion.button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Modal CRUD */}
      <ServiceFormModal
        open={modalOpen}
        editingService={editingService}
        onClose={() => {
          setModalOpen(false);
          setEditingService(null);
        }}
        onCreateService={onCreateService}
        onUpdateService={onUpdateService}
      />
    </div>
  );
}

interface ServiceFormModalProps {
  open: boolean;
  editingService: ServiceCatalogItem | null;
  onClose: () => void;
  onCreateService: (
    payload: Omit<ServiceCatalogItem, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateService: (
    id: string,
    patch: Partial<ServiceCatalogItem>
  ) => Promise<void>;
}

function ServiceFormModal({
  open,
  editingService,
  onClose,
  onCreateService,
  onUpdateService,
}: ServiceFormModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [setupHours, setSetupHours] = useState("20");
  const [monthlyHours, setMonthlyHours] = useState("2");
  const [extraMonthlyCost, setExtraMonthlyCost] = useState("0");
  const [tableSetup, setTableSetup] = useState("1490");
  const [floorSetup, setFloorSetup] = useState("1190");
  const [tableMonthly, setTableMonthly] = useState("197");
  const [floorMonthly, setFloorMonthly] = useState("167");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [active, setActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingService) {
      setName(editingService.name);
      setDescription(editingService.description ?? "");
      setSetupHours(String(editingService.setup_hours));
      setMonthlyHours(String(editingService.monthly_hours));
      setExtraMonthlyCost(String(editingService.extra_monthly_cost));
      setTableSetup(String(editingService.table_setup_price));
      setFloorSetup(String(editingService.floor_setup_price));
      setTableMonthly(String(editingService.table_monthly_price));
      setFloorMonthly(String(editingService.floor_monthly_price));
      setDeliverablesText((editingService.deliverables ?? []).join("\n"));
      setActive(editingService.active);
    } else {
      setName("");
      setDescription("");
      setSetupHours("20");
      setMonthlyHours("2");
      setExtraMonthlyCost("0");
      setTableSetup("1490");
      setFloorSetup("1190");
      setTableMonthly("197");
      setFloorMonthly("167");
      setDeliverablesText("");
      setActive(true);
    }
  }, [open, editingService]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const deliverables = deliverablesText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const payload = {
        name: name.trim(),
        description: description.trim() || null,
        setup_hours: Number(setupHours) || 0,
        monthly_hours: Number(monthlyHours) || 0,
        extra_monthly_cost: Number(extraMonthlyCost) || 0,
        table_setup_price: Number(tableSetup) || 0,
        floor_setup_price: Number(floorSetup) || 0,
        table_monthly_price: Number(tableMonthly) || 0,
        floor_monthly_price: Number(floorMonthly) || 0,
        deliverables,
        active,
      };

      if (editingService) {
        await onUpdateService(editingService.id, payload);
      } else {
        await onCreateService(payload);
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
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={APPLE_MODAL}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                {editingService ? "Editar serviço" : "Novo serviço do cardápio"}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Nome do serviço *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Descrição curta
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Horas Setup
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={setupHours}
                    onChange={(e) => setSetupHours(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Horas/Mês
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={monthlyHours}
                    onChange={(e) => setMonthlyHours(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Extra/Mês (R$)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={extraMonthlyCost}
                    onChange={(e) => setExtraMonthlyCost(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Setup Tabela (R$)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={tableSetup}
                    onChange={(e) => setTableSetup(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Setup Piso (R$)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={floorSetup}
                    onChange={(e) => setFloorSetup(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Mensal Tabela (R$)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={tableMonthly}
                    onChange={(e) => setTableMonthly(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Mensal Piso (R$)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={floorMonthly}
                    onChange={(e) => setFloorMonthly(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Entregáveis (1 por linha)
                </label>
                <textarea
                  rows={4}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  placeholder="Design responsivo&#10;Integração WhatsApp&#10;Deploy e domínio"
                  className="w-full resize-none rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                />
                Serviço ativo no cardápio
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
                >
                  {editingService ? (
                    <Save className="h-3.5 w-3.5" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>{submitting ? "Salvando..." : "Salvar"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
