export type LeadStage =
  | "mapeado"
  | "abordado"
  | "reuniao_demo"
  | "proposta_enviada"
  | "fechado"
  | "perdido";

export interface NoteEntry {
  id: string;
  content: string;
  created_at: string;
}

export interface Lead {
  id: string;
  company_name: string;
  decision_maker: string;
  phone: string | null;
  niche: string;
  pain_points: string[];
  stage: LeadStage;
  setup_value: number;
  monthly_value: number;
  next_followup_date: string | null;
  instagram_url: string | null;
  website_url: string | null;
  notes_history: NoteEntry[];
  position: number;
  created_at: string;
  updated_at: string;
}

export type ProjectType = "Site Institucional" | "Sistema Web" | "Landing Page";
export type ProjectStatus = "em_producao" | "concluido" | "pausado";

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Project {
  id: string;
  lead_id: string | null;
  client_name: string;
  decision_maker: string | null;
  phone: string | null;
  project_type: ProjectType;
  setup_value: number;
  monthly_value: number;
  start_date: string;
  due_date: string;
  status: ProjectStatus;
  checklist: ChecklistItem[];
  github_url: string | null;
  staging_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export type PaymentStatus = "pago" | "pendente";
export type SystemStatus = "online" | "manutencao" | "instavel";

export interface RecurringClient {
  id: string;
  project_id: string | null;
  client_name: string;
  contact_name: string | null;
  phone: string | null;
  plan_service: string;
  monthly_value: number;
  billing_day: number;
  payment_status: PaymentStatus;
  last_paid_month: string | null;
  system_status: SystemStatus;
  live_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type TicketPriority = "baixa" | "normal" | "urgente";
export type TicketStatus = "aberto" | "resolvido";

export interface SupportTicket {
  id: string;
  client_id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  opened_at: string;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export const LEAD_STAGES: {
  id: LeadStage;
  label: string;
  shortLabel: string;
  description: string;
  dotColor: string;
  colorHex: string;
}[] = [
  {
    id: "mapeado",
    label: "Mapeado",
    shortLabel: "Mapeado",
    description: "Encontrado no Maps ou Instagram",
    dotColor: "bg-[#64748B]",
    colorHex: "#64748B",
  },
  {
    id: "abordado",
    label: "Abordado",
    shortLabel: "Abordado",
    description: "Primeiro contato enviado",
    dotColor: "bg-[#2563EB]",
    colorHex: "#2563EB",
  },
  {
    id: "reuniao_demo",
    label: "Reunião/Demo",
    shortLabel: "Reunião",
    description: "Conversa em andamento",
    dotColor: "bg-[#7C3AED]",
    colorHex: "#7C3AED",
  },
  {
    id: "proposta_enviada",
    label: "Proposta Enviada",
    shortLabel: "Proposta",
    description: "Orçamento enviado",
    dotColor: "bg-[#D97706]",
    colorHex: "#D97706",
  },
  {
    id: "fechado",
    label: "Fechado",
    shortLabel: "Fechado",
    description: "Pronto para produção",
    dotColor: "bg-[#16A34A]",
    colorHex: "#16A34A",
  },
  {
    id: "perdido",
    label: "Perdido",
    shortLabel: "Perdido",
    description: "Encerrado sem fechamento",
    dotColor: "bg-[#DC2626]",
    colorHex: "#DC2626",
  },
];

export const DEFAULT_PAIN_POINTS = [
  "Sem site",
  "Site antigo",
  "Agenda no papel",
  "Sem automação",
  "Baixa conversão",
  "Atendimento manual",
  "Sem presença Google",
] as const;

export const DEFAULT_NICHES = [
  "Barbearia",
  "Clínica",
  "Comércio",
  "Restaurante",
  "Advocacia",
  "Imobiliária",
  "Estética",
  "Academia",
  "Serviços B2B",
  "Outro",
] as const;

export const DEFAULT_PROJECT_CHECKLIST: ChecklistItem[] = [
  { id: "briefing", label: "Briefing", done: false },
  { id: "design", label: "UI/Design", done: false },
  { id: "dev", label: "Desenvolvimento", done: false },
  { id: "mobile", label: "Testes mobile", done: false },
  { id: "deploy", label: "Deploy & Domínio", done: false },
];

export const PROJECT_TYPES: ProjectType[] = [
  "Site Institucional",
  "Sistema Web",
  "Landing Page",
];

// ============================================================================
// MÓDULO FINANCEIRO, PRECIFICAÇÃO & PROPOSTAS COMERCIAIS
// ============================================================================

export type FinanceMode = "enxuto" | "escala";

export interface FinanceSettings {
  id: string;
  singleton_key?: string;
  usd_rate: number;
  card_iof_spread_pct: number;
  weekly_hours: number;
  billable_pct: number;
  pro_labore_target: number;
  profit_margin_pct: number;
  default_payment_fee_pct: number;
  mode: FinanceMode;
  created_at?: string;
  updated_at?: string;
}

export const DEFAULT_FINANCE_SETTINGS: FinanceSettings = {
  id: "default-local",
  singleton_key: "default",
  usd_rate: 5.8,
  card_iof_spread_pct: 6.5,
  weekly_hours: 40,
  billable_pct: 70,
  pro_labore_target: 4000,
  profit_margin_pct: 25,
  default_payment_fee_pct: 2.0,
  mode: "enxuto",
};

export type FixedCostCategory =
  | "ferramentas"
  | "infra"
  | "estrutura"
  | "impostos";
export type FixedCostCurrency = "BRL" | "USD";
export type FixedCostPeriodicity =
  | "mensal"
  | "anual"
  | "amortizacao_meses"
  | "rateio_pct";

export interface FixedCost {
  id: string;
  name: string;
  category: FixedCostCategory;
  currency: FixedCostCurrency;
  original_value: number;
  periodicity: FixedCostPeriodicity;
  factor: number;
  active_in_enxuto: boolean;
  active_in_escala: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const FIXED_COST_CATEGORIES: { id: FixedCostCategory; label: string }[] =
  [
    { id: "ferramentas", label: "Ferramentas" },
    { id: "infra", label: "Infraestrutura" },
    { id: "estrutura", label: "Estrutura" },
    { id: "impostos", label: "Impostos" },
  ];

export const FIXED_COST_PERIODICITIES: {
  id: FixedCostPeriodicity;
  label: string;
}[] = [
  { id: "mensal", label: "Mensal" },
  { id: "anual", label: "Anual (÷12)" },
  { id: "amortizacao_meses", label: "Amortização (meses)" },
  { id: "rateio_pct", label: "Rateio (%)" },
];

export interface ServiceCatalogItem {
  id: string;
  name: string;
  description: string | null;
  setup_hours: number;
  monthly_hours: number;
  extra_monthly_cost: number;
  table_setup_price: number;
  floor_setup_price: number;
  table_monthly_price: number;
  floor_monthly_price: number;
  deliverables: string[];
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type ProposalStatus = "rascunho" | "enviada" | "aprovada" | "recusada";

export interface ProposalOption {
  id: string;
  label: string;
  highlighted: boolean;
  service_id: string | null;
  service_name: string;
  description: string;
  setup_hours: number;
  monthly_hours: number;
  extra_monthly_cost: number;
  floor_setup_price: number;
  floor_monthly_price: number;
  setup_price: number;
  monthly_price: number;
  delivery_days: number;
  deliverables: string[];
  pix_discount_pct: 0 | 5 | 10;
  fidelity_6m: boolean;
}

export interface Proposal {
  id: string;
  lead_id: string | null;
  client_name: string;
  company_name: string;
  status: ProposalStatus;
  options_json: ProposalOption[];
  negotiation_notes: string | null;
  valid_until: string | null;
  created_at: string;
  updated_at: string;
}

export const PROPOSAL_STATUSES: { id: ProposalStatus; label: string }[] = [
  { id: "rascunho", label: "Rascunho" },
  { id: "enviada", label: "Enviada" },
  { id: "aprovada", label: "Aprovada" },
  { id: "recusada", label: "Recusada" },
];

