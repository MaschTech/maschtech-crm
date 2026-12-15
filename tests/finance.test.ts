import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildProposalWhatsAppText,
  computeFinanceMetrics,
  computeOptionGuardrail,
  computeServiceEconomics,
  createProposalOptionFromService,
  getEffectivePixSetup,
  getEffectiveUsdRate,
  getFixedCostMonthlyBRL,
  simulateClientBudget,
  WEEKS_PER_MONTH,
} from "../src/lib/finance.ts";
import {
  formatCurrency,
  formatDateBR,
  maskPhoneBR,
  normalizeCompanyName,
  normalizePhoneDigits,
  shiftYearMonth,
} from "../src/lib/format.ts";
import type {
  FinanceSettings,
  FixedCost,
  ServiceCatalogItem,
} from "../src/types/database.ts";

const BASE_SETTINGS: FinanceSettings = {
  id: "set-1",
  mode: "enxuto",
  usd_rate: 5.8,
  card_iof_spread_pct: 6.38,
  weekly_hours: 40,
  billable_pct: 70,
  pro_labore_target: 4000,
  profit_margin_pct: 30,
  default_payment_fee_pct: 3.5,
  updated_at: "2026-01-01T00:00:00Z",
};

const SAMPLE_COSTS: FixedCost[] = [
  {
    id: "c1",
    name: "Vercel Pro",
    category: "infra",
    original_value: 20,
    currency: "USD",
    periodicity: "mensal",
    factor: 1,
    active_in_enxuto: true,
    active_in_escala: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c2",
    name: "Domínio anual",
    category: "infra",
    original_value: 120,
    currency: "BRL",
    periodicity: "anual",
    factor: 1,
    active_in_enxuto: true,
    active_in_escala: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c3",
    name: "Notebook (36m)",
    category: "estrutura",
    original_value: 7200,
    currency: "BRL",
    periodicity: "amortizacao_meses",
    factor: 36,
    active_in_enxuto: true,
    active_in_escala: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c4",
    name: "Energia (rateio 30%)",
    category: "estrutura",
    original_value: 400,
    currency: "BRL",
    periodicity: "rateio_pct",
    factor: 30,
    active_in_enxuto: true,
    active_in_escala: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "c5",
    name: "Supabase Pro (Escala)",
    category: "infra",
    original_value: 25,
    currency: "USD",
    periodicity: "mensal",
    factor: 1,
    active_in_enxuto: false,
    active_in_escala: true,
    notes: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const SAMPLE_SERVICE: ServiceCatalogItem = {
  id: "svc-1",
  name: "Site Institucional",
  description: "Site responsivo com SEO local",
  setup_hours: 20,
  monthly_hours: 2,
  extra_monthly_cost: 15,
  table_setup_price: 2000,
  floor_setup_price: 1500,
  table_monthly_price: 300,
  floor_monthly_price: 200,
  deliverables: ["Design sob medida", "WhatsApp integrado", "SEO local"],
  active: true,
  sort_order: 1,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

describe("Fórmulas comerciais e de precificação (src/lib/finance.ts)", () => {
  it("calcula dólar efetivo com IOF/spread corretamente", () => {
    const rate = getEffectiveUsdRate(BASE_SETTINGS);
    assert.ok(Math.abs(rate - 5.8 * 1.0638) < 1e-9);
  });

  it("converte custos fixos em BRL mensal por periodicidade", () => {
    const usdEffective = getEffectiveUsdRate(BASE_SETTINGS);
    assert.ok(
      Math.abs(getFixedCostMonthlyBRL(SAMPLE_COSTS[0], BASE_SETTINGS) - 20 * usdEffective) <
        1e-9
    );
    assert.equal(getFixedCostMonthlyBRL(SAMPLE_COSTS[1], BASE_SETTINGS), 10);
    assert.equal(getFixedCostMonthlyBRL(SAMPLE_COSTS[2], BASE_SETTINGS), 200);
    assert.equal(getFixedCostMonthlyBRL(SAMPLE_COSTS[3], BASE_SETTINGS), 120);
  });

  it("calcula hora-máquina, valor/hora mínimo e recomendado nos cenários Enxuto e Escala", () => {
    const enxuto = computeFinanceMetrics(BASE_SETTINGS, SAMPLE_COSTS, "enxuto");
    const escala = computeFinanceMetrics(BASE_SETTINGS, SAMPLE_COSTS, "escala");

    const expectedTotalHours = 40 * WEEKS_PER_MONTH;
    const expectedBillable = expectedTotalHours * 0.7;
    assert.ok(Math.abs(enxuto.totalMonthlyHours - expectedTotalHours) < 1e-9);
    assert.ok(Math.abs(enxuto.billableHoursPerMonth - expectedBillable) < 1e-9);
    assert.equal(enxuto.activeCostsCount, 4);
    assert.equal(escala.activeCostsCount, 5);
    assert.ok(escala.monthlyFixedTotal > enxuto.monthlyFixedTotal);

    const expectedMin =
      (enxuto.monthlyFixedTotal + BASE_SETTINGS.pro_labore_target) /
      expectedBillable;
    assert.ok(Math.abs(enxuto.minHourlyRate - expectedMin) < 1e-9);
    assert.ok(Math.abs(enxuto.recommendedHourlyRate - expectedMin * 1.3) < 1e-9);
  });

  it("calcula economia de serviço (custo base e margens) sem alterar fórmula", () => {
    const metrics = computeFinanceMetrics(BASE_SETTINGS, SAMPLE_COSTS, "enxuto");
    const econ = computeServiceEconomics(SAMPLE_SERVICE, metrics);

    assert.ok(Math.abs(econ.setupBaseCost - 20 * metrics.minHourlyRate) < 1e-9);
    assert.ok(
      Math.abs(econ.monthlyBaseCost - (2 * metrics.minHourlyRate + 15)) < 1e-9
    );
    assert.ok((econ.setupNetMarginPct ?? 0) > 0);
    assert.ok((econ.monthlyNetMarginPct ?? 0) > 0);
  });

  it("aplica desconto Pix e valida guardrails de preço piso e custo base", () => {
    const metrics = computeFinanceMetrics(BASE_SETTINGS, SAMPLE_COSTS, "enxuto");
    const opt = createProposalOptionFromService(
      SAMPLE_SERVICE,
      "Recomendada",
      true
    );

    assert.equal(getEffectivePixSetup({ ...opt, pix_discount_pct: 10 }), 1800);
    assert.equal(getEffectivePixSetup({ ...opt, pix_discount_pct: 5 }), 1900);

    // Preço de tabela -> ok
    assert.equal(computeOptionGuardrail(opt, metrics).level, "ok");

    // Abaixo do piso (1500) mas acima do custo base (~733) -> below_floor
    assert.equal(
      computeOptionGuardrail({ ...opt, setup_price: 1200 }, metrics).level,
      "below_floor"
    );

    // Abaixo do custo base -> below_cost
    assert.equal(
      computeOptionGuardrail({ ...opt, setup_price: 400 }, metrics).level,
      "below_cost"
    );
  });

  it("simula teto do cliente respeitando tabela, Pix 10% e piso com fidelidade 6m", () => {
    const metrics = computeFinanceMetrics(BASE_SETTINGS, SAMPLE_COSTS, "enxuto");

    const fitTable = simulateClientBudget(2500, 400, [SAMPLE_SERVICE], metrics);
    assert.equal(fitTable.length, 1);
    assert.equal(fitTable[0].fitLabel, "Tabela");

    const fitPix = simulateClientBudget(1850, 400, [SAMPLE_SERVICE], metrics);
    assert.equal(fitPix.length, 1);
    assert.equal(fitPix[0].fitLabel, "Piso / Pix");
    assert.equal(fitPix[0].usePix10, true);

    const fitFloor = simulateClientBudget(1550, 400, [SAMPLE_SERVICE], metrics);
    assert.equal(fitFloor.length, 1);
    assert.equal(fitFloor[0].fitLabel, "Fidelidade 6m");
    assert.equal(fitFloor[0].useFidelity6m, true);

    const tooLow = simulateClientBudget(500, 400, [SAMPLE_SERVICE], metrics);
    assert.equal(tooLow.length, 0);
  });

  it("gera texto de WhatsApp da proposta com moeda BRL e data dd/mm/aaaa", () => {
    const opt = createProposalOptionFromService(
      SAMPLE_SERVICE,
      "Recomendada",
      true
    );
    opt.pix_discount_pct = 10;
    const text = buildProposalWhatsAppText({
      client_name: "Carlos Silva",
      company_name: "Barbearia Prime",
      options_json: [opt],
      valid_until: "2026-12-21",
    });

    assert.ok(text.includes("Olá Carlos"));
    assert.ok(text.includes("Barbearia Prime"));
    assert.ok(text.includes("21/12/2026"));
    assert.ok(text.includes("10% OFF"));
  });
});

describe("Formatação pt-BR e normalização de migração (src/lib/format.ts)", () => {
  it("formata moeda BRL e datas em dd/mm/aaaa", () => {
    assert.match(formatCurrency(1234.56), /1\.234,56/);
    assert.equal(formatDateBR("2026-12-14"), "14/12/2026");
    assert.equal(shiftYearMonth("2026-01", -1), "2025-12");
    assert.equal(shiftYearMonth("2026-12", 1), "2027-01");
  });

  it("aplica máscara de telefone e normaliza nomes/telefones para fusão segura", () => {
    assert.equal(maskPhoneBR("11987654321"), "(11) 98765-4321");
    assert.equal(maskPhoneBR("1133334444"), "(11) 3333-4444");
    assert.equal(normalizePhoneDigits("+55 (11) 98765-4321"), "11987654321");
    assert.equal(
      normalizeCompanyName("  Clínica  Odonto-Vida! "),
      "clinica odonto vida"
    );
  });
});
