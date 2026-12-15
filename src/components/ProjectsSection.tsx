"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Globe,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import {
  PROJECT_EXECUTION_STATUSES,
  SETUP_PAYMENT_STATUSES,
  TASK_PRIORITIES,
  type ChecklistItem,
  type Project,
  type ProjectStatus,
  type RecurringClient,
  type SetupPaymentStatus,
  type Task,
} from "@/types/database";
import {
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateBR,
  normalizeUrl,
} from "@/lib/format";
import { APPLE_FAST } from "@/lib/motion";
import { Badge } from "./ui/Badge";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { EmptyState } from "./ui/EmptyState";

type ProjectsView = "list" | "board";
type PaymentFilter = "all" | SetupPaymentStatus;
type DeadlineFilter = "all" | "due_soon" | "overdue";

interface ProjectsSectionProps {
  projects: Project[];
  tasks: Task[];
  clients: RecurringClient[];
  onOpenNewProject: () => void;
  onEditProject: (project: Project) => void;
  onUpdateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onOpenCompleteModal: (project: Project) => void;
  onNewTaskForProject: (project: Project) => void;
}

const STORAGE_KEY = "masch-os-projects-view";

function normalizeExecutionStatus(
  status: ProjectStatus
): "nao_iniciado" | "em_producao" | "aguardando_cliente" | "em_revisao" | "entregue" {
  if (status === "concluido" || status === "entregue") return "entregue";
  if (status === "nao_iniciado") return "nao_iniciado";
  if (status === "aguardando_cliente" || status === "pausado")
    return "aguardando_cliente";
  if (status === "em_revisao") return "em_revisao";
  return "em_producao";
}

function paymentTone(
  status: SetupPaymentStatus | null | undefined
): "success" | "warning" | "neutral" {
  if (status === "pago") return "success";
  if (status === "parcial_50") return "warning";
  return "neutral";
}

