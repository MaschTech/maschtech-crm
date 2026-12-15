"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, X } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import {
  TASK_PRIORITIES,
  TASK_RECURRENCES,
  TASK_STATUSES,
  type ChecklistItem,
  type TaskPriority,
  type TaskRecurrence,
  type TaskStatus,
} from "@/types/database";
import { getTodayISO } from "@/lib/format";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";

export function TaskFormModal() {
  const {
    newTaskOpen,
    newTaskDefaults,
    closeNewTaskModal,
    effectiveCompanies,
    projects,
    createTask,
  } = useCRM();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("a_fazer");
  const [priority, setPriority] = useState<TaskPriority>("media");
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [dueTime, setDueTime] = useState("");
  const [estimateMinutes, setEstimateMinutes] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [recurrence, setRecurrence] = useState<TaskRecurrence>("nenhuma");
  const [tagsInput, setTagsInput] = useState("");
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newSubtask, setNewSubtask] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!newTaskOpen) return;
    setTitle("");
    setDescription("");
    setStatus("a_fazer");
    setPriority("media");
    setDueDate(getTodayISO());
    setDueTime("");
    setEstimateMinutes("");
    setCompanyId(newTaskDefaults.companyId ?? "");
    setProjectId(newTaskDefaults.projectId ?? "");
    setRecurrence("nenhuma");
    setTagsInput("");
    setChecklist([]);
    setNewSubtask("");
  }, [newTaskOpen, newTaskDefaults]);

  function addSubtask() {
    const clean = newSubtask.trim();
    if (!clean) return;
    setChecklist((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.random()}`, label: clean, done: false },
    ]);
    setNewSubtask("");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const tags = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const created = await createTask({
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        due_date: dueDate || null,
        due_time: dueTime || null,
        estimate_minutes: estimateMinutes ? Number(estimateMinutes) : null,
        tags,
        checklist,
        company_id: companyId || null,
        project_id: projectId || null,
        recurrence,
        history: [
          {
            id: String(Date.now()),
            action: "Tarefa criada",
            at: new Date().toISOString(),
          },
        ],
        completed_at: status === "concluida" ? new Date().toISOString() : null,
      });

      if (created) closeNewTaskModal();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={newTaskOpen}
      onClose={closeNewTaskModal}
      title="Nova tarefa"
      subtitle="Defina prazo, prioridade, subtarefas e vínculo opcional com empresa ou projeto"
      maxWidthClass="max-w-lg"
      footer={
        <>
          <Button variant="secondary" onClick={closeNewTaskModal}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="new-task-form"
            variant="primary"
            loading={submitting}
          >
            <Plus className="h-4 w-4" />
            <span>Criar tarefa</span>
          </Button>
        </>
      }
    >
      <form id="new-task-form" onSubmit={handleSubmit} className="space-y-4">
        <FieldWrapper label="Título da tarefa" required>
          <TextInput
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Revisar landing page e publicar domínio"
          />
        </FieldWrapper>

        <FieldWrapper label="Descrição">
          <TextareaInput
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Contexto ou critérios de entrega..."
          />
        </FieldWrapper>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Recorrência">
            <SelectInput
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
            >
              {TASK_RECURRENCES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FieldWrapper label="Prazo (data)">
            <TextInput
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Hora (opcional)">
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
              placeholder="Ex: 30"
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Empresa (opcional)">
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

          <FieldWrapper label="Projeto (opcional)">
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

        <FieldWrapper
          label="Etiquetas"
          hint="Separe por vírgula (ex.: comercial, design, urgente)"
        >
          <TextInput
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="comercial, entrega"
          />
        </FieldWrapper>

        {/* Subtarefas iniciais */}
        <div className="space-y-2">
          <p className="type-label text-[var(--text-muted)]">
            Checklist de subtarefas ({checklist.length})
          </p>
          {checklist.length > 0 && (
            <div className="space-y-1.5">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-1.5"
                >
                  <span className="type-secondary text-[var(--text)] truncate">
                    {item.label}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setChecklist((prev) =>
                        prev.filter((i) => i.id !== item.id)
                      )
                    }
                    aria-label={`Remover subtarefa ${item.label}`}
                    className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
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
              placeholder="Adicionar subtarefa e apertar Enter..."
            />
            <Button variant="secondary" size="sm" onClick={addSubtask}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}
