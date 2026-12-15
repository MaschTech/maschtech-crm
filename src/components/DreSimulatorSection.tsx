"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, Repeat, RotateCcw, Scale, Target, Trash2 } from "lucide-react";
import type {
  AccountEntry,
  FinanceMode,
  FinanceSettings,
  FixedCost,
  RecurringClient,
  ServiceCatalogItem,
} from "@/types/database";
import { computeFinanceMetrics, formatPct } from "@/lib/finance";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatMonthYearBR,
  getCurrentYearMonth,
} from "@/lib/format";
import { APPLE_FAST, APPLE_SPRING } from "@/lib/motion";
import { Badge } from "./ui/Badge";
import { EmptyState } from "./ui/EmptyState";
import { MiniFlowChart } from "./MiniFlowChart";

interface DreSimulatorSectionProps {
  settings: FinanceSettings;
  fixedCosts: FixedCost[];
  services: ServiceCatalogItem[];
  clients: RecurringClient[];
  accounts?: AccountEntry[];
  onSaveSettings: (patch: Partial<FinanceSettings>) => Promise<void>;
}

interface SimulatedSlot {
  id: string;
  serviceId: string;
  tier: "tabela" | "piso";
}

function inferRealClientEffort(
  client: RecurringClient,
  services: ServiceCatalogItem[]
): { monthlyHours: number; extraCost: number } {
  const planLower = client.plan_service.toLowerCase();
  const matched = services.find((s) => {
    const sLower = s.name.toLowerCase();
    return (
      planLower.includes(sLower) ||
      sLower.includes(planLower) ||
      (planLower.includes("combo") && sLower.includes("combo")) ||
      (planLower.includes("sistema") && sLower.includes("sistema")) ||
      (planLower.includes("instagram") && sLower.includes("instagram")) ||
      (planLower.includes("captação") && sLower.includes("captação"))
    );
  });

  if (matched) {
    return {
      monthlyHours: Number(matched.monthly_hours) || 2,
      extraCost: Number(matched.extra_monthly_cost) || 0,
    };
  }
  return { monthlyHours: 2, extraCost: 10 };
}

