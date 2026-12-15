"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calculator,
  Check,
  Info,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  FIXED_COST_CATEGORIES,
  FIXED_COST_PERIODICITIES,
  type FinanceMode,
  type FinanceSettings,
  type FixedCost,
  type FixedCostCategory,
  type FixedCostCurrency,
  type FixedCostPeriodicity,
} from "@/types/database";
import {
  computeFinanceMetrics,
  formatPct,
  formatUSD,
  getFixedCostMonthlyBRL,
  isCostActiveInMode,
} from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import { APPLE_SPRING } from "@/lib/motion";
import { EmptyState } from "./ui/EmptyState";
import { ModalShell } from "./ui/ModalShell";

interface FinanceCostsSectionProps {
  settings: FinanceSettings;
  fixedCosts: FixedCost[];
  onSaveSettings: (patch: Partial<FinanceSettings>) => Promise<void>;
  onCreateCost: (
    payload: Omit<FixedCost, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateCost: (id: string, patch: Partial<FixedCost>) => Promise<void>;
  onDeleteCost: (id: string) => Promise<void>;
  onGenerateMonthlyAccounts?: () => Promise<void>;
}

const CATEGORY_LABEL: Record<FixedCostCategory, string> = {
  ferramentas: "Ferramentas",
  infra: "Infra",
  estrutura: "Estrutura",
  impostos: "Impostos",
};

function formatOriginalCost(cost: FixedCost): string {
  const val =
    cost.currency === "USD"
      ? formatUSD(Number(cost.original_value))
      : formatCurrency(Number(cost.original_value));

  switch (cost.periodicity) {
    case "mensal":
      return `${val}/mês`;
    case "anual":
      return `${val}/ano`;
    case "amortizacao_meses":
      return `${val} ÷ ${Number(cost.factor)}m`;
    case "rateio_pct": {
      const f = Number(cost.factor);
      const pct = f > 1 ? f : f * 100;
      return `${val} × ${pct.toFixed(0)}%`;
    }
    default:
      return val;
  }
}

export function FinanceCostsSection({
  settings,
  fixedCosts,
  onSaveSettings,
  onCreateCost,
  onUpdateCost,
  onDeleteCost,
  onGenerateMonthlyAccounts,
}: FinanceCostsSectionProps) {
  const [generatingAccounts, setGeneratingAccounts] = useState(false);
  const [usdRate, setUsdRate] = useState(String(settings.usd_rate));
  const [iofSpread, setIofSpread] = useState(
    String(settings.card_iof_spread_pct)
  );
  const [weeklyHours, setWeeklyHours] = useState(String(settings.weekly_hours));
  const [billablePct, setBillablePct] = useState(String(settings.billable_pct));
  const [proLabore, setProLabore] = useState(
    String(settings.pro_labore_target)
  );
  const [profitMargin, setProfitMargin] = useState(
    String(settings.profit_margin_pct)
  );
  const [paymentFee, setPaymentFee] = useState(
    String(settings.default_payment_fee_pct)
  );
  const [savingPremises, setSavingPremises] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState<
    FixedCostCategory | "all"
  >("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCost, setEditingCost] = useState<FixedCost | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openTooltipId, setOpenTooltipId] = useState<string | null>(null);

  useEffect(() => {
    setUsdRate(String(settings.usd_rate));
    setIofSpread(String(settings.card_iof_spread_pct));
    setWeeklyHours(String(settings.weekly_hours));
    setBillablePct(String(settings.billable_pct));
    setProLabore(String(settings.pro_labore_target));
    setProfitMargin(String(settings.profit_margin_pct));
    setPaymentFee(String(settings.default_payment_fee_pct));
  }, [settings]);

  const previewSettings: FinanceSettings = {
    ...settings,
    usd_rate: Number(usdRate) || 0,
    card_iof_spread_pct: Number(iofSpread) || 0,
    weekly_hours: Number(weeklyHours) || 1,
    billable_pct: Number(billablePct) || 1,
    pro_labore_target: Number(proLabore) || 0,
    profit_margin_pct: Number(profitMargin) || 0,
    default_payment_fee_pct: Number(paymentFee) || 0,
  };

  const hasDirtyPremises =
    Number(usdRate) !== Number(settings.usd_rate) ||
    Number(iofSpread) !== Number(settings.card_iof_spread_pct) ||
    Number(weeklyHours) !== Number(settings.weekly_hours) ||
    Number(billablePct) !== Number(settings.billable_pct) ||
    Number(proLabore) !== Number(settings.pro_labore_target) ||
    Number(profitMargin) !== Number(settings.profit_margin_pct) ||
    Number(paymentFee) !== Number(settings.default_payment_fee_pct);

  const metrics = computeFinanceMetrics(previewSettings, fixedCosts);

  async function handleModeSwitch(nextMode: FinanceMode) {
    if (nextMode === settings.mode) return;
    await onSaveSettings({ mode: nextMode });
  }

  async function handleSavePremises(e: FormEvent) {
    e.preventDefault();
    setSavingPremises(true);
    try {
      await onSaveSettings({
        usd_rate: Number(usdRate) || 5.8,
        card_iof_spread_pct: Number(iofSpread) || 0,
        weekly_hours: Math.max(1, Number(weeklyHours) || 40),
        billable_pct: Math.min(100, Math.max(1, Number(billablePct) || 70)),
        pro_labore_target: Math.max(0, Number(proLabore) || 0),
        profit_margin_pct: Math.max(0, Number(profitMargin) || 0),
        default_payment_fee_pct: Math.max(0, Number(paymentFee) || 0),
      });
    } finally {
      setSavingPremises(false);
    }
  }

  const visibleCosts = fixedCosts.filter((c) =>
    categoryFilter === "all" ? true : c.category === categoryFilter
  );

  const kpis = [
    {
      id: "fixed",
      label: "Custo Fixo Mensal",
      value: formatCurrency(metrics.monthlyFixedTotal),
      sub: `${metrics.activeCostsCount} itens ativos no cenário ${
        settings.mode === "enxuto" ? "Enxuto" : "Escala"
      }`,
      tooltip:
        "Soma mensal das ferramentas, infra, estrutura e impostos ativos neste cenário. Itens em US$ usam o dólar efetivo (cotação + IOF/spread).",
    },
    {
      id: "machine",
      label: "Hora-Máquina",
      value: `${formatCurrency(metrics.machineHourlyRate)}/h`,
      sub: `Base: ${Math.round(metrics.billableHoursPerMonth)}h faturáveis/mês`,
      tooltip:
        "Fórmula: Custo Fixo Mensal ÷ Horas Faturáveis. É o custo real de manter a MaschTech operando por hora, antes do pró-labore.",
    },
    {
      id: "min_hour",
      label: "Valor/Hora Mínimo",
      value: `${formatCurrency(metrics.minHourlyRate)}/h`,
      sub: `Cobre fixo + pró-labore (${formatCurrency(
        previewSettings.pro_labore_target
      )})`,
      tooltip:
        "Fórmula: (Custo Fixo Mensal + Meta de Pró-Labore) ÷ Horas Faturáveis. Valor mínimo de sobrevivência; abaixo disso há prejuízo operacional.",
    },
    {
      id: "rec_hour",
      label: "Valor/Hora Recomendado",
      value: `${formatCurrency(metrics.recommendedHourlyRate)}/h`,
      sub: `Inclui margem de ${formatPct(previewSettings.profit_margin_pct, 0)}`,
      tooltip:
        "Fórmula: Valor/Hora Mínimo × (1 + Margem de Lucro). Referência ideal para precificar projetos deixando caixa para a empresa.",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Modelo vs Caixa Real callout + Generate Accounts CTA */}
      <div className="crm-surface rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="type-secondary font-semibold text-[var(--text)]">
            Modelo de precificação (não é fluxo de caixa)
          </p>
          <p className="type-label text-[var(--text-muted)]">
            Esta tela define o custo/hora e o preço piso dos serviços. Para acompanhar
            vencimentos e pagamentos reais do mês, use{" "}
            <Link
              href="/contas"
              className="text-[var(--primary)] font-medium hover:underline"
            >
              Contas do mês
            </Link>
            .
          </p>
        </div>

        {onGenerateMonthlyAccounts && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            disabled={generatingAccounts}
            onClick={async () => {
              setGeneratingAccounts(true);
              try {
                await onGenerateMonthlyAccounts();
              } finally {
                setGeneratingAccounts(false);
              }
            }}
            className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-3.5 py-2 type-label font-semibold text-[var(--text)] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>
              {generatingAccounts
                ? "Gerando contas..."
                : `Gerar contas a pagar do mês (${
                    settings.mode === "enxuto" ? "Enxuto" : "Escala"
                  })`}
            </span>
          </motion.button>
        )}
      </div>

      {/* Top Scenario Switch */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[var(--text)]">
            Custos Fixos &amp; Hora-Máquina
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Alterne o cenário para recalcular custo fixo, hora-máquina, cardápio
            e DRE em tempo real
          </p>
        </div>

        <div className="w-full md:w-auto grid grid-cols-2 md:inline-flex items-center rounded-lg bg-[var(--surface)] border border-[var(--border)] p-1 shrink-0">
          {(
            [
              {
                id: "enxuto",
                short: "Enxuto (Hoje)",
                full: "Cenário Enxuto (Hoje)",
              },
              {
                id: "escala",
                short: "Escala (6+)",
                full: "Cenário Escala (6+ Clientes)",
              },
            ] as const
          ).map((item) => {
            const active = settings.mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleModeSwitch(item.id)}
                className={`relative rounded-md px-3 py-1.5 text-xs font-medium text-center transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--primary-fg)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="finance-mode-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-md bg-[var(--primary)]"
                  />
                )}
                <span className="relative z-10 sm:hidden">{item.short}</span>
                <span className="relative z-10 hidden sm:inline">
                  {item.full}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Clean KPIs with Formula Tooltips */}
      <section className="crm-surface rounded-xl overflow-visible">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi, idx) => (
            <div
              key={kpi.id}
              className={`relative px-4 sm:px-5 py-4 ${
                idx > 0 ? "border-t sm:border-t-0" : ""
              } ${idx % 2 === 1 ? "sm:border-l" : ""} ${
                idx >= 2 ? "sm:border-t xl:border-t-0" : ""
              } ${idx === 2 ? "xl:border-l" : ""} border-[var(--border)]`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  {kpi.label}
                </span>
                <div className="relative">
                  <button
                    type="button"
                    onMouseEnter={() => setOpenTooltipId(kpi.id)}
                    onMouseLeave={() => setOpenTooltipId(null)}
                    onClick={() =>
                      setOpenTooltipId((prev) =>
                        prev === kpi.id ? null : kpi.id
                      )
                    }
                    aria-label={`Ver fórmula de ${kpi.label}`}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>
                  <AnimatePresence>
                    {openTooltipId === kpi.id && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 2 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 top-7 z-40 w-60 sm:w-64 rounded-lg crm-elevated p-3 text-[12px] leading-[16px] leading-relaxed text-[var(--text-muted)]"
                      >
                        {kpi.tooltip}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <p className="mt-2 tabular-nums text-xl font-semibold tracking-tight text-[var(--text)]">
                {kpi.value}
              </p>
              <p className="mt-1 text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
                {kpi.sub}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Editable Premises Panel */}
      <form
        onSubmit={handleSavePremises}
        className="crm-surface rounded-xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xs font-bold text-[var(--text)]">
              Premissas de Cálculo
            </h3>
            <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
              Dólar efetivo:{" "}
              <strong className="text-[var(--text)]">
                {formatCurrency(metrics.effectiveUsdRate)}
              </strong>{" "}
              · Capacidade mensal:{" "}
              <strong className="text-[var(--text)]">
                {Math.round(metrics.billableHoursPerMonth)}h faturáveis
              </strong>{" "}
              de {Math.round(metrics.totalMonthlyHours)}h totais
            </p>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            disabled={!hasDirtyPremises || savingPremises}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 px-3.5 py-2 sm:py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            <span>
              {savingPremises ? "Salvando..." : "Salvar premissas"}
            </span>
          </motion.button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-7 gap-3">
          <div className="space-y-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Dólar (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              value={usdRate}
              onChange={(e) => setUsdRate(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              IOF / Spread (%)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={iofSpread}
              onChange={(e) => setIofSpread(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Horas / semana
            </label>
            <input
              type="number"
              step="1"
              min="1"
              max="100"
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              % Faturável
            </label>
            <input
              type="number"
              step="1"
              min="10"
              max="100"
              value={billablePct}
              onChange={(e) => setBillablePct(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Pró-Labore (R$)
            </label>
            <input
              type="number"
              step="50"
              min="0"
              value={proLabore}
              onChange={(e) => setProLabore(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Margem Lucro (%)
            </label>
            <input
              type="number"
              step="1"
              min="0"
              value={profitMargin}
              onChange={(e) => setProfitMargin(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1 col-span-2 sm:col-span-1">
            <label className="block text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Taxa Receb. (%)
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              value={paymentFee}
              onChange={(e) => setPaymentFee(e.target.value)}
              className="crm-input w-full rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
            />
          </div>
        </div>
      </form>

      {/* Fixed Costs CRUD Section */}
      <section className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="inline-flex items-center rounded-lg bg-[var(--surface)] border border-[var(--border)] p-1 self-start overflow-x-auto max-w-full no-scrollbar">
            {[
              { id: "all" as const, label: `Todos (${fixedCosts.length})` },
              ...FIXED_COST_CATEGORIES,
            ].map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`relative rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                    active
                      ? "text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="costs-cat-pill"
                      transition={APPLE_SPRING}
                      className="absolute inset-0 rounded-md bg-[var(--surface-muted)] border border-[var(--border)]"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              setEditingCost(null);
              setModalOpen(true);
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-2 sm:py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Novo custo fixo</span>
          </motion.button>
        </div>

        {visibleCosts.length === 0 ? (
          <EmptyState
            bordered
            icon={Calculator}
            title="Nenhum custo nesta categoria"
            description="Cadastre suas ferramentas, servidores, estrutura ou impostos para calcular a hora-máquina."
            action={
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setEditingCost(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Adicionar custo</span>
              </motion.button>
            }
          />
        ) : (
          <>
            {/* Desktop Table (>= 1024px) */}
            <div className="hidden lg:block crm-surface rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] type-group-label">
                      <th className="py-3 px-4 font-medium">Item</th>
                      <th className="py-3 px-4 font-medium">Categoria</th>
                      <th className="py-3 px-4 font-medium">Base original</th>
                      <th className="py-3 px-4 font-medium">Mensal (R$)</th>
                      <th className="py-3 px-4 font-medium text-center">
                        Enxuto
                      </th>
                      <th className="py-3 px-4 font-medium text-center">
                        Escala
                      </th>
                      <th className="py-3 px-4 font-medium text-right">
                        Ações
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] text-xs">
                    {visibleCosts.map((cost) => {
                      const monthlyBrl = getFixedCostMonthlyBRL(
                        cost,
                        previewSettings
                      );
                      const activeNow = isCostActiveInMode(cost, settings.mode);

                      return (
                        <tr
                          key={cost.id}
                          className={`hover:bg-[var(--surface-muted)] transition-colors ${
                            activeNow ? "" : "opacity-55"
                          }`}
                        >
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-[var(--text)]">
                              {cost.name}
                            </p>
                            {cost.notes && (
                              <p className="text-[12px] leading-[16px] text-[var(--text-muted)] truncate max-w-xs">
                                {cost.notes}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-2 py-0.5 text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
                              {CATEGORY_LABEL[cost.category]}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                            {formatOriginalCost(cost)}
                          </td>
                          <td className="py-3.5 px-4 tabular-nums font-medium text-[var(--text)] whitespace-nowrap">
                            {formatCurrency(monthlyBrl)}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCost(cost.id, {
                                  active_in_enxuto: !cost.active_in_enxuto,
                                })
                              }
                              aria-label={`Alternar ${cost.name} no cenário Enxuto`}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded border transition cursor-pointer ${
                                cost.active_in_enxuto
                                  ? "bg-[var(--primary)] border-transparent text-[var(--primary-fg)]"
                                  : "bg-[var(--bg-input)] border-[var(--border-strong)] text-transparent"
                              }`}
                            >
                              <Check className="h-3 w-3 stroke-[2.5]" />
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateCost(cost.id, {
                                  active_in_escala: !cost.active_in_escala,
                                })
                              }
                              aria-label={`Alternar ${cost.name} no cenário Escala`}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded border transition cursor-pointer ${
                                cost.active_in_escala
                                  ? "bg-[var(--primary)] border-transparent text-[var(--primary-fg)]"
                                  : "bg-[var(--bg-input)] border-[var(--border-strong)] text-transparent"
                              }`}
                            >
                              <Check className="h-3 w-3 stroke-[2.5]" />
                            </button>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCost(cost);
                                  setModalOpen(true);
                                }}
                                title="Editar custo"
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              {deletingId === cost.id ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteCost(cost.id);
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
                                  onClick={() => setDeletingId(cost.id)}
                                  title="Excluir custo"
                                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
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
              {visibleCosts.map((cost) => {
                const monthlyBrl = getFixedCostMonthlyBRL(
                  cost,
                  previewSettings
                );
                const activeNow = isCostActiveInMode(cost, settings.mode);

                return (
                  <div
                    key={cost.id}
                    className={`crm-surface rounded-xl p-4 space-y-3 ${
                      activeNow ? "" : "opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-display text-xs font-semibold text-[var(--text)] truncate">
                          {cost.name}
                        </h4>
                        <p className="mt-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                          {CATEGORY_LABEL[cost.category]} ·{" "}
                          {formatOriginalCost(cost)}
                        </p>
                        {cost.notes && (
                          <p className="mt-1 text-[12px] leading-[16px] text-[var(--text-muted)] line-clamp-2">
                            {cost.notes}
                          </p>
                        )}
                      </div>
                      <p className="tabular-nums text-sm font-semibold text-[var(--text)] shrink-0">
                        {formatCurrency(monthlyBrl)}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCost(cost.id, {
                              active_in_enxuto: !cost.active_in_enxuto,
                            })
                          }
                          className={`rounded-md border px-2 py-0.5 text-[12px] leading-[16px] font-medium cursor-pointer transition-colors ${
                            cost.active_in_enxuto
                              ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                              : "border-[var(--border)] text-[var(--text-muted)]"
                          }`}
                        >
                          Enxuto
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCost(cost.id, {
                              active_in_escala: !cost.active_in_escala,
                            })
                          }
                          className={`rounded-md border px-2 py-0.5 text-[12px] leading-[16px] font-medium cursor-pointer transition-colors ${
                            cost.active_in_escala
                              ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                              : "border-[var(--border)] text-[var(--text-muted)]"
                          }`}
                        >
                          Escala
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCost(cost);
                            setModalOpen(true);
                          }}
                          aria-label={`Editar ${cost.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {deletingId === cost.id ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await onDeleteCost(cost.id);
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
                            onClick={() => setDeletingId(cost.id)}
                            aria-label={`Excluir ${cost.name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] cursor-pointer"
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

      {/* Fixed Cost Create/Edit Modal */}
      <FixedCostFormModal
        open={modalOpen}
        editingCost={editingCost}
        onClose={() => {
          setModalOpen(false);
          setEditingCost(null);
        }}
        onCreateCost={onCreateCost}
        onUpdateCost={onUpdateCost}
      />
    </div>
  );
}

interface FixedCostFormModalProps {
  open: boolean;
  editingCost: FixedCost | null;
  onClose: () => void;
  onCreateCost: (
    payload: Omit<FixedCost, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdateCost: (id: string, patch: Partial<FixedCost>) => Promise<void>;
}

function FixedCostFormModal({
  open,
  editingCost,
  onClose,
  onCreateCost,
  onUpdateCost,
}: FixedCostFormModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<FixedCostCategory>("ferramentas");
  const [currency, setCurrency] = useState<FixedCostCurrency>("BRL");
  const [originalValue, setOriginalValue] = useState("0");
  const [periodicity, setPeriodicity] =
    useState<FixedCostPeriodicity>("mensal");
  const [factor, setFactor] = useState("1");
  const [activeEnxuto, setActiveEnxuto] = useState(true);
  const [activeEscala, setActiveEscala] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingCost) {
      setName(editingCost.name);
      setCategory(editingCost.category);
      setCurrency(editingCost.currency);
      setOriginalValue(String(editingCost.original_value));
      setPeriodicity(editingCost.periodicity);
      setFactor(String(editingCost.factor));
      setActiveEnxuto(editingCost.active_in_enxuto);
      setActiveEscala(editingCost.active_in_escala);
      setNotes(editingCost.notes ?? "");
    } else {
      setName("");
      setCategory("ferramentas");
      setCurrency("BRL");
      setOriginalValue("");
      setPeriodicity("mensal");
      setFactor("1");
      setActiveEnxuto(true);
      setActiveEscala(true);
      setNotes("");
    }
  }, [open, editingCost]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        currency,
        original_value: Number(originalValue) || 0,
        periodicity,
        factor:
          periodicity === "amortizacao_meses"
            ? Math.max(1, Number(factor) || 12)
            : periodicity === "rateio_pct"
            ? Number(factor) || 0.5
            : 1,
        active_in_enxuto: activeEnxuto,
        active_in_escala: activeEscala,
        notes: notes.trim() || null,
      };

      if (editingCost) {
        await onUpdateCost(editingCost.id, payload);
      } else {
        await onCreateCost(payload);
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
      title={editingCost ? "Editar custo fixo" : "Novo custo fixo"}
      maxWidthClass="max-w-md"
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
            form="fixed-cost-form"
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            {editingCost ? (
              <Save className="h-3.5 w-3.5" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
            <span>{submitting ? "Salvando..." : "Salvar"}</span>
          </motion.button>
        </>
      }
    >
      <form id="fixed-cost-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Nome do custo *
          </label>
          <input
            type="text"
            required
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Cursor Pro, Figma, Contador..."
            className="crm-input w-full rounded-lg px-3 py-2 text-xs"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Categoria
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as FixedCostCategory)
              }
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            >
              {FIXED_COST_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Moeda
            </label>
            <select
              value={currency}
              onChange={(e) =>
                setCurrency(e.target.value as FixedCostCurrency)
              }
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            >
              <option value="BRL">BRL (R$)</option>
              <option value="USD">USD (US$)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Valor original ({currency === "USD" ? "US$" : "R$"}) *
            </label>
            <input
              type="number"
              required
              step="0.01"
              min="0"
              value={originalValue}
              onChange={(e) => setOriginalValue(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Periodicidade
            </label>
            <select
              value={periodicity}
              onChange={(e) => {
                const next = e.target.value as FixedCostPeriodicity;
                setPeriodicity(next);
                if (next === "amortizacao_meses") setFactor("36");
                else if (next === "rateio_pct") setFactor("0.50");
                else setFactor("1");
              }}
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            >
              {FIXED_COST_PERIODICITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(periodicity === "amortizacao_meses" ||
          periodicity === "rateio_pct") && (
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              {periodicity === "amortizacao_meses"
                ? "Meses de amortização (ex: 36)"
                : "Fator de rateio (ex: 0.50 para 50%)"}
            </label>
            <input
              type="number"
              step={periodicity === "rateio_pct" ? "0.05" : "1"}
              min="0.01"
              value={factor}
              onChange={(e) => setFactor(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={activeEnxuto}
              onChange={(e) => setActiveEnxuto(e.target.checked)}
              className="rounded"
            />
            Ativo no Enxuto
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
            <input
              type="checkbox"
              checked={activeEscala}
              onChange={(e) => setActiveEscala(e.target.checked)}
              className="rounded"
            />
            Ativo na Escala
          </label>
        </div>

        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Observação
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Opcional"
            className="crm-input w-full rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </form>
    </ModalShell>
  );
}
