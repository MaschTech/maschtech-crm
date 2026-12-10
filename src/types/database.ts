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
}[] = [
  {
    id: "mapeado",
    label: "Mapeado",
    shortLabel: "Mapeado",
    description: "Encontrado no Maps ou Instagram",
    dotColor: "bg-[#64748B]",
  },
  {
    id: "abordado",
    label: "Abordado",
    shortLabel: "Abordado",
    description: "Primeiro contato enviado",
    dotColor: "bg-[#94A3B8]",
  },
  {
    id: "reuniao_demo",
    label: "Reunião / Demo",
    shortLabel: "Reunião",
    description: "Conversa em andamento",
    dotColor: "bg-[#475569]",
  },
  {
    id: "proposta_enviada",
    label: "Proposta Enviada",
    shortLabel: "Proposta",
    description: "Orçamento enviado",
    dotColor: "bg-amber-500",
  },
  {
    id: "fechado",
    label: "Fechado",
    shortLabel: "Fechado",
    description: "Pronto para produção",
    dotColor: "bg-green-600",
  },
  {
    id: "perdido",
    label: "Perdido",
    shortLabel: "Perdido",
    description: "Encerrado sem fechamento",
    dotColor: "bg-red-700",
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
