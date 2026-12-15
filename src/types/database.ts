export type LeadStage =
  | "mapeado"
  | "abordado"
  | "reuniao_demo"
  | "proposta_enviada"
  | "fechado"
  | "perdido";

export type LeadOrigin =
  | "indicacao"
  | "instagram"
  | "google"
  | "presencial"
  | "outro";

export const LEAD_ORIGINS: { id: LeadOrigin; label: string }[] = [
  { id: "indicacao", label: "Indicação" },
  { id: "instagram", label: "Instagram" },
  { id: "google", label: "Busca no Google" },
  { id: "presencial", label: "Presencial" },
  { id: "outro", label: "Outro" },
];

export interface NoteEntry {
  id: string;
  content: string;
  created_at: string;
}

export interface Lead {
  id: string;
  company_id?: string | null;
  company_name: string;
  decision_maker: string;
  phone: string | null;
  niche: string;
  pain_points: string[];
  stage: LeadStage;
  setup_value: number;
  monthly_value: number;
  next_followup_date: string | null;
  next_action?: string | null;
  origin?: LeadOrigin | null;
  has_website?: boolean | null;
  loss_reason?: string | null;
  instagram_url: string | null;
  website_url: string | null;
  notes_history: NoteEntry[];
  position: number;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// ENTIDADE CENTRAL: EMPRESA (Ficha 360° — Prospect & Cliente)
// ============================================================================

export interface Company {
  id: string;
  legacy_lead_id?: string | null;
  name: string;
  niche: string;
  contact_name: string;
  whatsapp: string | null;
  instagram_url: string | null;
  website_url: string | null;
  has_website: boolean;
  origin: LeadOrigin;
  stage: LeadStage;
  pain_points: string[];
  setup_value: number;
  monthly_value: number;
  next_followup_date: string | null;
  next_action: string | null;
  loss_reason: string | null;
  notes: string | null;
  notes_history: NoteEntry[];
  created_at: string;
  updated_at: string;
}

export type InteractionType =
  | "whatsapp"
  | "ligacao"
  | "reuniao"
  | "email"
  | "nota"
  | "mudanca_etapa"
  | "proposta"
  | "pagamento"
  | "chamado";

export const INTERACTION_TYPES: { id: InteractionType; label: string }[] = [
  { id: "whatsapp", label: "WhatsApp" },
  { id: "ligacao", label: "Ligação" },
  { id: "reuniao", label: "Reunião" },
  { id: "email", label: "E-mail" },
  { id: "nota", label: "Nota" },
];

export interface Interaction {
  id: string;
  company_id: string;
  type: InteractionType;
  summary: string;
  next_action: string | null;
  next_action_date: string | null;
  occurred_at: string;
  created_at: string;
}

// ============================================================================
// TAREFAS (Estilo ClickUp enxuto: Lista, Quadro e Calendário)
// ============================================================================

export type TaskStatus =
  | "a_fazer"
  | "em_andamento"
  | "aguardando"
  | "concluida";

export type TaskPriority = "alta" | "media" | "baixa";
export type TaskRecurrence = "nenhuma" | "diaria" | "semanal" | "mensal";

export const TASK_STATUSES: { id: TaskStatus; label: string }[] = [
  { id: "a_fazer", label: "A fazer" },
  { id: "em_andamento", label: "Em andamento" },
  { id: "aguardando", label: "Aguardando" },
  { id: "concluida", label: "Concluída" },
];

export const TASK_PRIORITIES: { id: TaskPriority; label: string }[] = [
  { id: "alta", label: "Alta" },
  { id: "media", label: "Média" },
  { id: "baixa", label: "Baixa" },
];

export const TASK_RECURRENCES: { id: TaskRecurrence; label: string }[] = [
  { id: "nenhuma", label: "Sem recorrência" },
  { id: "diaria", label: "Diária" },
  { id: "semanal", label: "Semanal" },
  { id: "mensal", label: "Mensal" },
];

export interface TaskHistoryEntry {
  id: string;
  action: string;
  at: string;
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  due_time: string | null;
  estimate_minutes: number | null;
  tags: string[];
  checklist: ChecklistItem[];
  company_id: string | null;
  project_id: string | null;
  recurrence: TaskRecurrence;
  history: TaskHistoryEntry[];
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// CONTAS DO MÊS (Fluxo de Caixa Real: A Pagar & A Receber)
// ============================================================================

export type AccountType = "pagar" | "receber";
export type AccountStatus = "pendente" | "pago";
export type AccountRecurrence = "unica" | "mensal" | "anual";

export const ACCOUNT_RECURRENCES: { id: AccountRecurrence; label: string }[] = [
  { id: "unica", label: "Única" },
  { id: "mensal", label: "Mensal" },
  { id: "anual", label: "Anual" },
];

export const ACCOUNT_CATEGORIES_PAYABLE = [
  "Ferramentas",
  "Infraestrutura",
  "Estrutura",
  "Impostos",
  "Terceiros",
  "Marketing",
  "Outros",
] as const;

export const ACCOUNT_CATEGORIES_RECEIVABLE = [
  "Mensalidade",
  "Setup de Projeto",
  "Serviço Avulso",
  "Consultoria",
  "Outros",
] as const;

export interface AccountEntry {
  id: string;
  type: AccountType;
  description: string;
  category: string;
  amount: number;
  due_date: string;
  status: AccountStatus;
  paid_at: string | null;
  recurrence: AccountRecurrence;
  company_id: string | null;
  recurring_id: string | null;
  project_id: string | null;
  fixed_cost_id: string | null;
  reference_month: string | null; // YYYY-MM para evitar duplicação
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// RELATÓRIO DE MIGRAÇÃO & REVISÃO DE DUPLICADOS
// ============================================================================

export interface MigrationRun {
  id: string;
  version: string;
  leads_migrated: number;
  recurring_merged: number;
  recurring_created: number;
  projects_linked: number;
  proposals_linked: number;
  tickets_linked: number;
  pending_reviews: number;
  executed_at: string;
}

export interface MigrationReviewItem {
  id: string;
  source_table: string;
  source_id: string;
  source_name: string;
  candidate_company_id: string | null;
  candidate_company_name: string | null;
  reason: string;
  resolved: boolean;
  created_at: string;
}

// ============================================================================
// PROJETOS (PRODUÇÃO)
// ============================================================================

export type ProjectType = string;
export type ProjectStatus =
  | "nao_iniciado"
  | "em_producao"
  | "aguardando_cliente"
  | "em_revisao"
  | "entregue"
  | "concluido"
  | "pausado";

export type SetupPaymentStatus = "pendente" | "parcial_50" | "pago";

export const PROJECT_EXECUTION_STATUSES: {
  id:
    | "nao_iniciado"
    | "em_producao"
    | "aguardando_cliente"
    | "em_revisao"
    | "entregue";
  label: string;
}[] = [
  { id: "nao_iniciado", label: "Não iniciado" },
  { id: "em_producao", label: "Em produção" },
  { id: "aguardando_cliente", label: "Aguardando cliente" },
  { id: "em_revisao", label: "Em revisão" },
  { id: "entregue", label: "Entregue" },
];

export const SETUP_PAYMENT_STATUSES: {
  id: SetupPaymentStatus;
  label: string;
}[] = [
  { id: "pendente", label: "Pendente" },
  { id: "parcial_50", label: "50% pago" },
  { id: "pago", label: "Pago" },
];

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface Project {
  id: string;
  company_id?: string | null;
  lead_id: string | null;
  service_id?: string | null;
  client_name: string;
  decision_maker: string | null;
  phone: string | null;
  project_type: ProjectType;
  setup_value: number;
  monthly_value: number;
  start_date: string;
  due_date: string;
  status: ProjectStatus;
  priority?: TaskPriority | null;
  setup_payment_status?: SetupPaymentStatus | null;
  checklist: ChecklistItem[];
  github_url: string | null;
  staging_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// RECORRÊNCIA & CHAMADOS SLA
// ============================================================================

export type PaymentStatus = "pago" | "pendente";
export type SystemStatus = "online" | "manutencao" | "instavel";
export type RecurringPlanStatus = "ativo" | "pausado" | "cancelado";

export interface RecurringClient {
  id: string;
  company_id?: string | null;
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
  plan_status?: RecurringPlanStatus | null;
  sla_hours?: number | null;
  start_date?: string | null;
  live_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export type TicketPriority = "baixa" | "normal" | "urgente";
export type TicketStatus = "aberto" | "resolvido";

export interface SupportTicket {
  id: string;
  company_id?: string | null;
  client_id: string;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  opened_at: string;
  resolved_at: string | null;
  sla_hours?: number | null;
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

export const PROJECT_TYPES: string[] = [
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

export type ProposalStatus =
  | "rascunho"
  | "enviada"
  | "aprovada"
  | "recusada"
  | "expirada";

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
  company_id?: string | null;
  lead_id: string | null;
  client_name: string;
  company_name: string;
  status: ProposalStatus;
  options_json: ProposalOption[];
  negotiation_notes: string | null;
  valid_until: string | null;
  sent_at?: string | null;
  decided_at?: string | null;
  created_at: string;
  updated_at: string;
}

export const PROPOSAL_STATUSES: { id: ProposalStatus; label: string }[] = [
  { id: "rascunho", label: "Rascunho" },
  { id: "enviada", label: "Enviada" },
  { id: "aprovada", label: "Aprovada" },
  { id: "recusada", label: "Recusada" },
  { id: "expirada", label: "Expirada" },
];
