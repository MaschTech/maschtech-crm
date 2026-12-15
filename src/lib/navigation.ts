import {
  BookOpen,
  Building2,
  Calculator,
  CheckSquare,
  FileText,
  FolderKanban,
  KanbanSquare,
  LayoutList,
  Target,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type CRMRouteId =
  | "hoje"
  | "tarefas"
  | "prospeccao"
  | "clientes"
  | "producao"
  | "contas"
  | "custos"
  | "cardapio"
  | "propostas"
  | "dre";

export interface CRMNavRoute {
  id: CRMRouteId;
  href: string;
  label: string;
  shortLabel: string;
  group: "operacao" | "financeiro";
  icon: LucideIcon;
  primaryActionLabel?: string;
}

export const CRM_NAV_ROUTES: CRMNavRoute[] = [
  {
    id: "hoje",
    href: "/hoje",
    label: "Hoje",
    shortLabel: "Hoje",
    group: "operacao",
    icon: LayoutList,
    primaryActionLabel: "Nova tarefa",
  },
  {
    id: "tarefas",
    href: "/tarefas",
    label: "Tarefas",
    shortLabel: "Tarefas",
    group: "operacao",
    icon: CheckSquare,
    primaryActionLabel: "Nova tarefa",
  },
  {
    id: "prospeccao",
    href: "/prospeccao",
    label: "Prospecção",
    shortLabel: "Prospecção",
    group: "operacao",
    icon: KanbanSquare,
    primaryActionLabel: "Novo lead",
  },
  {
    id: "clientes",
    href: "/clientes",
    label: "Clientes",
    shortLabel: "Clientes",
    group: "operacao",
    icon: Building2,
    primaryActionLabel: "Nova empresa",
  },
  {
    id: "producao",
    href: "/producao",
    label: "Produção",
    shortLabel: "Produção",
    group: "operacao",
    icon: FolderKanban,
    primaryActionLabel: "Novo projeto",
  },
  {
    id: "contas",
    href: "/contas",
    label: "Contas do mês",
    shortLabel: "Contas",
    group: "financeiro",
    icon: Wallet,
    primaryActionLabel: "Novo lançamento",
  },
  {
    id: "custos",
    href: "/custos",
    label: "Custos & Hora",
    shortLabel: "Custos",
    group: "financeiro",
    icon: Calculator,
  },
  {
    id: "cardapio",
    href: "/cardapio",
    label: "Cardápio",
    shortLabel: "Cardápio",
    group: "financeiro",
    icon: BookOpen,
  },
  {
    id: "propostas",
    href: "/propostas",
    label: "Propostas",
    shortLabel: "Propostas",
    group: "financeiro",
    icon: FileText,
    primaryActionLabel: "Nova proposta",
  },
  {
    id: "dre",
    href: "/dre",
    label: "DRE & Meta",
    shortLabel: "DRE & Meta",
    group: "financeiro",
    icon: Target,
  },
];

export function matchRouteByPathname(pathname: string): CRMNavRoute {
  const found = CRM_NAV_ROUTES.find(
    (route) => pathname === route.href || pathname.startsWith(`${route.href}/`)
  );
  return found ?? CRM_NAV_ROUTES[0];
}
