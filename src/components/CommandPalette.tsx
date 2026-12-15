"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Building2,
  CheckSquare,
  FileText,
  FolderKanban,
  Plus,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { CRM_NAV_ROUTES } from "@/lib/navigation";
import { APPLE_MODAL } from "@/lib/motion";
import { formatCurrencyCompact } from "@/lib/format";

interface PaletteItem {
  id: string;
  group: string;
  title: string;
  subtitle?: string;
  icon: typeof Search;
  onSelect: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    effectiveCompanies,
    proposals,
    projects,
    tasks,
    openNewLeadModal,
    openNewTaskModal,
    openNewCompanyModal,
    openNewProjectModal,
  } = useCRM();

  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (commandOpen) {
      setQuery("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [commandOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: PaletteItem[] = [];

    const closeAnd = (fn: () => void) => () => {
      setCommandOpen(false);
      fn();
    };

    // Quick actions (always available or filtered by query)
    const quickActions: PaletteItem[] = [
      {
        id: "act-new-task",
        group: "Ações rápidas",
        title: "Nova tarefa",
        subtitle: "Criar tarefa com prazo e prioridade",
        icon: Plus,
        onSelect: closeAnd(() => openNewTaskModal()),
      },
      {
        id: "act-new-lead",
        group: "Ações rápidas",
        title: "Novo lead",
        subtitle: "Cadastrar prospect na prospecção",
        icon: Plus,
        onSelect: closeAnd(() => openNewLeadModal("mapeado")),
      },
      {
        id: "act-new-company",
        group: "Ações rápidas",
        title: "Nova empresa",
        subtitle: "Cadastrar empresa na base de clientes",
        icon: Building2,
        onSelect: closeAnd(() => openNewCompanyModal()),
      },
      {
        id: "act-new-proposal",
        group: "Ações rápidas",
        title: "Nova proposta comercial",
        subtitle: "Abrir construtor de proposta ancorada",
        icon: FileText,
        onSelect: closeAnd(() => router.push("/propostas?nova=1")),
      },
      {
        id: "act-new-project",
        group: "Ações rápidas",
        title: "Novo projeto em produção",
        subtitle: "Iniciar entrega com prazo e checklist",
        icon: FolderKanban,
        onSelect: closeAnd(() => openNewProjectModal()),
      },
      {
        id: "act-new-account",
        group: "Ações rápidas",
        title: "Novo lançamento financeiro",
        subtitle: "Abrir Contas do mês para lançar a pagar/receber",
        icon: Wallet,
        onSelect: closeAnd(() => router.push("/contas?novo=1")),
      },
    ];

    if (!q) {
      list.push(...quickActions.slice(0, 4));
      for (const route of CRM_NAV_ROUTES) {
        list.push({
          id: `nav-${route.id}`,
          group: "Ir para seção",
          title: route.label,
          subtitle: route.href,
          icon: route.icon,
          onSelect: closeAnd(() => router.push(route.href)),
        });
      }
      return list;
    }

    // Search Companies & Contacts
    for (const comp of effectiveCompanies) {
      if (
        comp.name.toLowerCase().includes(q) ||
        comp.contact_name.toLowerCase().includes(q) ||
        comp.niche.toLowerCase().includes(q) ||
        (comp.whatsapp ?? "").toLowerCase().includes(q)
      ) {
        list.push({
          id: `comp-${comp.id}`,
          group: "Empresas & Contatos",
          title: comp.name,
          subtitle: `${comp.contact_name} · ${comp.niche}`,
          icon: Building2,
          onSelect: closeAnd(() => router.push(`/clientes/${comp.id}`)),
        });
      }
    }

    // Search Tasks
    for (const task of tasks) {
      if (
        task.title.toLowerCase().includes(q) ||
        (task.description ?? "").toLowerCase().includes(q) ||
        task.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        list.push({
          id: `task-${task.id}`,
          group: "Tarefas",
          title: task.title,
          subtitle: task.due_date ? `Prazo ${task.due_date}` : "Sem prazo",
          icon: CheckSquare,
          onSelect: closeAnd(() => router.push(`/tarefas?task=${task.id}`)),
        });
      }
    }

    // Search Projects
    for (const proj of projects) {
      if (
        proj.client_name.toLowerCase().includes(q) ||
        proj.project_type.toLowerCase().includes(q)
      ) {
        list.push({
          id: `proj-${proj.id}`,
          group: "Produção",
          title: proj.client_name,
          subtitle: `${proj.project_type} · ${formatCurrencyCompact(
            Number(proj.setup_value || 0)
          )}`,
          icon: FolderKanban,
          onSelect: closeAnd(() => router.push("/producao")),
        });
      }
    }

    // Search Proposals
    for (const prop of proposals) {
      if (
        prop.company_name.toLowerCase().includes(q) ||
        prop.client_name.toLowerCase().includes(q)
      ) {
        list.push({
          id: `prop-${prop.id}`,
          group: "Propostas",
          title: prop.company_name,
          subtitle: `${prop.client_name} · ${prop.status}`,
          icon: FileText,
          onSelect: closeAnd(() => router.push(`/propostas/${prop.id}`)),
        });
      }
    }

    // Match Quick Actions & Sections
    for (const act of quickActions) {
      if (
        act.title.toLowerCase().includes(q) ||
        (act.subtitle ?? "").toLowerCase().includes(q)
      ) {
        list.push(act);
      }
    }

    for (const route of CRM_NAV_ROUTES) {
      if (
        route.label.toLowerCase().includes(q) ||
        route.href.toLowerCase().includes(q)
      ) {
        list.push({
          id: `nav-${route.id}`,
          group: "Ir para seção",
          title: route.label,
          subtitle: route.href,
          icon: route.icon,
          onSelect: closeAnd(() => router.push(route.href)),
        });
      }
    }

    return list.slice(0, 20);
  }, [
    query,
    effectiveCompanies,
    tasks,
    projects,
    proposals,
    setCommandOpen,
    openNewLeadModal,
    openNewTaskModal,
    openNewCompanyModal,
    openNewProjectModal,
    router,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!commandOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setCommandOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          items.length === 0 ? 0 : (prev + 1) % items.length
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) =>
          items.length === 0 ? 0 : (prev - 1 + items.length) % items.length
        );
      } else if (e.key === "Enter" && items[selectedIndex]) {
        e.preventDefault();
        items[selectedIndex].onSelect();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen, items, selectedIndex, setCommandOpen]);

  // Group items preserving order
  const grouped = useMemo(() => {
    const map = new Map<string, { item: PaletteItem; index: number }[]>();
    items.forEach((item, index) => {
      const arr = map.get(item.group) ?? [];
      arr.push({ item, index });
      map.set(item.group, arr);
    });
    return Array.from(map.entries());
  }, [items]);

  return (
    <AnimatePresence>
      {commandOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Busca rápida"
          className="no-print fixed inset-0 z-[70] flex items-start justify-center p-3 sm:pt-[12vh]"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setCommandOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={APPLE_MODAL}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl crm-elevated flex flex-col max-h-[75dvh]"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar empresa, contato, proposta, projeto, tarefa ou ação..."
                className="flex-1 bg-transparent type-body text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Limpar busca"
                  className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <kbd className="hidden sm:inline-flex rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 type-label text-[var(--text-muted)]">
                Esc
              </kbd>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-3">
              {items.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="type-body font-medium text-[var(--text)]">
                    Nenhum resultado encontrado
                  </p>
                  <p className="mt-1 type-secondary text-[var(--text-muted)]">
                    Tente buscar por outro nome de empresa, contato ou tarefa.
                  </p>
                </div>
              ) : (
                grouped.map(([groupName, entries]) => (
                  <div key={groupName} className="space-y-0.5">
                    <p className="px-3 py-1 type-group-label">{groupName}</p>
                    {entries.map(({ item, index }) => {
                      const Icon = item.icon;
                      const active = index === selectedIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(index)}
                          onClick={item.onSelect}
                          className={`w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                              : "text-[var(--text)] hover:bg-[var(--surface-muted)]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0 opacity-85" />
                            <div className="min-w-0">
                              <p className="type-body font-medium truncate">
                                {item.title}
                              </p>
                              {item.subtitle && (
                                <p className="type-label text-[var(--text-muted)] truncate">
                                  {item.subtitle}
                                </p>
                              )}
                            </div>
                          </div>
                          {active && (
                            <ArrowRight className="h-4 w-4 shrink-0 opacity-80" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 flex flex-wrap items-center justify-between gap-2 type-label text-[var(--text-muted)]">
              <span>↑↓ navegar · Enter abrir</span>
              <span>Ctrl+K busca · N novo · ? atalhos</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
