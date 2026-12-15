"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus, RotateCcw, Target, Trash2 } from "lucide-react";
import type {
  FinanceMode,
  FinanceSettings,
  FixedCost,
  RecurringClient,
  ServiceCatalogItem,
} from "@/types/database";
import { computeFinanceMetrics, formatPct } from "@/lib/finance";
import { formatCurrency, formatCurrencyCompact } from "@/lib/format";
import { APPLE_FAST, APPLE_SPRING } from "@/lib/motion";

interface DreSimulatorSectionProps {
  settings: FinanceSettings;
  fixedCosts: FixedCost[];
  services: ServiceCatalogItem[];
  clients: RecurringClient[];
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

  // Real active clients totals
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

  // Simulated slots totals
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
  const feeRate = Math.max(0, Number(settings.default_payment_fee_pct) || 0) / 100;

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

  // Time occupancy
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

  return (
    <div className="space-y-4">
      {/* Header & Scenario Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            DRE Mensal &amp; Simulador de Meta (6 Clientes)
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Combine sua carteira recorrente real com novos slots simulados para
            projetar lucro líquido e ocupação de horas
          </p>
        </div>

        <div className="inline-flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-1 self-start">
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
                className={`relative rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--accent-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dre-mode-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-md bg-[var(--accent-bg)]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time Occupancy & 6-Client Target Bar */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Time Occupancy */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Ocupação de Tempo (Recorrência)
            </span>
            <span
              className="font-mono text-xs font-semibold"
              style={{
                color: isOverloaded
                  ? "var(--status-danger-text)"
                  : occupancyPct >= 80
                  ? "var(--status-warn-text)"
                  : "var(--text-primary)",
              }}
            >
              {occupiedHours}h / {totalBillableHours}h ({occupancyPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${occupancyPct}%` }}
              transition={APPLE_FAST}
              className="h-full rounded-full"
              style={{
                backgroundColor: isOverloaded
                  ? "var(--status-danger-text)"
                  : occupancyPct >= 80
                  ? "var(--status-warn-text)"
                  : "var(--text-primary)",
              }}
            />
          </div>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            {isOverloaded
              ? `${occupiedHours}h de ${totalBillableHours}h — sobrecarga de ${
                  occupiedHours - totalBillableHours
                }h/mês.`
              : `${occupiedHours}h de ${totalBillableHours}h ocupadas — ${freeHours}h livres para vender e criar novos projetos.`}
          </p>
        </div>

        {/* 6-Client Target Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              <Target className="h-3 w-3" />
              Meta de Carteira Ativa
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {totalClientsCount} / 6 clientes ({activeClients.length} reais +{" "}
              {slots.length} simulados)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${targetProgressPct}%` }}
              transition={APPLE_FAST}
              className="h-full rounded-full bg-[var(--text-primary)]"
            />
          </div>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            Meta de pró-labore:{" "}
            <strong className="text-[var(--text-primary)]">
              {formatCurrency(Number(settings.pro_labore_target))}
            </strong>{" "}
            · Recorrência cobre{" "}
            <strong
              style={{
                color:
                  netProfitRecurringOnly >= Number(settings.pro_labore_target)
                    ? "var(--status-ok-text)"
                    : "var(--status-warn-text)",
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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Real Clients + Simulated Slots */}
        <div className="lg:col-span-7 space-y-4">
          {/* Real Clients */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Clientes Reais Ativos
                </h3>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {activeClients.length}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {formatCurrency(realSummary.mrr)}/mês
              </span>
            </div>

            {activeClients.length === 0 ? (
              <p className="px-4 py-6 text-xs text-[var(--text-muted)]">
                Nenhum cliente ativo em Carteira Recorrente ainda. Use os slots
                simulados abaixo para planejar sua meta.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {activeClients.map((client) => {
                  const inferred = inferRealClientEffort(client, services);
                  const hoursVal =
                    realClientHoursOverride[client.id] ?? inferred.monthlyHours;

                  return (
                    <div
                      key={client.id}
                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text-primary)] truncate">
                          {client.client_name}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {client.plan_service}
                        </p>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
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
                            className="w-12 rounded bg-[var(--bg-input)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-right font-mono text-[11px] text-[var(--text-primary)]"
                          />
                          <span>h/m</span>
                        </label>
                        <span className="font-mono font-medium text-[var(--text-primary)] w-24 text-right">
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
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Slots Simulados (Novos Recorrentes)
                </h3>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  {slots.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {totalClientsCount < 6 && (
                  <button
                    type="button"
                    onClick={fillToSixClients}
                    className="rounded-md border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    Completar até 6
                  </button>
                )}
                {slots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSlots([])}
                    title="Limpar simulação"
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={addSlot}
                  disabled={recurringServices.length === 0}
                  className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 px-2.5 py-1 font-display text-[11px] font-semibold text-[var(--accent-fg)] transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Slot</span>
                </motion.button>
              </div>
            </div>

            {slots.length === 0 ? (
              <p className="px-4 py-6 text-xs text-[var(--text-muted)]">
                Adicione slots de serviços recorrentes do cardápio para simular
                a receita e a ocupação de horas.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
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
                      className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                        <span className="font-mono text-[10px] text-[var(--text-muted)] w-5">
                          #{activeClients.length + idx + 1}
                        </span>
                        <select
                          value={slot.serviceId}
                          onChange={(e) =>
                            updateSlot(slot.id, { serviceId: e.target.value })
                          }
                          className="flex-1 rounded-md bg-[var(--bg-input)] border border-[var(--border-hairline)] px-2 py-1 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                        >
                          {recurringServices.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({Number(s.monthly_hours)}h/m)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex rounded border border-[var(--border-hairline)] p-0.5 bg-[var(--bg-input)]">
                          {(["tabela", "piso"] as const).map((tier) => (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => updateSlot(slot.id, { tier })}
                              className={`rounded px-1.5 py-0.5 font-mono text-[10px] capitalize cursor-pointer ${
                                slot.tier === tier
                                  ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] font-semibold"
                                  : "text-[var(--text-muted)]"
                              }`}
                            >
                              {tier}
                            </button>
                          ))}
                        </div>

                        <span className="font-mono text-xs font-medium text-[var(--text-primary)] w-20 text-right">
                          {formatCurrencyCompact(monthlyVal)}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeSlot(slot.id)}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          title="Remover slot"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Monthly New Setups Projection */}
          <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Projeção de Novos Setups / Mês
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Receita avulsa de implantação além da recorrência mensal
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="space-y-0.5">
                <label className="block font-mono text-[10px] text-[var(--text-muted)]">
                  Qtd/mês
                </label>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={newSetupsCount}
                  onChange={(e) => setNewSetupsCount(e.target.value)}
                  className="w-16 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]"
                />
              </div>
              <div className="space-y-0.5">
                <label className="block font-mono text-[10px] text-[var(--text-muted)]">
                  Ticket médio (R$)
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={avgSetupTicket}
                  onChange={(e) => setAvgSetupTicket(e.target.value)}
                  className="w-28 rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-2 py-1 font-mono text-xs text-[var(--text-primary)]"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right: DRE Mensal Simplificado */}
        <section className="lg:col-span-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  DRE Mensal Simplificado
                </h3>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Cenário {settings.mode === "enxuto" ? "Enxuto" : "Escala"} ·
                  Taxa receb. {formatPct(settings.default_payment_fee_pct)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  (+) MRR Real ({activeClients.length}{" "}
                  {activeClients.length === 1 ? "cliente" : "clientes"})
                </span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {formatCurrency(realSummary.mrr)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  (+) MRR Simulado ({slots.length}{" "}
                  {slots.length === 1 ? "slot" : "slots"})
                </span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {formatCurrency(simSummary.mrr)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                <span className="text-[var(--text-secondary)]">
                  (+) Novos Setups ({Number(newSetupsCount) || 0}×{" "}
                  {formatCurrencyCompact(Number(avgSetupTicket) || 0)})
                </span>
                <span className="font-mono font-medium text-[var(--text-primary)]">
                  {formatCurrency(setupsProjectedRevenue)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  (-) Custo Fixo Operacional
                </span>
                <span
                  className="font-mono"
                  style={{ color: "var(--status-danger-text)" }}
                >
                  - {formatCurrency(metrics.monthlyFixedTotal)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  (-) Custos Extras dos Clientes
                </span>
                <span
                  className="font-mono"
                  style={{ color: "var(--status-danger-text)" }}
                >
                  - {formatCurrency(totalExtraCosts)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  (-) Taxa de Recebimento ({formatPct(settings.default_payment_fee_pct)})
                </span>
                <span
                  className="font-mono"
                  style={{ color: "var(--status-danger-text)" }}
                >
                  - {formatCurrency(paymentFeeWithSetups)}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Results */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <div className="rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3 flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  (=) Lucro Líquido — Só Recorrência
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Sem depender de vender novos sites no mês
                </p>
              </div>
              <span
                className="font-mono text-base font-bold shrink-0"
                style={{
                  color:
                    netProfitRecurringOnly >= Number(settings.pro_labore_target)
                      ? "var(--status-ok-text)"
                      : netProfitRecurringOnly < 0
                      ? "var(--status-danger-text)"
                      : "var(--text-primary)",
                }}
              >
                {formatCurrency(netProfitRecurringOnly)}
              </span>
            </div>

            <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface-elevated)] p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  (=) Lucro Líquido Total (c/ Setups)
                </p>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Disponível para pró-labore + caixa da empresa
                </p>
              </div>
              <span
                className="font-mono text-xl font-bold shrink-0"
                style={{
                  color:
                    netProfitWithSetups >= 0
                      ? "var(--status-ok-text)"
                      : "var(--status-danger-text)",
                }}
              >
                {formatCurrency(netProfitWithSetups)}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
