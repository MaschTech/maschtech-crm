import type {
  FinanceMode,
  FinanceSettings,
  FixedCost,
  FixedCostCategory,
  Proposal,
  ProposalOption,
  ServiceCatalogItem,
} from "@/types/database";
import { formatCurrency, formatDateBR } from "./format";

export const WEEKS_PER_MONTH = 4.33;

export function formatUSD(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatPct(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace(".", ",")}%`;
}

export function getEffectiveUsdRate(settings: FinanceSettings): number {
  const usd = Number(settings.usd_rate) || 0;
  const spread = Number(settings.card_iof_spread_pct) || 0;
  return usd * (1 + spread / 100);
}

export function getFixedCostMonthlyBRL(
  cost: FixedCost,
  settings: FinanceSettings
): number {
  const raw = Number(cost.original_value) || 0;
  const effectiveUsd = getEffectiveUsdRate(settings);
  const brlTotal = cost.currency === "USD" ? raw * effectiveUsd : raw;
  const factor = Number(cost.factor) || 1;

  switch (cost.periodicity) {
    case "mensal":
      return brlTotal;
    case "anual":
      return brlTotal / 12;
    case "amortizacao_meses":
      return brlTotal / Math.max(1, factor);
    case "rateio_pct": {
      const ratio = factor > 1 ? factor / 100 : factor;
      return brlTotal * Math.max(0, ratio);
    }
    default:
      return brlTotal;
  }
}

export function isCostActiveInMode(
  cost: FixedCost,
  mode: FinanceMode
): boolean {
  return mode === "enxuto" ? cost.active_in_enxuto : cost.active_in_escala;
}

export interface FinanceMetrics {
  mode: FinanceMode;
  effectiveUsdRate: number;
  monthlyFixedTotal: number;
  totalMonthlyHours: number;
  billableHoursPerMonth: number;
  machineHourlyRate: number;
  minHourlyRate: number;
  recommendedHourlyRate: number;
  activeCostsCount: number;
  byCategory: Record<FixedCostCategory, number>;
}

export function computeFinanceMetrics(
  settings: FinanceSettings,
  costs: FixedCost[],
  modeOverride?: FinanceMode
): FinanceMetrics {
  const mode = modeOverride ?? settings.mode;
  const effectiveUsdRate = getEffectiveUsdRate(settings);

  const byCategory: Record<FixedCostCategory, number> = {
    ferramentas: 0,
    infra: 0,
    estrutura: 0,
    impostos: 0,
  };

  let monthlyFixedTotal = 0;
  let activeCostsCount = 0;

  for (const cost of costs) {
    if (!isCostActiveInMode(cost, mode)) continue;
    const monthlyBrl = getFixedCostMonthlyBRL(cost, settings);
    monthlyFixedTotal += monthlyBrl;
    activeCostsCount += 1;
    byCategory[cost.category] = (byCategory[cost.category] ?? 0) + monthlyBrl;
  }

  const weeklyHours = Math.max(1, Number(settings.weekly_hours) || 40);
  const billablePct = Math.min(100, Math.max(1, Number(settings.billable_pct) || 70));
  const proLabore = Math.max(0, Number(settings.pro_labore_target) || 0);
  const profitMarginPct = Math.max(0, Number(settings.profit_margin_pct) || 0);

  const totalMonthlyHours = weeklyHours * WEEKS_PER_MONTH;
  const billableHoursPerMonth = totalMonthlyHours * (billablePct / 100);
  const machineHourlyRate =
    billableHoursPerMonth > 0 ? monthlyFixedTotal / billableHoursPerMonth : 0;
  const minHourlyRate =
    billableHoursPerMonth > 0
      ? (monthlyFixedTotal + proLabore) / billableHoursPerMonth
      : 0;
  const recommendedHourlyRate = minHourlyRate * (1 + profitMarginPct / 100);

  return {
    mode,
    effectiveUsdRate,
    monthlyFixedTotal,
    totalMonthlyHours,
    billableHoursPerMonth,
    machineHourlyRate,
    minHourlyRate,
    recommendedHourlyRate,
    activeCostsCount,
    byCategory,
  };
}

export interface ServiceEconomics {
  setupBaseCost: number;
  monthlyBaseCost: number;
  setupNetMarginPct: number | null;
  monthlyNetMarginPct: number | null;
  floorSetupMarginPct: number | null;
  floorMonthlyMarginPct: number | null;
  overallMarginPct: number;
}

export function computeServiceEconomics(
  service: Pick<
    ServiceCatalogItem,
    | "setup_hours"
    | "monthly_hours"
    | "extra_monthly_cost"
    | "table_setup_price"
    | "floor_setup_price"
    | "table_monthly_price"
    | "floor_monthly_price"
  >,
  metrics: FinanceMetrics
): ServiceEconomics {
  const setupHours = Number(service.setup_hours) || 0;
  const monthlyHours = Number(service.monthly_hours) || 0;
  const extraCost = Number(service.extra_monthly_cost) || 0;

  const setupBaseCost = setupHours * metrics.minHourlyRate;
  const monthlyBaseCost = monthlyHours * metrics.minHourlyRate + extraCost;

  const tableSetup = Number(service.table_setup_price) || 0;
  const floorSetup = Number(service.floor_setup_price) || 0;
  const tableMonthly = Number(service.table_monthly_price) || 0;
  const floorMonthly = Number(service.floor_monthly_price) || 0;

  const setupNetMarginPct =
    tableSetup > 0 ? ((tableSetup - setupBaseCost) / tableSetup) * 100 : null;
  const monthlyNetMarginPct =
    tableMonthly > 0
      ? ((tableMonthly - monthlyBaseCost) / tableMonthly) * 100
      : null;
  const floorSetupMarginPct =
    floorSetup > 0 ? ((floorSetup - setupBaseCost) / floorSetup) * 100 : null;
  const floorMonthlyMarginPct =
    floorMonthly > 0
      ? ((floorMonthly - monthlyBaseCost) / floorMonthly) * 100
      : null;

  // Combined first-month view for quick ranking
  const totalRevenue = tableSetup + tableMonthly;
  const totalCost = setupBaseCost + monthlyBaseCost;
  const overallMarginPct =
    totalRevenue > 0 ? ((totalRevenue - totalCost) / totalRevenue) * 100 : 0;

  return {
    setupBaseCost,
    monthlyBaseCost,
    setupNetMarginPct,
    monthlyNetMarginPct,
    floorSetupMarginPct,
    floorMonthlyMarginPct,
    overallMarginPct,
  };
}

export function getEffectivePixSetup(option: ProposalOption): number {
  const setup = Number(option.setup_price) || 0;
  const disc = Number(option.pix_discount_pct) || 0;
  return disc > 0 ? setup * (1 - disc / 100) : setup;
}

export type GuardrailLevel = "ok" | "below_floor" | "below_cost";

export interface OptionGuardrail {
  level: GuardrailLevel;
  setupBaseCost: number;
  monthlyBaseCost: number;
  effectiveSetup: number;
  messages: string[];
}

export function computeOptionGuardrail(
  option: ProposalOption,
  metrics: FinanceMetrics
): OptionGuardrail {
  const setupBaseCost = (Number(option.setup_hours) || 0) * metrics.minHourlyRate;
  const monthlyBaseCost =
    (Number(option.monthly_hours) || 0) * metrics.minHourlyRate +
    (Number(option.extra_monthly_cost) || 0);

  const effectiveSetup = getEffectivePixSetup(option);
  const monthlyPrice = Number(option.monthly_price) || 0;
  const floorSetup = Number(option.floor_setup_price) || 0;
  const floorMonthly = Number(option.floor_monthly_price) || 0;

  let level: GuardrailLevel = "ok";
  const messages: string[] = [];

  if (effectiveSetup > 0 && setupBaseCost > 0 && effectiveSetup < setupBaseCost) {
    level = "below_cost";
    messages.push(
      `Setup líquido (${formatCurrency(effectiveSetup)}) abaixo do custo base (${formatCurrency(setupBaseCost)}) — prejuízo operacional.`
    );
  } else if (floorSetup > 0 && effectiveSetup < floorSetup) {
    level = "below_floor";
    messages.push(
      `Setup abaixo do Preço Piso (${formatCurrency(floorSetup)}) — considere reduzir o escopo.`
    );
  }

  if (
    monthlyPrice > 0 &&
    monthlyBaseCost > 0 &&
    monthlyPrice < monthlyBaseCost
  ) {
    level = "below_cost";
    messages.push(
      `Mensalidade (${formatCurrency(monthlyPrice)}) abaixo do custo base (${formatCurrency(monthlyBaseCost)}) — prejuízo operacional.`
    );
  } else if (
    monthlyPrice > 0 &&
    floorMonthly > 0 &&
    monthlyPrice < floorMonthly
  ) {
    if (level !== "below_cost") level = "below_floor";
    messages.push(
      `Mensalidade abaixo do Preço Piso (${formatCurrency(floorMonthly)}) — considere reduzir o escopo.`
    );
  }

  return {
    level,
    setupBaseCost,
    monthlyBaseCost,
    effectiveSetup,
    messages,
  };
}

export interface BudgetSuggestion {
  service: ServiceCatalogItem;
  suggestedSetup: number;
  suggestedMonthly: number;
  fitLabel: "Tabela" | "Piso / Pix" | "Fidelidade 6m";
  usePix10: boolean;
  useFidelity6m: boolean;
  note: string;
}

export function simulateClientBudget(
  maxSetupBudget: number,
  maxMonthlyBudget: number | null,
  services: ServiceCatalogItem[],
  metrics: FinanceMetrics
): BudgetSuggestion[] {
  if (!Number.isFinite(maxSetupBudget) || maxSetupBudget <= 0) return [];

  const suggestions: BudgetSuggestion[] = [];

  for (const service of services) {
    if (!service.active) continue;
    const econ = computeServiceEconomics(service, metrics);
    const tableSetup = Number(service.table_setup_price) || 0;
    const floorSetup = Number(service.floor_setup_price) || 0;
    const tableMonthly = Number(service.table_monthly_price) || 0;
    const floorMonthly = Number(service.floor_monthly_price) || 0;

    // Check monthly cap if user specified one
    const effectiveMonthlyCap =
      maxMonthlyBudget !== null && maxMonthlyBudget > 0 ? maxMonthlyBudget : null;

    let chosenMonthly = tableMonthly;
    if (effectiveMonthlyCap !== null && tableMonthly > effectiveMonthlyCap) {
      if (
        floorMonthly <= effectiveMonthlyCap &&
        floorMonthly >= econ.monthlyBaseCost
      ) {
        chosenMonthly = floorMonthly;
      } else {
        continue;
      }
    }

    // 1. Fits full table price
    if (tableSetup <= maxSetupBudget && tableSetup >= econ.setupBaseCost) {
      suggestions.push({
        service,
        suggestedSetup: tableSetup,
        suggestedMonthly: chosenMonthly,
        fitLabel: "Tabela",
        usePix10: false,
        useFidelity6m: false,
        note: "Cabe no orçamento com preço cheio de tabela.",
      });
      continue;
    }

    // 2. Fits with 10% Pix discount on table (still above base cost)
    const pix10Setup = Math.round(tableSetup * 0.9);
    if (
      pix10Setup <= maxSetupBudget &&
      pix10Setup >= econ.setupBaseCost &&
      pix10Setup >= floorSetup
    ) {
      suggestions.push({
        service,
        suggestedSetup: tableSetup,
        suggestedMonthly: chosenMonthly,
        fitLabel: "Piso / Pix",
        usePix10: true,
        useFidelity6m: false,
        note: `Cabe com 10% à vista no Pix (${formatCurrency(pix10Setup)}).`,
      });
      continue;
    }

    // 3. Fits at floor price (with 6m fidelity if recurring)
    if (floorSetup <= maxSetupBudget && floorSetup >= econ.setupBaseCost) {
      const hasRecurring = chosenMonthly > 0;
      suggestions.push({
        service,
        suggestedSetup: floorSetup,
        suggestedMonthly: chosenMonthly,
        fitLabel: hasRecurring ? "Fidelidade 6m" : "Piso / Pix",
        usePix10: false,
        useFidelity6m: hasRecurring,
        note: hasRecurring
          ? "Reduz setup ao Preço Piso condicionado à fidelidade de 6 meses."
          : "Cabe no Preço Piso mantendo margem acima do custo base.",
      });
    }
  }

  // Sort by highest value fitting the budget (best ticket for MaschTech)
  return suggestions.sort(
    (a, b) =>
      b.suggestedSetup +
      b.suggestedMonthly * 3 -
      (a.suggestedSetup + a.suggestedMonthly * 3)
  );
}

export function createProposalOptionFromService(
  service: ServiceCatalogItem,
  label: string,
  highlighted = false
): ProposalOption {
  return {
    id:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
    label,
    highlighted,
    service_id: service.id,
    service_name: service.name,
    description: service.description ?? "",
    setup_hours: Number(service.setup_hours) || 0,
    monthly_hours: Number(service.monthly_hours) || 0,
    extra_monthly_cost: Number(service.extra_monthly_cost) || 0,
    floor_setup_price: Number(service.floor_setup_price) || 0,
    floor_monthly_price: Number(service.floor_monthly_price) || 0,
    setup_price: Number(service.table_setup_price) || 0,
    monthly_price: Number(service.table_monthly_price) || 0,
    delivery_days: Number(service.setup_hours) >= 30 ? 21 : Number(service.setup_hours) >= 18 ? 14 : 7,
    deliverables: [...(service.deliverables ?? [])],
    pix_discount_pct: 0,
    fidelity_6m: false,
  };
}

export function buildProposalWhatsAppText(
  proposal: Pick<
    Proposal,
    "client_name" | "company_name" | "options_json" | "valid_until"
  >
): string {
  const firstName =
    proposal.client_name.trim().split(/\s+/)[0] || proposal.client_name;
  const lines: string[] = [
    `Olá ${firstName}, tudo bem?`,
    `Segue o resumo da proposta comercial da *MaschTech* para a *${proposal.company_name}*:`,
    "",
  ];

  proposal.options_json.forEach((opt, idx) => {
    const pixValue = getEffectivePixSetup(opt);
    const titleTag = opt.highlighted ? " *(Recomendada)*" : "";
    lines.push(
      `*Opção ${idx + 1} — ${opt.label}: ${opt.service_name}*${titleTag}`
    );

    if (opt.deliverables.length > 0) {
      opt.deliverables.slice(0, 5).forEach((item) => {
        lines.push(`• ${item}`);
      });
    }

    if (opt.pix_discount_pct > 0 && opt.setup_price > 0) {
      lines.push(
        `• Investimento Setup: *${formatCurrency(pixValue)}* à vista no Pix (${opt.pix_discount_pct}% OFF) ou ${formatCurrency(opt.setup_price)} parcelado`
      );
    } else if (opt.setup_price > 0) {
      lines.push(`• Investimento Setup: *${formatCurrency(opt.setup_price)}*`);
    }

    if (opt.monthly_price > 0) {
      lines.push(
        `• Recorrência mensal: *${formatCurrency(opt.monthly_price)}/mês*${
          opt.fidelity_6m ? " (condição especial com fidelidade de 6 meses)" : ""
        }`
      );
    }

    lines.push(`• Prazo estimado de entrega: *${opt.delivery_days} dias úteis*`);
    lines.push("");
  });

  if (proposal.valid_until) {
    lines.push(`Proposta válida até *${formatDateBR(proposal.valid_until)}*.`);
  }
  lines.push(
    "Qual opção faz mais sentido para darmos o pontapé inicial essa semana?"
  );

  return lines.join("\n");
}