export function ProjectsSection({
  projects,
  tasks,
  clients,
  onOpenNewProject,
  onEditProject,
  onUpdateProject,
  onDeleteProject,
  onOpenCompleteModal,
  onNewTaskForProject,
}: ProjectsSectionProps) {
  const [view, setView] = useState<ProjectsView>("list");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [deadlineFilter, setDeadlineFilter] = useState<DeadlineFilter>("all");
  const [newTaskInputs, setNewTaskInputs] = useState<Record<string, string>>(
    {}
  );
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "list" || saved === "board") setView(saved);
    } catch {
      // ignore
    }
  }, []);

  function handleViewChange(next: ProjectsView) {
    setView(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  const tasksByProject = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const t of tasks) {
      if (!t.project_id) continue;
      const arr = map.get(t.project_id) ?? [];
      arr.push(t);
      map.set(t.project_id, arr);
    }
    return map;
  }, [tasks]);

  function hasActiveRecurring(project: Project): boolean {
    return clients.some(
      (c) =>
        c.active &&
        c.plan_status !== "cancelado" &&
        (c.project_id === project.id ||
          (project.company_id && c.company_id === project.company_id))
    );
  }

  const visibleProjects = useMemo(() => {
    return projects
      .filter((p) => {
        const paySt = p.setup_payment_status ?? "pendente";
        if (paymentFilter !== "all" && paySt !== paymentFilter) return false;

        const norm = normalizeExecutionStatus(p.status);
        const days = diffDaysFromToday(p.due_date) ?? 0;
        if (deadlineFilter === "overdue" && !(norm !== "entregue" && days < 0)) {
          return false;
        }
        if (
          deadlineFilter === "due_soon" &&
          !(norm !== "entregue" && days >= 0 && days <= 5)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aDone = normalizeExecutionStatus(a.status) === "entregue";
        const bDone = normalizeExecutionStatus(b.status) === "entregue";
        if (aDone !== bDone) return aDone ? 1 : -1;
        return a.due_date.localeCompare(b.due_date);
      });
  }, [projects, paymentFilter, deadlineFilter]);

  function getProgress(project: Project): {
    done: number;
    total: number;
    pct: number;
    source: "tasks" | "checklist";
  } {
    const linked = tasksByProject.get(project.id) ?? [];
    if (linked.length > 0) {
      const done = linked.filter((t) => t.status === "concluida").length;
      return {
        done,
        total: linked.length,
        pct: Math.round((done / linked.length) * 100),
        source: "tasks",
      };
    }
    const total = project.checklist.length;
    const done = project.checklist.filter((c) => c.done).length;
    return {
      done,
      total,
      pct: total > 0 ? Math.round((done / total) * 100) : 0,
      source: "checklist",
    };
  }

  async function toggleChecklistItem(project: Project, itemId: string) {
    const updated: ChecklistItem[] = project.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    await onUpdateProject(project.id, { checklist: updated });
  }

  async function addChecklistItem(project: Project) {
    const label = (newTaskInputs[project.id] ?? "").trim();
    if (!label) return;
    const item: ChecklistItem = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : String(Date.now()),
      label,
      done: false,
    };
    setNewTaskInputs((prev) => ({ ...prev, [project.id]: "" }));
    await onUpdateProject(project.id, {
      checklist: [...project.checklist, item],
    });
  }

  async function removeChecklistItem(project: Project, itemId: string) {
    const updated = project.checklist.filter((item) => item.id !== itemId);
    await onUpdateProject(project.id, { checklist: updated });
  }

  async function handleStatusChange(project: Project, nextStatus: ProjectStatus) {
    await onUpdateProject(project.id, { status: nextStatus });
    if (
      (nextStatus === "entregue" || nextStatus === "concluido") &&
      !hasActiveRecurring(project)
    ) {
      onOpenCompleteModal(project);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteProject(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Barra de visão + filtros */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Alternância Lista / Quadro */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => handleViewChange("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 type-label transition-colors cursor-pointer ${
                view === "list"
                  ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <List className="h-4 w-4" />
              <span>Lista</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewChange("board")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 type-label transition-colors cursor-pointer ${
                view === "board"
                  ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Quadro</span>
            </button>
          </div>

          {/* Filtro por pagamento do setup */}
          <select
            aria-label="Filtrar por pagamento do setup"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as PaymentFilter)}
            className="crm-input h-9 rounded-lg px-2.5 type-label"
          >
            <option value="all">Setup: Todos</option>
            {SETUP_PAYMENT_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>
                Setup: {s.label}
              </option>
            ))}
          </select>

          {/* Filtro por prazo */}
          <select
            aria-label="Filtrar por prazo"
            value={deadlineFilter}
            onChange={(e) => setDeadlineFilter(e.target.value as DeadlineFilter)}
            className="crm-input h-9 rounded-lg px-2.5 type-label"
          >
            <option value="all">Prazo: Todos</option>
            <option value="due_soon">Vencendo em até 5 dias</option>
            <option value="overdue">Atrasados</option>
          </select>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onOpenNewProject}
          className="w-full sm:w-auto inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 text-[13px] font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Novo projeto</span>
        </motion.button>
      </div>

      {/* Empty State */}
      {visibleProjects.length === 0 ? (
        <EmptyState
          bordered
          icon={FolderKanban}
          title="Nenhum projeto neste filtro"
          description="Crie um novo projeto escolhendo qualquer serviço do Cardápio ou feche um negócio no funil comercial."
          action={
            <button
              type="button"
              onClick={onOpenNewProject}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 text-[13px] font-semibold text-[var(--primary-fg)] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Criar projeto</span>
            </button>
          }
        />
      ) : view === "board" ? (
        /* VISÃO QUADRO POR STATUS DE EXECUÇÃO */
        <div className="flex gap-3.5 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory lg:snap-none">
          {PROJECT_EXECUTION_STATUSES.map((col) => {
            const colProjects = visibleProjects.filter(
              (p) => normalizeExecutionStatus(p.status) === col.id
            );
            return (
              <div
                key={col.id}
                className="snap-start shrink-0 w-[85vw] max-w-[320px] sm:w-[300px] rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] flex flex-col min-h-[380px]"
              >
                <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-2">
                  <h3 className="type-card-title text-[var(--text)]">
                    {col.label}
                  </h3>
                  <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                    {colProjects.length}
                  </span>
                </div>

                <div className="p-2.5 space-y-2.5 flex-1 overflow-y-auto">
                  {colProjects.map((project) => {
                    const prog = getProgress(project);
                    const days = diffDaysFromToday(project.due_date) ?? 0;
                    const isDone = col.id === "entregue";
                    const stagingHref = normalizeUrl(project.staging_url);
                    const paySt = project.setup_payment_status ?? "pendente";
                    const payLabel =
                      SETUP_PAYMENT_STATUSES.find((s) => s.id === paySt)?.label ??
                      "Pendente";
                    const needsRecurring = isDone && !hasActiveRecurring(project);

                    return (
                      <article
                        key={project.id}
                        className="crm-surface rounded-xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            {project.company_id ? (
                              <Link
                                href={`/clientes/${project.company_id}`}
                                className="type-card-title text-[var(--text)] hover:text-[var(--primary)] truncate block"
                              >
                                {project.client_name}
                              </Link>
                            ) : (
                              <p className="type-card-title text-[var(--text)] truncate">
                                {project.client_name}
                              </p>
                            )}
                            <p className="type-label text-[var(--text-muted)] truncate">
                              {project.project_type}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onEditProject(project)}
                            aria-label={`Editar ${project.client_name}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer shrink-0"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge tone={paymentTone(paySt)}>
                            Setup: {payLabel}
                          </Badge>
                          <Badge
                            tone={
                              isDone
                                ? "success"
                                : days < 0
                                ? "danger"
                                : days <= 5
                                ? "warning"
                                : "neutral"
                            }
                          >
                            {isDone
                              ? "Entregue"
                              : days < 0
                              ? `${Math.abs(days)}d atraso`
                              : formatDateBR(project.due_date)}
                          </Badge>
                        </div>

                        {/* Progresso */}
                        <div className="space-y-1">
                          <div className="flex justify-between tabular-nums type-label text-[var(--text-muted)]">
                            <span>
                              {prog.source === "tasks" ? "Tarefas" : "Etapas"}:{" "}
                              {prog.done}/{prog.total}
                            </span>
                            <span>{prog.pct}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--primary)]"
                              style={{ width: `${prog.pct}%` }}
                            />
                          </div>
                        </div>

                        {/* Alterar status direto */}
                        <select
                          aria-label={`Status de execução de ${project.client_name}`}
                          value={col.id}
                          onChange={(e) =>
                            handleStatusChange(
                              project,
                              e.target.value as ProjectStatus
                            )
                          }
                          className="crm-input h-8 w-full rounded-lg px-2 type-label"
                        >
                          {PROJECT_EXECUTION_STATUSES.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                          {stagingHref ? (
                            <a
                              href={stagingHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 type-label text-[var(--primary)] hover:underline"
                            >
                              <Globe className="h-3.5 w-3.5" />
                              Preview
                            </a>
                          ) : (
                            <span className="type-label text-[var(--text-muted)]">
                              {formatCurrencyCompact(Number(project.setup_value || 0))}
                            </span>
                          )}

                          {needsRecurring && (
                            <button
                              type="button"
                              onClick={() => onOpenCompleteModal(project)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2 py-1 type-label text-[var(--primary)] font-semibold cursor-pointer"
                            >
                              <Repeat className="h-3.5 w-3.5" />
                              Ativar recorrência
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}

                  {colProjects.length === 0 && (
                    <div className="rounded-lg border border-dashed border-[var(--border)] py-6 text-center">
                      <p className="type-label text-[var(--text-muted)]">
                        Sem projetos
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* VISÃO LISTA DETALHADA */
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {visibleProjects.map((project) => {
            const normStatus = normalizeExecutionStatus(project.status);
            const isDone = normStatus === "entregue";
            const daysLeft = diffDaysFromToday(project.due_date) ?? 0;
            const prog = getProgress(project);
            const githubHref = normalizeUrl(project.github_url);
            const stagingHref = normalizeUrl(project.staging_url);
            const paySt = project.setup_payment_status ?? "pendente";
            const prioLabel =
              TASK_PRIORITIES.find((p) => p.id === (project.priority ?? "media"))
                ?.label ?? "Média";
            const needsRecurring = !hasActiveRecurring(project);

            return (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={APPLE_FAST}
                className="crm-surface rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                style={{
                  borderColor:
                    !isDone && daysLeft < 0
                      ? "var(--status-danger-border)"
                      : undefined,
                }}
              >
                <div className="space-y-4">
                  {/* Cabeçalho do projeto */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {project.company_id ? (
                          <Link
                            href={`/clientes/${project.company_id}`}
                            className="type-card-title text-[var(--text)] hover:text-[var(--primary)] truncate"
                          >
                            {project.client_name}
                          </Link>
                        ) : (
                          <h3 className="type-card-title text-[var(--text)] truncate">
                            {project.client_name}
                          </h3>
                        )}
                        <Badge tone="neutral">{project.project_type}</Badge>
                        <Badge
                          tone={
                            project.priority === "alta"
                              ? "danger"
                              : project.priority === "media"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {prioLabel}
                        </Badge>
                      </div>
                      <p className="mt-1 tabular-nums type-label text-[var(--text-muted)]">
                        Entrega: {formatDateBR(project.due_date)}
                        {Number(project.setup_value || 0) > 0 && (
                          <>
                            {" "}
                            · Setup{" "}
                            {formatCurrencyCompact(Number(project.setup_value))}
                          </>
                        )}
                        {Number(project.monthly_value || 0) > 0 && (
                          <>
                            {" "}
                            ·{" "}
                            {formatCurrencyCompact(
                              Number(project.monthly_value)
                            )}
                            /m
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge
                        tone={
                          isDone
                            ? "success"
                            : daysLeft < 0
                            ? "danger"
                            : daysLeft <= 5
                            ? "warning"
                            : "success"
                        }
                      >
                        {isDone
                          ? "Entregue"
                          : daysLeft < 0
                          ? `${Math.abs(daysLeft)}d atraso`
                          : daysLeft === 0
                          ? "Hoje"
                          : `${daysLeft}d`}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        aria-label={`Editar ${project.client_name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Controles inline de Status de Execução & Pagamento do Setup */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <label className="space-y-1">
                      <span className="block type-label text-[var(--text-muted)]">
                        Status de execução
                      </span>
                      <select
                        value={normStatus}
                        onChange={(e) =>
                          handleStatusChange(
                            project,
                            e.target.value as ProjectStatus
                          )
                        }
                        className="crm-input h-8 w-full rounded-lg px-2.5 type-label"
                      >
                        {PROJECT_EXECUTION_STATUSES.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="block type-label text-[var(--text-muted)]">
                        Pagamento do setup
                      </span>
                      <select
                        value={paySt}
                        onChange={(e) =>
                          onUpdateProject(project.id, {
                            setup_payment_status: e.target
                              .value as SetupPaymentStatus,
                          })
                        }
                        className="crm-input h-8 w-full rounded-lg px-2.5 type-label"
                      >
                        {SETUP_PAYMENT_STATUSES.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Barra de progresso (Tarefas vinculadas ou Checklist) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between tabular-nums type-label text-[var(--text-muted)]">
                      <span>
                        {prog.source === "tasks"
                          ? `Progresso por tarefas vinculadas: ${prog.done}/${prog.total}`
                          : `Etapas do checklist: ${prog.done}/${prog.total}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onNewTaskForProject(project)}
                          className="text-[var(--primary)] hover:underline cursor-pointer"
                        >
                          + Tarefa
                        </button>
                        <span>{prog.pct}%</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${prog.pct}%`,
                          backgroundColor:
                            !isDone && daysLeft < 0
                              ? "var(--danger)"
                              : "var(--primary)",
                        }}
                      />
                    </div>
                  </div>

                  {/* Checklist rápido */}
                  <div className="space-y-1">
                    {project.checklist.map((item) => (
                      <div
                        key={item.id}
                        className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--surface-muted)] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(project, item.id)}
                          className="flex flex-1 items-center gap-2.5 text-left cursor-pointer min-w-0"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                              item.done
                                ? "bg-[var(--primary)] border-transparent text-[var(--primary-fg)]"
                                : "border-[var(--border-strong)] bg-[var(--bg-input)]"
                            }`}
                          >
                            {item.done && (
                              <Check className="h-3 w-3 stroke-[2.5]" />
                            )}
                          </span>
                          <span
                            className={`type-secondary truncate ${
                              item.done
                                ? "line-through text-[var(--text-muted)]"
                                : "text-[var(--text)]"
                            }`}
                          >
                            {item.label}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => removeChecklistItem(project, item.id)}
                          aria-label={`Remover etapa ${item.label}`}
                          className="opacity-65 sm:opacity-0 sm:group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text)] transition cursor-pointer shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    {!isDone && (
                      <div className="flex items-center gap-1.5 pt-1.5">
                        <input
                          type="text"
                          value={newTaskInputs[project.id] ?? ""}
                          onChange={(e) =>
                            setNewTaskInputs((prev) => ({
                              ...prev,
                              [project.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addChecklistItem(project);
                            }
                          }}
                          placeholder="Adicionar item no checklist..."
                          className="crm-input h-8 flex-1 rounded-lg px-2.5 type-label"
                        />
                        <button
                          type="button"
                          onClick={() => addChecklistItem(project)}
                          aria-label="Adicionar item no checklist"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Rodapé com links & ação de ativar recorrência */}
                <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {stagingHref ? (
                      <a
                        href={stagingHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-2.5 type-label text-[var(--primary)]"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>Preview</span>
                        <ExternalLink className="h-3 w-3 opacity-70" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-dashed border-[var(--border)] px-2.5 type-label text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Globe className="h-3.5 w-3.5" />
                        <span>+ Link preview</span>
                      </button>
                    )}

                    {githubHref && (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>GitHub</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      aria-label={`Excluir ${project.client_name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {needsRecurring && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onOpenCompleteModal(project)}
                      className="w-full sm:w-auto inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3 type-label font-semibold text-[var(--primary-fg)] transition cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        {isDone
                          ? "Ativar recorrência"
                          : "Entregar e ativar recorrência"}
                      </span>
                    </motion.button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir projeto"
        recordName={deleteTarget?.client_name ?? "projeto"}
        description="Esta ação remove o projeto de produção. Os dados da empresa e histórico permanecem intactos."
        confirmLabel="Excluir projeto"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