export function DreSimulatorSection({
  settings,
  fixedCosts,
  services,
  clients,
  accounts = [],
  onSaveSettings,
}: DreSimulatorSectionProps) {
  const recurringServices = useMemo(
    () =>
      services.filter(
        (s) => s.active && Number(s.table_monthly_price || 0) > 0
      ),
    [services]
  );

  const activeClients = useMemo(
    () => clients.filter((c) => c.active),
    [clients]
  );

  const defaultRecurringServiceId =
    recurringServices.find((s) => s.name.toLowerCase().includes("combo"))?.id ??
    recurringServices[0]?.id ??
    "";

  const [slots, setSlots] = useState<SimulatedSlot[]>(() => {
    const missingToSix = Math.max(0, 6 - activeClients.length);
    if (!defaultRecurringServiceId || missingToSix === 0) return [];
    return Array.from({ length: Math.min(missingToSix, 4) }, (_, idx) => ({
      id: `sim-init-${idx}`,
      serviceId: defaultRecurringServiceId,
      tier: "tabela" as const,
    }));
  });

  const [newSetupsCount, setNewSetupsCount] = useState("1");
  const [avgSetupTicket, setAvgSetupTicket] = useState("1690");
  const [realClientHoursOverride, setRealClientHoursOverride] = useState<
    Record<string, number>
  >({});

  const metrics = useMemo(
    () => computeFinanceMetrics(settings, fixedCosts),
    [settings, fixedCosts]
  );

  const realSummary = useMemo(() => {
    let mrr = 0;
    let hours = 0;
    let extraCosts = 0;

    for (const c of activeClients) {
      mrr += Number(c.monthly_value || 0);
      const inferred = inferRealClientEffort(c, services);
      hours +=
        realClientHoursOverride[c.id] !== undefined
          ? realClientHoursOverride[c.id]
          : inferred.monthlyHours;
      extraCosts += inferred.extraCost;
    }
    return { mrr, hours, extraCosts };
  }, [activeClients, services, realClientHoursOverride]);

  const simSummary = useMemo(() => {
    let mrr = 0;
    let hours = 0;
    let extraCosts = 0;

    for (const slot of slots) {
      const svc = services.find((s) => s.id === slot.serviceId);
      if (!svc) continue;
      mrr +=
        slot.tier === "piso"
          ? Number(svc.floor_monthly_price || 0)
          : Number(svc.table_monthly_price || 0);
      hours += Number(svc.monthly_hours || 0);
      extraCosts += Number(svc.extra_monthly_cost || 0);
    }
    return { mrr, hours, extraCosts };
  }, [slots, services]);

  const totalClientsCount = activeClients.length + slots.length;
  const totalMrr = realSummary.mrr + simSummary.mrr;
  const setupsProjectedRevenue =
    Math.max(0, Number(newSetupsCount) || 0) *
    Math.max(0, Number(avgSetupTicket) || 0);
  const totalGrossWithSetups = totalMrr + setupsProjectedRevenue;

  const totalExtraCosts = realSummary.extraCosts + simSummary.extraCosts;
  const feeRate =
    Math.max(0, Number(settings.default_payment_fee_pct) || 0) / 100;

  const paymentFeeRecurringOnly = totalMrr * feeRate;
  const paymentFeeWithSetups = totalGrossWithSetups * feeRate;

  const netProfitRecurringOnly =
    totalMrr -
    metrics.monthlyFixedTotal -
    totalExtraCosts -
    paymentFeeRecurringOnly;

  const netProfitWithSetups =
    totalGrossWithSetups -
    metrics.monthlyFixedTotal -
    totalExtraCosts -
    paymentFeeWithSetups;

  const totalBillableHours = Math.round(metrics.billableHoursPerMonth);
  const occupiedHours = Math.round(realSummary.hours + simSummary.hours);
  const freeHours = Math.max(0, totalBillableHours - occupiedHours);
  const occupancyPct =
    totalBillableHours > 0
      ? Math.min(100, Math.round((occupiedHours / totalBillableHours) * 100))
      : 0;
  const isOverloaded = occupiedHours > totalBillableHours;

  function addSlot() {
    if (!defaultRecurringServiceId) return;
    setSlots((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        serviceId: defaultRecurringServiceId,
        tier: "tabela",
      },
    ]);
  }

  function fillToSixClients() {
    if (!defaultRecurringServiceId) return;
    const needed = Math.max(0, 6 - (activeClients.length + slots.length));
    if (needed === 0) return;
    setSlots((prev) => [
      ...prev,
      ...Array.from({ length: needed }, (_, i) => ({
        id: `${Date.now()}-${i}-${Math.random()}`,
        serviceId: defaultRecurringServiceId,
        tier: "tabela" as const,
      })),
    ]);
  }

  function updateSlot(id: string, patch: Partial<SimulatedSlot>) {
    setSlots((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  }

  function removeSlot(id: string) {
    setSlots((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleSwitchMode(nextMode: FinanceMode) {
    if (nextMode === settings.mode) return;
    await onSaveSettings({ mode: nextMode });
  }

  const targetProgressPct = Math.min(
    100,
    Math.round((totalClientsCount / 6) * 100)
  );

  // Realizado do mês atual a partir de Contas do mês
  const currentYm = getCurrentYearMonth();
  const realizedMonth = useMemo(() => {
    const monthAccs = accounts.filter(
      (a) => a.reference_month === currentYm || a.due_date.startsWith(currentYm)
    );
    const revenueReceived = monthAccs
      .filter((a) => a.type === "receber" && a.status === "pago")
      .reduce((s, a) => s + Number(a.amount || 0), 0);
    const costsPaid = monthAccs
      .filter((a) => a.type === "pagar" && a.status === "pago")
      .reduce((s, a) => s + Number(a.amount || 0), 0);
    const hasData = revenueReceived > 0 || costsPaid > 0;
    return {
      revenueReceived,
      costsPaid,
      netRealized: revenueReceived - costsPaid,
      hasData,
    };
  }, [accounts, currentYm]);

  // Ponto de equilíbrio (Custo fixo + Pró-labore)
  const breakEvenOperational = metrics.monthlyFixedTotal;
  const breakEvenWithProLabore =
    metrics.monthlyFixedTotal + Number(settings.pro_labore_target || 0);
  const gapToBreakEven = Math.max(0, breakEvenWithProLabore - realSummary.mrr);

  return (
    <div className="space-y-5">
      {/* Header & Scenario Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[var(--text)]">
            DRE Mensal &amp; Simulador de Meta (6 Clientes)
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Combine sua carteira recorrente real com novos slots simulados para
            projetar lucro líquido e ocupação de horas
          </p>
        </div>

        <div className="w-full sm:w-auto grid grid-cols-2 sm:inline-flex items-center rounded-lg bg-[var(--surface)] border border-[var(--border)] p-1 shrink-0">
          {(
            [
              { id: "enxuto", label: "Enxuto" },
              { id: "escala", label: "Escala (6+)" },
            ] as const
          ).map((item) => {
            const active = settings.mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchMode(item.id)}
                className={`relative rounded-md px-3 py-1.5 text-xs font-medium text-center transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--primary-fg)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dre-mode-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-md bg-[var(--primary)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Realizado do Mês (Contas) vs Ponto de Equilíbrio */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Bloco Realizado */}
        <div className="crm-surface rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="type-card-title text-[var(--text)]">
                Caixa realizado · {formatMonthYearBR(currentYm)}
              </h3>
              <Badge tone={realizedMonth.hasData ? "success" : "neutral"}>
                {realizedMonth.hasData ? "Realizado" : "Sem baixas no mês"}
              </Badge>
            </div>
            <Link
              href="/contas"
              className="type-label text-[var(--primary)] hover:underline"
            >
              Ver Contas
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3">
              <p className="type-label text-[var(--text-muted)]">Recebido</p>
              <p
                className="mt-1 tabular-nums type-card-title"
                style={{ color: "var(--success-soft-text)" }}
              >
                {formatCurrencyCompact(realizedMonth.revenueReceived)}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3">
              <p className="type-label text-[var(--text-muted)]">Pago</p>
              <p
                className="mt-1 tabular-nums type-card-title"
                style={{ color: "var(--danger-soft-text)" }}
              >
                {formatCurrencyCompact(realizedMonth.costsPaid)}
              </p>
            </div>
            <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3">
              <p className="type-label text-[var(--text-muted)]">Saldo</p>
              <p
                className="mt-1 tabular-nums type-card-title"
                style={{
                  color:
                    realizedMonth.netRealized >= 0
                      ? "var(--success-soft-text)"
                      : "var(--danger-soft-text)",
                }}
              >
                {formatCurrencyCompact(realizedMonth.netRealized)}
              </p>
            </div>
          </div>

          <p className="type-label text-[var(--text-muted)]">
            {realizedMonth.hasData
              ? "Calculado a partir das contas marcadas como recebidas/pagas neste mês."
              : "Assim que marcar mensalidades ou despesas como pagas em Contas do mês, os números realizados aparecem aqui."}
          </p>
        </div>

        {/* Bloco Ponto de Equilíbrio */}
        <div className="crm-surface rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[var(--primary)]" />
              <h3 className="type-card-title text-[var(--text)]">
                Ponto de equilíbrio
              </h3>
            </div>
            <Badge tone="info">Projetado</Badge>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3">
              <p className="type-label text-[var(--text-muted)]">
                Equilíbrio operacional
              </p>
              <p className="mt-1 tabular-nums type-card-title text-[var(--text)]">
                {formatCurrency(breakEvenOperational)}
              </p>
              <p className="type-label text-[var(--text-muted)]">
                Cobre custos fixos
              </p>
            </div>
            <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3">
              <p className="type-label text-[var(--text-muted)]">
                Equilíbrio + pró-labore
              </p>
              <p className="mt-1 tabular-nums type-card-title text-[var(--text)]">
                {formatCurrency(breakEvenWithProLabore)}
              </p>
              <p className="type-label text-[var(--text-muted)]">
                {gapToBreakEven === 0
                  ? "MRR atual já cobre a meta"
                  : `Faltam ${formatCurrencyCompact(gapToBreakEven)} de MRR`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Time Occupancy & 6-Client Target Bar */}
      <section className="crm-surface rounded-xl p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Time Occupancy */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              Ocupação de Tempo (Recorrência)
            </span>
            <span
              className="tabular-nums text-xs font-semibold"
              style={{
                color: isOverloaded
                  ? "var(--danger-soft-text)"
                  : occupancyPct >= 80
                  ? "var(--warning-soft-text)"
                  : "var(--text)",
              }}
            >
              {occupiedHours}h / {totalBillableHours}h ({occupancyPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${occupancyPct}%` }}
              transition={APPLE_FAST}
              className="h-full rounded-full"
              style={{
                backgroundColor: isOverloaded
                  ? "var(--danger-soft-text)"
                  : occupancyPct >= 80
                  ? "var(--warning-soft-text)"
                  : "var(--text)",
              }}
            />
          </div>
          <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] leading-relaxed">
            {isOverloaded
              ? `${occupiedHours}h de ${totalBillableHours}h — sobrecarga de ${
                  occupiedHours - totalBillableHours
                }h/mês.`
              : `${occupiedHours}h de ${totalBillableHours}h ocupadas — ${freeHours}h livres para vender e criar novos projetos.`}
          </p>
        </div>

        {/* 6-Client Target Progress */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
              <Target className="h-3 w-3" />
              Meta de Carteira Ativa
            </span>
            <span className="tabular-nums text-xs font-semibold text-[var(--text)]">
              {totalClientsCount} / 6 clientes ({activeClients.length} reais +{" "}
              {slots.length} simulados)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${targetProgressPct}%` }}
              transition={APPLE_FAST}
              className="h-full rounded-full bg-[var(--text)]"
            />
          </div>
          <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] leading-relaxed">
            Meta de pró-labore:{" "}
            <strong className="text-[var(--text)]">
              {formatCurrency(Number(settings.pro_labore_target))}
            </strong>{" "}
            · Recorrência cobre{" "}
            <strong
              style={{
                color:
                  netProfitRecurringOnly >= Number(settings.pro_labore_target)
                    ? "var(--success-soft-text)"
                    : "var(--warning-soft-text)",
              }}
            >
              {formatPct(
                Number(settings.pro_labore_target) > 0
                  ? (Math.max(0, netProfitRecurringOnly) /
                      Number(settings.pro_labore_target)) *
                      100
                  : 100,
                0
              )}
            </strong>{" "}
            da meta.
          </p>
        </div>
      </section>

      {/* Main Split: Left (Real + Simulated Slots) | Right (DRE Simplificado) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Real Clients + Simulated Slots */}
        <div className="lg:col-span-7 space-y-4">
          {/* Real Clients */}
          <section className="crm-surface rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xs font-bold text-[var(--text)]">
                  Clientes Reais Ativos
                </h3>
                <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  {activeClients.length}
                </span>
              </div>
              <span className="tabular-nums text-xs font-semibold text-[var(--text)]">
                {formatCurrency(realSummary.mrr)}/mês
              </span>
            </div>

            {activeClients.length === 0 ? (
              <EmptyState
                compact
                icon={Repeat}
                title="Sem clientes ativos na carteira"
                description="Use os slots simulados abaixo para planejar sua meta de 6 clientes."
              />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {activeClients.map((client) => {
                  const inferred = inferRealClientEffort(client, services);
                  const hoursVal =
                    realClientHoursOverride[client.id] ?? inferred.monthlyHours;

                  return (
                    <div
                      key={client.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text)] truncate">
                          {client.client_name}
                        </p>
                        <p className="text-[12px] leading-[16px] text-[var(--text-muted)] truncate">
                          {client.plan_service}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <label className="inline-flex items-center gap-1.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={hoursVal}
                            onChange={(e) =>
                              setRealClientHoursOverride((prev) => ({
                                ...prev,
                                [client.id]: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              }))
                            }
                            className="crm-input w-14 rounded-md px-2 py-1 text-right tabular-nums text-[12px] leading-[16px]"
                          />
                          <span>h/m</span>
                        </label>
                        <span className="tabular-nums font-medium text-[var(--text)] sm:w-24 text-right">
                          {formatCurrency(Number(client.monthly_value || 0))}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Simulated Slots */}
          <section className="crm-surface rounded-xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xs font-bold text-[var(--text)]">
                  Slots Simulados
                </h3>
                <span className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  {slots.length}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {totalClientsCount < 6 && (
                  <button
                    type="button"
                    onClick={fillToSixClients}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-muted)] px-2.5 py-1 text-[12px] leading-[16px] font-medium text-[var(--text)] transition-colors cursor-pointer"
                  >
                    Completar até 6
                  </button>
                )}
                {slots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSlots([])}
                    title="Limpar simulação"
                    aria-label="Limpar simulação"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={addSlot}
                  disabled={recurringServices.length === 0}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-40 px-2.5 py-1 font-display text-[12px] leading-[16px] font-semibold text-[var(--primary-fg)] transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Slot</span>
                </motion.button>
              </div>
            </div>

            {slots.length === 0 ? (
              <EmptyState
                compact
                icon={Target}
                title="Nenhum slot simulado"
                description="Adicione slots de serviços recorrentes do cardápio para projetar receita e ocupação."
              />
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {slots.map((slot, idx) => {
                  const svc = services.find((s) => s.id === slot.serviceId);
                  const monthlyVal = svc
                    ? slot.tier === "piso"
                      ? Number(svc.floor_monthly_price)
                      : Number(svc.table_monthly_price)
                    : 0;

                  return (
                    <div
                      key={slot.id}
                      className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)] w-6 shrink-0">
                          #{activeClients.length + idx + 1}
                        </span>
                        <select
                          value={slot.serviceId}
                          onChange={(e) =>
                            updateSlot(slot.id, { serviceId: e.target.value })
                          }
                          className="crm-input flex-1 min-w-0 rounded-lg px-2.5 py-1.5 text-xs"
                        >
                          {recurringServices.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({Number(s.monthly_hours)}h/m)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-8 sm:pl-0 shrink-0">
                        <div className="inline-flex rounded-md border border-[var(--border)] p-0.5 bg-[var(--bg-input)]">
                          {(["tabela", "piso"] as const).map((tier) => (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => updateSlot(slot.id, { tier })}
                              className={`rounded px-2 py-0.5 tabular-nums text-[12px] leading-[16px] capitalize cursor-pointer transition-colors ${
                                slot.tier === tier
                                  ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
                              }`}
                            >
                              {tier}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="tabular-nums text-xs font-medium text-[var(--text)] w-20 text-right">
                            {formatCurrencyCompact(monthlyVal)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeSlot(slot.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
                            title="Remover slot"
                            aria-label="Remover slot"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Monthly New Setups Projection */}
          <section className="crm-surface rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xs font-bold text-[var(--text)]">
                Projeção de Novos Setups / Mês
              </h3>
              <p className="mt-0.5 text-[12px] leading-[16px] text-[var(--text-muted)]">
                Receita avulsa de implantação além da recorrência mensal
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex items-end gap-2.5 w-full sm:w-auto shrink-0">
              <div className="space-y-1">
                <label className="block tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  Qtd/mês
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={newSetupsCount}
                  onChange={(e) => setNewSetupsCount(e.target.value)}
                  className="crm-input w-full sm:w-16 rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  Ticket médio (R$)
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={avgSetupTicket}
                  onChange={(e) => setAvgSetupTicket(e.target.value)}
                  className="crm-input w-full sm:w-28 rounded-lg px-2.5 py-1.5 tabular-nums text-xs"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: DRE Mensal Simplificado */}
        <section className="lg:col-span-5 crm-surface rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text)]">
                  DRE Mensal Simplificado
                </h3>
                <p className="mt-0.5 tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  Cenário {settings.mode === "enxuto" ? "Enxuto" : "Escala"} ·
                  Taxa receb. {formatPct(settings.default_payment_fee_pct)}
                </p>
              </div>
              <Badge tone="info">Projetado</Badge>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">
                  (+) MRR Real ({activeClients.length}{" "}
                  {activeClients.length === 1 ? "cliente" : "clientes"})
                </span>
                <span className="tabular-nums font-medium text-[var(--text)] shrink-0">
                  {formatCurrency(realSummary.mrr)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">
                  (+) MRR Simulado ({slots.length}{" "}
                  {slots.length === 1 ? "slot" : "slots"})
                </span>
                <span className="tabular-nums font-medium text-[var(--text)] shrink-0">
                  {formatCurrency(simSummary.mrr)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
                <span className="text-[var(--text-muted)]">
                  (+) Novos Setups ({Number(newSetupsCount) || 0}×{" "}
                  {formatCurrencyCompact(Number(avgSetupTicket) || 0)})
                </span>
                <span className="tabular-nums font-medium text-[var(--text)] shrink-0">
                  {formatCurrency(setupsProjectedRevenue)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">
                  (-) Custo Fixo Operacional
                </span>
                <span
                  className="tabular-nums shrink-0"
                  style={{ color: "var(--danger-soft-text)" }}
                >
                  - {formatCurrency(metrics.monthlyFixedTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">
                  (-) Custos Extras dos Clientes
                </span>
                <span
                  className="tabular-nums shrink-0"
                  style={{ color: "var(--danger-soft-text)" }}
                >
                  - {formatCurrency(totalExtraCosts)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-muted)]">
                  (-) Taxa de Recebimento (
                  {formatPct(settings.default_payment_fee_pct)})
                </span>
                <span
                  className="tabular-nums shrink-0"
                  style={{ color: "var(--danger-soft-text)" }}
                >
                  - {formatCurrency(paymentFeeWithSetups)}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Results */}
          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <div className="rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  (=) Lucro Líquido — Só Recorrência
                </p>
                <p className="text-[12px] leading-[16px] text-[var(--text-muted)] mt-0.5">
                  Sem depender de vender novos sites no mês
                </p>
              </div>
              <span
                className="tabular-nums text-base font-bold shrink-0"
                style={{
                  color:
                    netProfitRecurringOnly >= Number(settings.pro_labore_target)
                      ? "var(--success-soft-text)"
                      : netProfitRecurringOnly < 0
                      ? "var(--danger-soft-text)"
                      : "var(--text)",
                }}
              >
                {formatCurrency(netProfitRecurringOnly)}
              </span>
            </div>

            <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="tabular-nums text-[12px] leading-[16px] text-[var(--text-muted)]">
                  (=) Lucro Líquido Total (c/ Setups)
                </p>
                <p className="text-[12px] leading-[16px] text-[var(--text-muted)] mt-0.5">
                  Disponível para pró-labore + caixa da empresa
                </p>
              </div>
              <span
                className="tabular-nums text-xl font-bold shrink-0"
                style={{
                  color:
                    netProfitWithSetups >= 0
                      ? "var(--success-soft-text)"
                      : "var(--danger-soft-text)",
                }}
              >
                {formatCurrency(netProfitWithSetups)}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Evolução de 6 meses: Receita recebida × Custos pagos & MRR */}
      <MiniFlowChart
        accounts={accounts}
        clients={clients}
        financeSettings={settings}
        fixedCosts={fixedCosts}
        mode="realizado_mrr"
        title="Evolução de 6 meses: Receita × Custos & MRR"
      />
    </div>
  );
}
