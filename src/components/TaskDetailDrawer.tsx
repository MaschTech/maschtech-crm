"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Building2,
  Check,
  Clock,
  FolderKanban,
  Plus,
  Repeat,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  TASK_PRIORITIES,
  TASK_RECURRENCES,
  TASK_STATUSES,
  type ChecklistItem,
  type Task,
  type TaskPriority,
  type TaskRecurrence,
  type TaskStatus,
} from "@/types/database";
import { formatDateTimeBR } from "@/lib/format";
import { SideDrawer } from "./ui/SideDrawer";
import { Button } from "./ui/Button";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";

interface TaskDetailDrawerProps {
  task: Task | null;
  onClose: () => void;
}

export function TaskDetailDrawer({ task, onClose }: TaskDetailDrawerProps) {
  const {
    effectiveCompanies,
    projects,
    updateTask,
    deleteTask,
    toggleTaskComplete,
  } = useCRM();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("a_fazer");
  const [priority, setPriority] = useState<TaskPriority>("media");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");
  const [estimateMinutes, setEstimateMinutes] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [recurrence, setRecurrence] = useState<TaskRecurrence>("nenhuma");
  const [tagsInput, setTagsInput] = useState("");
  const [newSubtask, setNewSubtask] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? "");
    setStatus(task.status);
    setPriority(task.priority);
    setDueDate(task.due_date ?? "");
    setDueTime(task.due_time ?? "");
    setEstimateMinutes(
      task.estimate_minutes ? String(task.estimate_minutes) : ""
    );
    setCompanyId(task.company_id ?? "");
    setProjectId(task.project_id ?? "");
    setRecurrence(task.recurrence ?? "nenhuma");
    setTagsInput((task.tags ?? []).join(", "));
    setNewSubtask("");
    setConfirmDelete(false);
  }, [task]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!task || !title.trim()) return;
    setSaving(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      await updateTask(task.id, {
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        due_date: dueDate || null,
        due_time: dueTime || null,
        estimate_minutes: estimateMinutes ? Number(estimateMinutes) : null,
        company_id: companyId || null,
        project_id: projectId || null,
        recurrence,
        tags,
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggleChecklist(itemId: string) {
    if (!task) return;
    const updated: ChecklistItem[] = task.checklist.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    await updateTask(task.id, { checklist: updated });
  }

  async function addSubtask() {
    if (!task || !newSubtask.trim()) return;
    const updated: ChecklistItem[] = [
      ...task.checklist,
      {
        id: `${Date.now()}-${Math.random()}`,
        label: newSubtask.trim(),
        done: false,
      },
    ];
    setNewSubtask("");
    await updateTask(task.id, { checklist: updated });
  }

  async function removeSubtask(itemId: string) {
    if (!task) return;
    const updated = task.checklist.filter((item) => item.id !== itemId);
    await updateTask(task.id, { checklist: updated });
  }

  const linkedCompany = effectiveCompanies.find((c) => c.id === task?.company_id);
  const linkedProject = projects.find((p) => p.id === task?.project_id);

  return (
    <>
      <SideDrawer
        open={Boolean(task)}
        onClose={onClose}
        title={task?.title ?? "Tarefa"}
        subtitle={
          linkedCompany
            ? `Empresa: ${linkedCompany.name}`
            : "Detalhes, subtarefas e histórico"
        }
        headerActions={
          task && (
            <Button
              variant={task.status === "concluida" ? "secondary" : "primary"}
              size="sm"
              onClick={() => toggleTaskComplete(task)}
            >
              <Check className="h-4 w-4" />
              <span>
                {task.status === "concluida" ? "Reabrir" : "Concluir"}
              </span>
            </Button>
          )
        }
        footer={
          task && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
                <span>Excluir</span>
              </Button>
              <Button
                type="submit"
                form="task-detail-form"
                variant="primary"
                size="sm"
                loading={saving}
              >
                <Save className="h-4 w-4" />
                <span>Salvar alterações</span>
              </Button>
            </div>
          )
        }
      >
        {task && (
          <div className="space-y-5">
            {/* Atalhos rápidos de vínculo */}
            {(linkedCompany || linkedProject) && (
              <div className="flex flex-wrap gap-2">
                {linkedCompany && (
                  <Link
                    href={`/clientes/${linkedCompany.id}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-soft)] px-3 py-1 type-label text-[var(--primary)]"
                  >
                    <Building2 className="h-3.5 w-3.5" />
                    <span>{linkedCompany.name}</span>
                  </Link>
                )}
                {linkedProject && (
                  <Link
                    href="/producao"
                    onClick={onClose}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-1 type-label text-[var(--text)]"
                  >
                    <FolderKanban className="h-3.5 w-3.5" />
                    <span>{linkedProject.client_name}</span>
                  </Link>
                )}
              </div>
            )}

            <form
              id="task-detail-form"
              onSubmit={handleSave}
              className="space-y-4"
            >
              <FieldWrapper label="Título" required>
                <TextInput
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </FieldWrapper>

              <FieldWrapper label="Descrição">
                <TextareaInput
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhes, links ou observações..."
                />
              </FieldWrapper>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Status">
                  <SelectInput
                    value={status}
                    onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  >
                    {TASK_STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Prioridade">
                  <SelectInput
                    value={priority}
                    onChange={(e) =>
                      setPriority(e.target.value as TaskPriority)
                    }
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FieldWrapper label="Prazo">
                  <TextInput
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="tabular-nums"
                  />
                </FieldWrapper>
                <FieldWrapper label="Hora">
                  <TextInput
                    type="time"
                    value={dueTime}
                    onChange={(e) => setDueTime(e.target.value)}
                    className="tabular-nums"
                  />
                </FieldWrapper>
                <FieldWrapper label="Estimativa (min)">
                  <TextInput
                    type="number"
                    min="5"
                    step="5"
                    value={estimateMinutes}
                    onChange={(e) => setEstimateMinutes(e.target.value)}
                    className="tabular-nums"
                  />
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Empresa">
                  <SelectInput
                    value={companyId}
                    onChange={(e) => setCompanyId(e.target.value)}
                  >
                    <option value="">Sem empresa</option>
                    {effectiveCompanies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>

                <FieldWrapper label="Projeto">
                  <SelectInput
                    value={projectId}
                    onChange={(e) => setProjectId(e.target.value)}
                  >
                    <option value="">Sem projeto</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.client_name} · {p.project_type}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FieldWrapper label="Recorrência">
                  <SelectInput
                    value={recurrence}
                    onChange={(e) =>
                      setRecurrence(e.target.value as TaskRecurrence)
                    }
                  >
                    {TASK_RECURRENCES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </SelectInput>
                </FieldWrapper>
                <FieldWrapper label="Etiquetas (vírgula)">
                  <TextInput
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                  />
                </FieldWrapper>
              </div>
            </form>

            {/* Checklist */}
            <div className="pt-4 border-t border-[var(--border)] space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="type-card-title text-[var(--text)]">
                  Checklist de subtarefas (
                  {task.checklist.filter((i) => i.done).length}/
                  {task.checklist.length})
                </h3>
                {task.recurrence !== "nenhuma" && (
                  <span className="inline-flex items-center gap-1 type-label text-[var(--primary)]">
                    <Repeat className="h-3.5 w-3.5" />
                    Recorrente ({task.recurrence})
                  </span>
                )}
              </div>

              <div className="space-y-1">
                {task.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 hover:bg-[var(--surface-muted)]"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChecklist(item.id)}
                      className="flex flex-1 items-center gap-2.5 text-left cursor-pointer min-w-0"
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          item.done
                            ? "bg-[var(--primary)] border-transparent text-[var(--primary-fg)]"
                            : "border-[var(--border-strong)] bg-[var(--bg-input)]"
                        }`}
                      >
                        {item.done && <Check className="h-3 w-3" />}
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
                      onClick={() => removeSubtask(item.id)}
                      aria-label={`Remover subtarefa ${item.label}`}
                      className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <TextInput
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                  placeholder="Nova subtarefa..."
                />
                <Button variant="secondary" size="sm" onClick={addSubtask}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Histórico simples */}
            <div className="pt-4 border-t border-[var(--border)] space-y-2">
              <h3 className="type-card-title text-[var(--text)]">Histórico</h3>
              <div className="space-y-1.5">
                {(task.history ?? []).length === 0 ? (
                  <p className="type-label text-[var(--text-muted)]">
                    Criada em {formatDateTimeBR(task.created_at)}
                  </p>
                ) : (
                  (task.history ?? []).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 type-label text-[var(--text-muted)]"
                    >
                      <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
                        <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        {entry.action}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {formatDateTimeBR(entry.at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </SideDrawer>

      <ConfirmDialog
        open={confirmDelete && Boolean(task)}
        title="Excluir tarefa"
        recordName={task?.title ?? ""}
        description="Você poderá desfazer esta exclusão por alguns segundos após confirmar."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          if (!task) return;
          await deleteTask(task.id);
          setConfirmDelete(false);
          onClose();
        }}
      />
    </>
  );
}
