"use client";

import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  Calendar as CalendarIcon,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  KanbanSquare,
  List,
  Plus,
  Repeat,
  Search,
  X,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/types/database";
import {
  diffDaysFromToday,
  formatDateBR,
  formatMonthYearBR,
  getCurrentYearMonth,
  getTodayISO,
  shiftYearMonth,
} from "@/lib/format";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { EmptyState } from "./ui/EmptyState";
import { TaskDetailDrawer } from "./TaskDetailDrawer";

type TaskViewMode = "lista" | "quadro" | "calendario";
type DueFilter = "todas" | "hoje" | "semana" | "atrasadas" | "sem_prazo";

const VIEW_STORAGE_KEY = "masch-os-tasks-view";

function priorityBadgeTone(p: TaskPriority) {
  return p === "alta" ? "danger" : p === "media" ? "warning" : "neutral";
}

function priorityLabel(p: TaskPriority) {
  return p === "alta" ? "Alta" : p === "media" ? "Média" : "Baixa";
}

export function TasksWorkspace() {
  const searchParams = useSearchParams();
  const {
    tasks,
    effectiveCompanies,
    projects,
    createTask,
    updateTask,
    toggleTaskComplete,
    openNewTaskModal,
  } = useCRM();

  const [viewMode, setViewMode] = useState<TaskViewMode>("lista");
  const [quickTitle, setQuickTitle] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "abertas" | "todas">("abertas");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "todas">("todas");
  const [dueFilter, setDueFilter] = useState<DueFilter>("todas");
  const [companyFilter, setCompanyFilter] = useState("");
  const [tagFilter, setTagFilter] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    searchParams.get("task")
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(getCurrentYearMonth());

  // Lembrar visão escolhida por usuário
  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "lista" || saved === "quadro" || saved === "calendario") {
        setViewMode(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const prazo = searchParams.get("prazo") as DueFilter | null;
    if (prazo && ["hoje", "semana", "atrasadas", "sem_prazo"].includes(prazo)) {
      setDueFilter(prazo);
    }
    const taskParam = searchParams.get("task");
    if (taskParam) setSelectedTaskId(taskParam);
  }, [searchParams]);

  function changeView(next: TaskViewMode) {
    setViewMode(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  const companyMap = useMemo(
    () => new Map(effectiveCompanies.map((c) => [c.id, c])),
    [effectiveCompanies]
  );
  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      for (const tag of t.tags ?? []) set.add(tag);
    }
    return Array.from(set).sort();
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter === "abertas" && task.status === "concluida") {
        return false;
      }
      if (
        statusFilter !== "abertas" &&
        statusFilter !== "todas" &&
        task.status !== statusFilter
      ) {
        return false;
      }
      if (priorityFilter !== "todas" && task.priority !== priorityFilter) {
        return false;
      }
      if (companyFilter && task.company_id !== companyFilter) return false;
      if (tagFilter && !(task.tags ?? []).includes(tagFilter)) return false;

      if (dueFilter !== "todas") {
        const diff = diffDaysFromToday(task.due_date);
        if (dueFilter === "sem_prazo" && task.due_date) return false;
        if (dueFilter === "hoje" && diff !== 0) return false;
        if (
          dueFilter === "atrasadas" &&
          (diff === null || diff >= 0 || task.status === "concluida")
        ) {
          return false;
        }
        if (dueFilter === "semana" && (diff === null || diff < 0 || diff > 7)) {
          return false;
        }
      }

      if (!q) return true;
      const compName = task.company_id
        ? companyMap.get(task.company_id)?.name ?? ""
        : "";
      return (
        task.title.toLowerCase().includes(q) ||
        (task.description ?? "").toLowerCase().includes(q) ||
        compName.toLowerCase().includes(q) ||
        (task.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [
    tasks,
    search,
    statusFilter,
    priorityFilter,
    dueFilter,
    companyFilter,
    tagFilter,
    companyMap,
  ]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  async function handleQuickAdd(e: FormEvent) {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const created = await createTask({
      title: quickTitle.trim(),
      description: null,
      status: "a_fazer",
      priority: "media",
      due_date: getTodayISO(),
      due_time: null,
      estimate_minutes: null,
      tags: tagFilter ? [tagFilter] : [],
      checklist: [],
      company_id: companyFilter || null,
      project_id: null,
      recurrence: "nenhuma",
      history: [],
      completed_at: null,
    });
    if (created) setQuickTitle("");
  }

  // Drag & drop no quadro
  function onDragStart(e: DragEvent<HTMLDivElement>, taskId: string) {
    setDraggingId(taskId);
    e.dataTransfer.setData("text/plain", taskId);
    e.dataTransfer.effectAllowed = "move";
  }

  async function onDropColumn(
    e: DragEvent<HTMLDivElement>,
    targetStatus: TaskStatus
  ) {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    setDragOverStatus(null);
    if (!taskId) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetStatus) return;
    if (targetStatus === "concluida" && task.recurrence !== "nenhuma") {
      await toggleTaskComplete(task);
    } else {
      await updateTask(taskId, { status: targetStatus });
    }
  }

  // Calendário mensal
  const calendarDays = useMemo(() => {
    const [year, month] = calendarMonth.split("-").map(Number);
    const first = new Date(year, month - 1, 1);
    const startWeekday = first.getDay(); // 0 = Dom
    const totalDays = new Date(year, month, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];

    for (let i = 0; i < startWeekday; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= totalDays; d++) {
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(
        d
      ).padStart(2, "0")}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [calendarMonth]);

  const openCount = tasks.filter((t) => t.status !== "concluida").length;
  const overdueCount = tasks.filter((t) => {
    if (t.status === "concluida") return false;
    const d = diffDaysFromToday(t.due_date);
    return d !== null && d < 0;
  }).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho + alternador de visão */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="type-page-title text-[var(--text)]">Tarefas</h1>
          <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
            {openCount} abertas ·{" "}
            {overdueCount > 0 ? `${overdueCount} atrasadas` : "nenhuma atrasada"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Alternar visão de tarefas"
            className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1"
          >
            {(
              [
                { id: "lista", label: "Lista", icon: List },
                { id: "quadro", label: "Quadro", icon: KanbanSquare },
                { id: "calendario", label: "Calendário", icon: CalendarIcon },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => changeView(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 type-secondary font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={() => openNewTaskModal()}
          >
            <Plus className="h-4 w-4" />
            <span>Nova tarefa</span>
          </Button>
        </div>
      </div>

      {/* Criação rápida com Enter */}
      <Card className="p-3">
        <form onSubmit={handleQuickAdd} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Plus className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Nova tarefa... (digite e pressione Enter para criar com prazo hoje)"
              className="crm-input w-full pl-9 pr-3 py-2"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!quickTitle.trim()}
          >
            Adicionar
          </Button>
        </form>
      </Card>

      {/* Filtros completos */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar tarefa..."
            className="crm-input w-full pl-9 pr-8 py-1.5 text-[13px]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpar busca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          aria-label="Filtrar por status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as TaskStatus | "abertas" | "todas")
          }
          className="crm-input px-3 py-1.5 text-[13px]"
        >
          <option value="abertas">Status: Abertas</option>
          <option value="todas">Status: Todas</option>
          {TASK_STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por prioridade"
          value={priorityFilter}
          onChange={(e) =>
            setPriorityFilter(e.target.value as TaskPriority | "todas")
          }
          className="crm-input px-3 py-1.5 text-[13px]"
        >
          <option value="todas">Prioridade: Todas</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por prazo"
          value={dueFilter}
          onChange={(e) => setDueFilter(e.target.value as DueFilter)}
          className="crm-input px-3 py-1.5 text-[13px]"
        >
          <option value="todas">Prazo: Todos</option>
          <option value="hoje">Vence hoje</option>
          <option value="semana">Esta semana</option>
          <option value="atrasadas">Atrasadas</option>
          <option value="sem_prazo">Sem prazo</option>
        </select>

        {effectiveCompanies.length > 0 && (
          <select
            aria-label="Filtrar por empresa"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="crm-input px-3 py-1.5 text-[13px] max-w-[180px]"
          >
            <option value="">Empresa: Todas</option>
            {effectiveCompanies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        )}

        {allTags.length > 0 && (
          <select
            aria-label="Filtrar por etiqueta"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
            className="crm-input px-3 py-1.5 text-[13px]"
          >
            <option value="">Etiqueta: Todas</option>
            {allTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* ==================== VISÃO 1: LISTA (Edição Inline) ==================== */}
      {viewMode === "lista" && (
        <>
          {filteredTasks.length === 0 ? (
            <EmptyState
              bordered
              icon={CheckSquare}
              title="Nenhuma tarefa neste filtro"
              description="Crie uma tarefa rápida acima com Enter ou abra o formulário completo."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => openNewTaskModal()}
                >
                  <Plus className="h-4 w-4" />
                  <span>Nova tarefa</span>
                </Button>
              }
            />
          ) : (
            <Card className="overflow-hidden">
              <div className="divide-y divide-[var(--border)]">
                {filteredTasks.map((task) => {
                  const done = task.status === "concluida";
                  const diff = diffDaysFromToday(task.due_date);
                  const isOverdue = !done && diff !== null && diff < 0;
                  const comp = task.company_id
                    ? companyMap.get(task.company_id)
                    : null;
                  const proj = task.project_id
                    ? projectMap.get(task.project_id)
                    : null;
                  const subDone = task.checklist.filter((c) => c.done).length;

                  return (
                    <div
                      key={task.id}
                      className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      {/* Check + Título + Vínculos */}
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => toggleTaskComplete(task)}
                          aria-label={
                            done
                              ? `Reabrir tarefa ${task.title}`
                              : `Concluir tarefa ${task.title}`
                          }
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                            done
                              ? "bg-[var(--primary)] border-transparent text-[var(--primary-fg)]"
                              : "border-[var(--border-strong)] bg-[var(--bg-input)] hover:border-[var(--primary)]"
                          }`}
                        >
                          {done && <Check className="h-3.5 w-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedTaskId(task.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p
                            className={`type-body font-medium truncate ${
                              done
                                ? "line-through text-[var(--text-muted)]"
                                : "text-[var(--text)]"
                            }`}
                          >
                            {task.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            {comp && (
                              <Badge tone="primary">
                                <Building2 className="h-3 w-3" />
                                {comp.name}
                              </Badge>
                            )}
                            {proj && (
                              <Badge tone="neutral">{proj.project_type}</Badge>
                            )}
                            {task.checklist.length > 0 && (
                              <Badge tone="neutral">
                                {subDone}/{task.checklist.length} itens
                              </Badge>
                            )}
                            {task.recurrence !== "nenhuma" && (
                              <Badge tone="info">
                                <Repeat className="h-3 w-3" />
                                {task.recurrence}
                              </Badge>
                            )}
                            {(task.tags ?? []).map((tag) => (
                              <Badge key={tag} tone="neutral">
                                #{tag}
                              </Badge>
                            ))}
                          </div>
                        </button>
                      </div>

                      {/* Edição direta inline: Status, Prioridade, Prazo */}
                      <div className="flex flex-wrap items-center gap-2 pl-8 lg:pl-0 shrink-0">
                        <select
                          aria-label={`Status de ${task.title}`}
                          value={task.status}
                          onChange={(e) => {
                            const next = e.target.value as TaskStatus;
                            if (
                              next === "concluida" &&
                              task.recurrence !== "nenhuma"
                            ) {
                              toggleTaskComplete(task);
                            } else {
                              updateTask(task.id, { status: next });
                            }
                          }}
                          className="crm-input px-2.5 py-1 text-[12px]"
                        >
                          {TASK_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Prioridade de ${task.title}`}
                          value={task.priority}
                          onChange={(e) =>
                            updateTask(task.id, {
                              priority: e.target.value as TaskPriority,
                            })
                          }
                          className="crm-input px-2.5 py-1 text-[12px]"
                        >
                          {TASK_PRIORITIES.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                        </select>

                        <input
                          type="date"
                          aria-label={`Prazo de ${task.title}`}
                          value={task.due_date ?? ""}
                          onChange={(e) =>
                            updateTask(task.id, {
                              due_date: e.target.value || null,
                            })
                          }
                          className={`crm-input px-2.5 py-1 text-[12px] tabular-nums ${
                            isOverdue ? "border-[var(--danger)] text-[var(--danger-soft-text)]" : ""
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </>
      )}

      {/* ==================== VISÃO 2: QUADRO POR STATUS ==================== */}
      {viewMode === "quadro" && (
        <div className="flex gap-3.5 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory lg:snap-none">
          {TASK_STATUSES.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const isOver = dragOverStatus === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStatus(col.id);
                }}
                onDragLeave={() => {
                  if (dragOverStatus === col.id) setDragOverStatus(null);
                }}
                onDrop={(e) => onDropColumn(e, col.id)}
                className={`snap-start shrink-0 w-[84vw] max-w-[320px] sm:w-[300px] lg:flex-1 lg:min-w-[260px] rounded-xl border p-3 flex flex-col gap-2.5 min-h-[420px] transition-colors ${
                  isOver
                    ? "bg-[var(--primary-soft)] border-[var(--primary)]"
                    : "bg-[var(--surface-muted)] border-[var(--border)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-[var(--border)]">
                  <h2 className="type-card-title text-[var(--text)]">
                    {col.label}
                  </h2>
                  <Badge>{colTasks.length}</Badge>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[var(--border)] py-8 text-center type-label text-[var(--text-muted)]">
                      Sem tarefas aqui
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const comp = task.company_id
                        ? companyMap.get(task.company_id)
                        : null;
                      const diff = diffDaysFromToday(task.due_date);
                      const isOverdue =
                        task.status !== "concluida" &&
                        diff !== null &&
                        diff < 0;

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => onDragStart(e, task.id)}
                          onDragEnd={() => {
                            setDraggingId(null);
                            setDragOverStatus(null);
                          }}
                          className={`crm-surface rounded-xl p-3.5 space-y-2.5 transition-opacity ${
                            draggingId === task.id ? "opacity-45" : ""
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedTaskId(task.id)}
                            className="w-full text-left cursor-pointer"
                          >
                            <p className="type-body font-medium text-[var(--text)]">
                              {task.title}
                            </p>
                            {comp && (
                              <p className="mt-0.5 type-label text-[var(--text-muted)] truncate">
                                {comp.name}
                              </p>
                            )}
                          </button>

                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <Badge tone={priorityBadgeTone(task.priority)}>
                              {priorityLabel(task.priority)}
                            </Badge>
                            {task.due_date && (
                              <Badge tone={isOverdue ? "danger" : "neutral"}>
                                {formatDateBR(task.due_date)}
                              </Badge>
                            )}
                          </div>

                          {/* Alternativa acessível por teclado/menu para mover status */}
                          <select
                            aria-label={`Mover status de ${task.title}`}
                            value={task.status}
                            onChange={(e) => {
                              const next = e.target.value as TaskStatus;
                              if (
                                next === "concluida" &&
                                task.recurrence !== "nenhuma"
                              ) {
                                toggleTaskComplete(task);
                              } else {
                                updateTask(task.id, { status: next });
                              }
                            }}
                            className="crm-input w-full px-2 py-1 text-[12px]"
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s.id} value={s.id}>
                                Mover: {s.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ==================== VISÃO 3: CALENDÁRIO POR PRAZO ==================== */}
      {viewMode === "calendario" && (
        <Card padded className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-section-title text-[var(--text)]">
              {formatMonthYearBR(calendarMonth)}
            </h2>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="icon"
                aria-label="Mês anterior"
                onClick={() =>
                  setCalendarMonth((m) => shiftYearMonth(m, -1))
                }
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCalendarMonth(getCurrentYearMonth())}
              >
                Hoje
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Próximo mês"
                onClick={() => setCalendarMonth((m) => shiftYearMonth(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="grid grid-cols-7 gap-1 pb-2">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((wd) => (
                  <div
                    key={wd}
                    className="px-2 py-1 type-group-label text-center"
                  >
                    {wd}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.map((cell, idx) => {
                  if (!cell.iso) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="min-h-[96px] rounded-lg bg-[var(--bg)]/50"
                      />
                    );
                  }
                  const dayTasks = filteredTasks.filter(
                    (t) => t.due_date === cell.iso
                  );
                  const isToday = cell.iso === getTodayISO();

                  return (
                    <div
                      key={cell.iso}
                      className={`min-h-[96px] rounded-lg border p-2 space-y-1 ${
                        isToday
                          ? "border-[var(--primary)] bg-[var(--primary-soft)]/40"
                          : "border-[var(--border)] bg-[var(--surface)]"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span
                          className={`type-label tabular-nums ${
                            isToday
                              ? "text-[var(--primary)] font-semibold"
                              : "text-[var(--text-muted)]"
                          }`}
                        >
                          {cell.day}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {dayTasks.slice(0, 3).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedTaskId(t.id)}
                            className={`w-full truncate rounded-md px-1.5 py-0.5 text-left type-label cursor-pointer transition-colors ${
                              t.status === "concluida"
                                ? "bg-[var(--surface-muted)] text-[var(--text-muted)] line-through"
                                : t.priority === "alta"
                                ? "bg-[var(--danger-soft)] text-[var(--danger-soft-text)]"
                                : "bg-[var(--primary-soft)] text-[var(--primary)]"
                            }`}
                          >
                            {t.title}
                          </button>
                        ))}
                        {dayTasks.length > 3 && (
                          <p className="type-label text-[var(--text-muted)] px-1">
                            +{dayTasks.length - 3} mais
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Painel lateral de detalhe da tarefa */}
      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
}
