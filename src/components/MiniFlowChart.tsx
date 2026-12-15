"use client";

import { useMemo } from "react";
import type {
  AccountEntry,
  FinanceSettings,
  FixedCost,
  RecurringClient,
} from "@/types/database";
import { computeFinanceMetrics } from "@/lib/finance";
import {
  formatCurrency,
  formatCurrencyCompact,
  formatMonthShortBR,
  getCurrentYearMonth,
  shiftYearMonth,
} from "@/lib/format";
import { Badge } from "./ui/Badge";

interface MiniFlowChartProps {
  accounts: AccountEntry[];
  clients: RecurringClient[];
  financeSettings: FinanceSettings;
  fixedCosts: FixedCost[];
  mode?: "realizado_mrr" | "previsto_realizado";
  centerMonth?: string;
  title?: string;
  subtitle?: string;
}

interface MonthBucket {
  ym: string;
  label: string;
  revenuePaid: number;
  revenuePlanned: number;
  costPaid: number;
  costPlanned: number;
  mrr: number;
  hasRealized: boolean;
}

export function MiniFlowChart({
  accounts,
  clients,
  financeSettings,
  fixedCosts,
  mode = "realizado_mrr",
  centerMonth,
  title,
  subtitle,
}: MiniFlowChartProps) {
  const currentYm = centerMonth || getCurrentYearMonth();

  const buckets = useMemo<MonthBucket[]>(() => {
    const metrics = computeFinanceMetrics(financeSettings, fixedCosts);
    const activeClients = clients.filter(
      (c) =>
        c.active && c.plan_status !== "cancelado" && c.plan_status !== "pausado"
    );
    const currentMrr = activeClients.reduce(
      (sum, c) => sum + Number(c.monthly_value || 0),
      0
    );

    const offsets =
      mode === "previsto_realizado" ? [-3, -2, -1, 0, 1, 2] : [-5, -4, -3, -2, -1, 0];

    return offsets.map((offset) => {
      const ym = shiftYearMonth(currentYm, offset);
      const monthAccs = accounts.filter(
        (a) => a.reference_month === ym || a.due_date.startsWith(ym)
      );

      const revenuePaid = monthAccs
        .filter((a) => a.type === "receber" && a.status === "pago")
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const revenuePlanned = monthAccs
        .filter((a) => a.type === "receber")
        .reduce((s, a) => s + Number(a.amount || 0), 0);

      const costPaid = monthAccs
        .filter((a) => a.type === "pagar" && a.status === "pago")
        .reduce((s, a) => s + Number(a.amount || 0), 0);
      const costPlanned = monthAccs
        .filter((a) => a.type === "pagar")
        .reduce((s, a) => s + Number(a.amount || 0), 0);

      const mrrFromAccounts = monthAccs
        .filter(
          (a) =>
            a.type === "receber" &&
            (a.recurring_id !== null ||
              a.category.toLowerCase().includes("mensalidade"))
        )
        .reduce((s, a) => s + Number(a.amount || 0), 0);

      // Estima MRR ativo para o mês (baseado em start_date dos clientes quando disponível)
      const activeAtMonth = activeClients
        .filter((c) => {
          const startedYm = (c.start_date || c.created_at || "").slice(0, 7);
          return !startedYm || startedYm <= ym;
        })
        .reduce((s, c) => s + Number(c.monthly_value || 0), 0);

      const hasRealized = revenuePaid > 0 || costPaid > 0;
      const effectiveMrr =
        mrrFromAccounts > 0
          ? mrrFromAccounts
          : activeAtMonth > 0
          ? activeAtMonth
          : offset === 0
          ? currentMrr
          : 0;

      // Para meses futuros ou sem contas geradas no modo previsto_realizado, projeta a partir do MRR + custo fixo
      const plannedRevFallback =
        revenuePlanned > 0 ? revenuePlanned : offset >= 0 ? currentMrr : 0;
      const plannedCostFallback =
        costPlanned > 0
          ? costPlanned
          : offset >= 0
          ? metrics.monthlyFixedTotal
          : 0;

      return {
        ym,
        label: formatMonthShortBR(ym),
        revenuePaid,
        revenuePlanned: plannedRevFallback,
        costPaid,
        costPlanned: plannedCostFallback,
        mrr: effectiveMrr,
        hasRealized,
      };
    });
  }, [accounts, clients, financeSettings, fixedCosts, mode, currentYm]);

  const maxVal = useMemo(() => {
    const vals = buckets.flatMap((b) =>
      mode === "previsto_realizado"
        ? [b.revenuePlanned, b.revenuePaid, b.costPlanned, b.costPaid]
        : [b.revenuePaid, b.costPaid, b.mrr]
    );
    const max = Math.max(...vals, 100);
    return Math.ceil(max / 500) * 500;
  }, [buckets, mode]);

  const anyRealized = buckets.some((b) => b.hasRealized);

  // Dimensões SVG responsivas (viewBox)
  const svgW = 600;
  const svgH = 180;
  const padLeft = 14;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;
  const groupW = plotW / buckets.length;

  const yFor = (val: number) =>
    padTop + plotH - (Math.max(0, val) / maxVal) * plotH;

  const mrrPoints = buckets
    .map((b, i) => {
      const cx = padLeft + groupW * i + groupW / 2;
      const cy = yFor(b.mrr);
      return `${cx.toFixed(1)},${cy.toFixed(1)}`;
    })
    .join(" ");

  return (
    <section className="crm-surface rounded-xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="type-card-title text-[var(--text)]">
              {title ??
                (mode === "previsto_realizado"
                  ? "Fluxo de 6 meses (Previsto × Realizado)"
                  : "Últimos 6 meses: Receita × Custos & MRR")}
            </h2>
            <Badge tone={anyRealized ? "success" : "info"}>
              {anyRealized ? "Dados realizados" : "Projetado (sem baixas)"}
            </Badge>
          </div>
          <p className="mt-0.5 type-label text-[var(--text-muted)]">
            {subtitle ??
              (mode === "previsto_realizado"
                ? "Barras claras = previsto · Barras sólidas = recebido/pago no mês"
                : "Receita recebida e custos pagos a partir de Contas do mês + curva de MRR")}
          </p>
        </div>

        {/* Legenda acessível */}
        <div className="flex flex-wrap items-center gap-3 type-label text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: "var(--success)" }}
            />
            {mode === "previsto_realizado" ? "Recebido" : "Receita recebida"}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: "var(--danger)" }}
            />
            {mode === "previsto_realizado" ? "Pago" : "Custos pagos"}
          </span>
          {mode === "realizado_mrr" ? (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: "var(--primary)" }}
              />
              MRR
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm opacity-35"
                style={{ backgroundColor: "var(--text-muted)" }}
              />
              Previsto
            </span>
          )}
        </div>
      </div>

      {/* Gráfico SVG leve */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="img"
          aria-label={title ?? "Gráfico financeiro dos últimos 6 meses"}
          className="w-full min-w-[440px] h-auto block"
        >
          {/* Linhas de grade horizontais */}
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + plotH * (1 - ratio);
            return (
              <line
                key={ratio}
                x1={padLeft}
                x2={svgW - padRight}
                y1={y}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray={ratio === 0 ? undefined : "3 3"}
              />
            );
          })}

          {/* Barras por mês */}
          {buckets.map((b, idx) => {
            const gx = padLeft + groupW * idx;
            const center = gx + groupW / 2;
            const barW = Math.min(20, groupW * 0.22);
            const gap = 4;

            const revH = (Math.max(0, b.revenuePaid) / maxVal) * plotH;
            const costH = (Math.max(0, b.costPaid) / maxVal) * plotH;
            const revPlanH = (Math.max(0, b.revenuePlanned) / maxVal) * plotH;
            const costPlanH = (Math.max(0, b.costPlanned) / maxVal) * plotH;

            const isCurrent = b.ym === currentYm;

            return (
              <g key={b.ym}>
                {isCurrent && (
                  <rect
                    x={gx + 4}
                    y={padTop - 4}
                    width={groupW - 8}
                    height={plotH + 6}
                    rx="6"
                    fill="var(--surface-muted)"
                    opacity="0.6"
                  />
                )}

                {mode === "previsto_realizado" && (
                  <>
                    {/* Barras previstas (fundo translúcido) */}
                    <rect
                      x={center - barW - gap / 2}
                      y={padTop + plotH - revPlanH}
                      width={barW}
                      height={Math.max(0, revPlanH)}
                      rx="3"
                      fill="var(--success)"
                      opacity="0.22"
                    >
                      <title>{`${b.label} · Receita prevista: ${formatCurrency(
                        b.revenuePlanned
                      )}`}</title>
                    </rect>
                    <rect
                      x={center + gap / 2}
                      y={padTop + plotH - costPlanH}
                      width={barW}
                      height={Math.max(0, costPlanH)}
                      rx="3"
                      fill="var(--danger)"
                      opacity="0.22"
                    >
                      <title>{`${b.label} · Custo previsto: ${formatCurrency(
                        b.costPlanned
                      )}`}</title>
                    </rect>
                  </>
                )}

                {/* Receita recebida */}
                <rect
                  x={center - barW - gap / 2}
                  y={padTop + plotH - revH}
                  width={barW}
                  height={Math.max(0, revH)}
                  rx="3"
                  fill="var(--success)"
                >
                  <title>{`${b.label} · Receita recebida: ${formatCurrency(
                    b.revenuePaid
                  )}`}</title>
                </rect>

                {/* Custos pagos */}
                <rect
                  x={center + gap / 2}
                  y={padTop + plotH - costH}
                  width={barW}
                  height={Math.max(0, costH)}
                  rx="3"
                  fill="var(--danger)"
                >
                  <title>{`${b.label} · Custos pagos: ${formatCurrency(
                    b.costPaid
                  )}`}</title>
                </rect>

                {/* Rótulo do mês */}
                <text
                  x={center}
                  y={svgH - 6}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={isCurrent ? "600" : "500"}
                  fill={isCurrent ? "var(--text)" : "var(--text-muted)"}
                >
                  {b.label}
                </text>
              </g>
            );
          })}

          {/* Curva de evolução do MRR */}
          {mode === "realizado_mrr" && (
            <g>
              <polyline
                fill="none"
                stroke="var(--primary)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={mrrPoints}
              />
              {buckets.map((b, idx) => {
                const cx = padLeft + groupW * idx + groupW / 2;
                const cy = yFor(b.mrr);
                return (
                  <circle
                    key={`mrr-${b.ym}`}
                    cx={cx}
                    cy={cy}
                    r="4"
                    fill="var(--surface)"
                    stroke="var(--primary)"
                    strokeWidth="2.2"
                  >
                    <title>{`${b.label} · MRR: ${formatCurrency(b.mrr)}`}</title>
                  </circle>
                );
              })}
            </g>
          )}
        </svg>
      </div>

      {/* Resumo tabular compacto dos 6 meses */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-[var(--border)]">
        {buckets.map((b) => {
          const net =
            mode === "previsto_realizado"
              ? b.revenuePlanned - b.costPlanned
              : b.revenuePaid - b.costPaid;
          const isCurrent = b.ym === currentYm;
          return (
            <div
              key={`sum-${b.ym}`}
              className={`rounded-lg px-2.5 py-2 border ${
                isCurrent
                  ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                  : "border-[var(--border)] bg-[var(--surface-muted)]"
              }`}
            >
              <p className="type-label text-[var(--text-muted)] font-semibold">
                {b.label}
              </p>
              <p className="mt-0.5 tabular-nums type-label text-[var(--text)]">
                +{formatCurrencyCompact(b.revenuePaid)}
              </p>
              <p className="tabular-nums type-label text-[var(--text-muted)]">
                -{formatCurrencyCompact(b.costPaid)}
                {mode === "realizado_mrr"
                  ? ` · MRR ${formatCurrencyCompact(b.mrr)}`
                  : ` · Prev ${formatCurrencyCompact(net)}`}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
