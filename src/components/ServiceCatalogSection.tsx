"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  FileText,
  Pencil,
  Plus,
  Save,
  Trash2,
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
import { APPLE_FAST } from "@/lib/motion";
import { EmptyState } from "./ui/EmptyState";
import { ModalShell } from "./ui/ModalShell";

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
      color: "var(--danger-soft-text)",
      backgroundColor: "var(--danger-soft)",
      borderColor: "var(--status-danger-border)",
    };
  }
  if (pct < 20) {
    return {
      color: "var(--warning-soft-text)",
      backgroundColor: "var(--warning-soft)",
      borderColor: "var(--status-warn-border)",
    };
  }
  return {
    color: "var(--success-soft-text)",
    backgroundColor: "var(--success-soft)",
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
    <div className="space-y-5">
      {/* Responsive Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[var(--text)]">
            Cardápio de Serviços &amp; Preço Piso
          </h2>
          <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] mt-0.5">
            Base de cálculo: Valor/Hora Mínimo{" "}
            <strong className="text-[var(--text)]">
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
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo serviço</span>
        </motion.button>
      </div>

      {/* Services Grid */}
      {services.length === 0 ? (
        <EmptyState
          bordered
          icon={BookOpen}
          title="Nenhum serviço no cardápio"
          description="Execute a migração SQL ou cadastre serviços manualmente para precificar propostas com margem segura."
          action={
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                setEditingService(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Cadastrar serviço</span>
            </motion.button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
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
                className={`crm-surface rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 ${
                  service.active ? "" : "opacity-55"
                }`}
              >
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-[var(--text)]">
                        {service.name}
                      </h3>
                      {service.description && (
                        <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">
                          {service.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className="rounded-md border px-2 py-0.5 tabular-nums text-[12px] leading-[16px] font-medium"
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
                        aria-label={`Editar ${service.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Hours & Base Cost Row — responsive on mobile */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3">
                    <div className="col-span-2 sm:col-span-1">
                      <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                        Horas
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs font-medium text-[var(--text)]">
                        {Number(service.setup_hours)}h setup
                        {hasMonthly ? ` · ${Number(service.monthly_hours)}h/m` : ""}
                      </p>
                    </div>
                    <div>
                      <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                        Custo Setup
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs font-medium text-[var(--text)]">
                        {formatCurrencyCompact(econ.setupBaseCost)}
                      </p>
                    </div>
                    <div>
                      <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                        Custo Mensal
                      </p>
                      <p className="mt-0.5 tabular-nums text-xs font-medium text-[var(--text)]">
                        {hasMonthly
                          ? formatCurrencyCompact(econ.monthlyBaseCost)
                          : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Table Price vs Floor Price Comparison — stacked on mobile */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Preço de Tabela */}
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-input)] p-3">
                      <div className="flex items-center justify-between gap-1">
                        <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                          Preço de Tabela
                        </span>
                        {econ.setupNetMarginPct !== null && (
                          <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                            {formatPct(econ.setupNetMarginPct, 0)} setup
                          </span>
                        )}
                      </div>
                      <p className="mt-1 tabular-nums text-base font-semibold text-[var(--text)]">
                        {formatCurrencyCompact(Number(service.table_setup_price))}
                        {hasMonthly && (
                          <span className="text-xs font-normal text-[var(--text-muted)]">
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
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="tabular-nums text-[12px] leading-[16px] font-medium"
                          style={{ color: "var(--warning-soft-text)" }}
                        >
                          Preço Piso
                        </span>
                        {econ.monthlyNetMarginPct !== null && (
                          <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                            {formatPct(econ.monthlyNetMarginPct, 0)} mensal
                          </span>
                        )}
                      </div>
                      <p className="mt-1 tabular-nums text-base font-semibold text-[var(--text)]">
                        {formatCurrencyCompact(Number(service.floor_setup_price))}
                        {hasMonthly && (
                          <span className="text-xs font-normal text-[var(--text-muted)]">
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
                    <ul className="space-y-1 text-[12px] leading-[16px] text-[var(--text-muted)]">
                      {service.deliverables.slice(0, 3).map((item, i) => (
                        <li key={i} className="truncate">
                          · {item}
                        </li>
                      ))}
                      {service.deliverables.length > 3 && (
                        <li className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                          +{service.deliverables.length - 3} entregáveis
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                {/* Footer Actions */}
                <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    {deletingId === service.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteService(service.id);
                          setDeletingId(null);
                        }}
                        className="rounded-md border px-2 py-1 text-[12px] leading-[16px] font-medium cursor-pointer"
                        style={{
                          color: "var(--danger-soft-text)",
                          backgroundColor: "var(--danger-soft)",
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
                        aria-label={`Excluir ${service.name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {Number(service.extra_monthly_cost) > 0 && (
                      <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                        Extra:{" "}
                        {formatCurrencyCompact(
                          Number(service.extra_monthly_cost)
                        )}
                        /m
                      </span>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onUseInNewProposal(service)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-2 sm:py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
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
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingService ? "Editar serviço" : "Novo serviço do cardápio"}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <motion.button
            type="submit"
            form="service-catalog-form"
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            {editingService ? (
              <Save className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>{submitting ? "Salvando..." : "Salvar"}</span>
          </motion.button>
        </>
      }
    >
      <form
        id="service-catalog-form"
        onSubmit={handleSubmit}
        className="space-y-3.5"
      >
        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Nome do serviço *
          </label>
          <input
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="crm-input w-full rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Descrição curta
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="crm-input w-full rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Horas Setup
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={setupHours}
              onChange={(e) => setSetupHours(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Horas/Mês
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={monthlyHours}
              onChange={(e) => setMonthlyHours(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Extra/Mês (R$)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={extraMonthlyCost}
              onChange={(e) => setExtraMonthlyCost(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Setup Tabela (R$)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={tableSetup}
              onChange={(e) => setTableSetup(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Setup Piso (R$)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={floorSetup}
              onChange={(e) => setFloorSetup(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Mensal Tabela (R$)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={tableMonthly}
              onChange={(e) => setTableMonthly(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Mensal Piso (R$)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={floorMonthly}
              onChange={(e) => setFloorMonthly(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Entregáveis (1 por linha)
          </label>
          <textarea
            rows={4}
            value={deliverablesText}
            onChange={(e) => setDeliverablesText(e.target.value)}
            placeholder="Design responsivo&#10;Integração WhatsApp&#10;Deploy e domínio"
            className="crm-input w-full resize-none rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Serviço ativo no cardápio
        </label>
      </form>
    </ModalShell>
  );
}
