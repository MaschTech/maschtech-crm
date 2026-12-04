"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  GitBranch,
  Globe,
  Pencil,
  Plus,
  Rocket,
  Trash2,
  X,
} from "lucide-react";
import type { ChecklistItem, Project } from "@/types/database";
import {
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateBR,
  normalizeUrl,
} from "@/lib/format";

interface ProjectsSectionProps {
  projects: Project[];
  onOpenNewProject: () => void;
  onEditProject: (project: Project) => void;
  onUpdateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onOpenCompleteModal: (project: Project) => void;
}

export function ProjectsSection({
  projects,
  onOpenNewProject,
  onEditProject,
  onUpdateProject,
  onDeleteProject,
  onOpenCompleteModal,
}: ProjectsSectionProps) {
  const [filterStatus, setFilterStatus] = useState<"em_producao" | "concluido" | "all">(
    "em_producao"
  );
  const [newTaskInputs, setNewTaskInputs] = useState<Record<string, string>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const visibleProjects = projects
    .filter((p) => {
      if (filterStatus === "all") return true;
      return p.status === filterStatus;
    })
    .sort((a, b) => {
      if (a.status === "em_producao" && b.status !== "em_producao") return -1;
      if (a.status !== "em_producao" && b.status === "em_producao") return 1;
      return a.due_date.localeCompare(b.due_date);
    });

  const activeCount = projects.filter((p) => p.status === "em_producao").length;
  const doneCount = projects.filter((p) => p.status === "concluido").length;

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

  return (
    <div className="space-y-4">
      {/* Header & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-1 self-start">
          <button
            type="button"
            onClick={() => setFilterStatus("em_producao")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              filterStatus === "em_producao"
                ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Em Produção{" "}
            <span className="ml-1 font-mono text-[10px] opacity-75">
              {activeCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("concluido")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              filterStatus === "concluido"
                ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Entregues{" "}
            <span className="ml-1 font-mono text-[10px] opacity-75">
              {doneCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
              filterStatus === "all"
                ? "bg-[var(--bg-surface-hover)] text-[var(--text-primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Todos
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNewProject}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] px-3.5 py-2 text-xs font-semibold text-zinc-950 shadow-[0_4px_16px_rgba(16,185,129,0.25)] transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo Projeto</span>
        </button>
      </div>

      {/* Empty State */}
      {visibleProjects.length === 0 ? (
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-dashed border-[var(--border-strong)] py-14 px-6 text-center">
          <Rocket className="mx-auto h-8 w-8 text-[var(--text-muted)]/60 mb-3" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            {filterStatus === "em_producao"
              ? "Nenhum projeto em produção no momento"
              : "Nenhum projeto encontrado neste filtro"}
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)] max-w-md mx-auto">
            Cadastre um novo projeto diretamente ou converta um lead da coluna
            &ldquo;Fechado&rdquo; no Funil de Prospecção.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {visibleProjects.map((project, index) => {
            const daysLeft = diffDaysFromToday(project.due_date) ?? 0;
            const totalItems = project.checklist.length;
            const completedItems = project.checklist.filter((c) => c.done).length;
            const progressPct =
              totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

            const isCompleted = project.status === "concluido";
            const deadlineTone: "emerald" | "amber" | "red" = isCompleted
              ? "emerald"
              : daysLeft < 0
              ? "red"
              : daysLeft <= 5
              ? "amber"
              : "emerald";

            const badgeClass =
              deadlineTone === "red"
                ? "bg-red-500/15 text-red-400 border-red-500/30"
                : deadlineTone === "amber"
                ? "bg-amber-500/15 text-amber-400 border-amber-500/30"
                : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";

            const barClass =
              deadlineTone === "red"
                ? "bg-red-500"
                : deadlineTone === "amber"
                ? "bg-amber-500"
                : "bg-emerald-500";

            const githubHref = normalizeUrl(project.github_url);
            const stagingHref = normalizeUrl(project.staging_url);

            return (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: index * 0.03 }}
                className={`rounded-2xl bg-[var(--bg-surface)] border p-5 flex flex-col justify-between gap-4 transition ${
                  deadlineTone === "red" && !isCompleted
                    ? "border-red-500/35"
                    : "border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                }`}
              >
                {/* Top Info */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                          {project.client_name}
                        </h3>
                        <span className="inline-flex items-center rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          {project.project_type}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                        {project.decision_maker && (
                          <span>{project.decision_maker}</span>
                        )}
                        {project.decision_maker && <span>•</span>}
                        <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                          Setup {formatCurrencyCompact(Number(project.setup_value || 0))}
                        </span>
                        {Number(project.monthly_value || 0) > 0 && (
                          <span className="font-mono text-[11px] text-emerald-500">
                            + {formatCurrencyCompact(Number(project.monthly_value))}/mês
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Deadline Countdown Badge */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono text-xs font-medium ${badgeClass}`}
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Entregue</span>
                          </>
                        ) : (
                          <>
                            {deadlineTone === "red" ? (
                              <AlertTriangle className="h-3.5 w-3.5" />
                            ) : (
                              <CalendarClock className="h-3.5 w-3.5" />
                            )}
                            {daysLeft < 0
                              ? `${Math.abs(daysLeft)}d atrasado`
                              : daysLeft === 0
                              ? "Entrega HOJE"
                              : `${daysLeft}d restantes`}
                          </>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        title="Editar projeto"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar & Promised Date */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[var(--text-secondary)]">
                        Progresso da entrega (
                        <span className="font-mono">
                          {completedItems}/{totalItems}
                        </span>
                        )
                      </span>
                      <span className="font-mono text-[var(--text-muted)]">
                        Prazo:{" "}
                        <strong className="text-[var(--text-primary)]">
                          {formatDateBR(project.due_date)}
                        </strong>{" "}
                        • {progressPct}%
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-subtle)] border border-[var(--border-hairline)] overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        className={`h-full rounded-full ${barClass}`}
                      />
                    </div>
                  </div>

                  {/* Customizable Checklist */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                      Checklist Operacional
                    </p>
                    <div className="space-y-1">
                      {project.checklist.map((item) => (
                        <div
                          key={item.id}
                          className="group flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 hover:bg-[var(--bg-subtle)] transition"
                        >
                          <button
                            type="button"
                            onClick={() => toggleChecklistItem(project, item.id)}
                            className="flex flex-1 items-center gap-2.5 text-left cursor-pointer"
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition ${
                                item.done
                                  ? "bg-emerald-500 border-emerald-500 text-zinc-950"
                                  : "border-[var(--border-strong)] bg-[var(--bg-input)]"
                              }`}
                            >
                              {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <span
                              className={`text-xs transition ${
                                item.done
                                  ? "line-through text-[var(--text-muted)]"
                                  : "text-[var(--text-primary)]"
                              }`}
                            >
                              {item.label}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => removeChecklistItem(project, item.id)}
                            title="Remover item"
                            className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-400 transition cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* Inline Add Checklist Item */}
                    {!isCompleted && (
                      <div className="flex items-center gap-2 pt-1">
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
                          placeholder="Adicionar etapa personalizada ao checklist..."
                          className="flex-1 rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/50"
                        />
                        <button
                          type="button"
                          onClick={() => addChecklistItem(project)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)] transition cursor-pointer"
                          title="Adicionar etapa"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer: Quick Links & Complete Action */}
                <div className="pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {githubHref ? (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                      >
                        <GitBranch className="h-3.5 w-3.5" />
                        <span>GitHub</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                      >
                        <GitBranch className="h-3 w-3" />
                        <span>+ GitHub</span>
                      </button>
                    )}

                    {stagingHref ? (
                      <a
                        href={stagingHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                      >
                        <Globe className="h-3.5 w-3.5 text-emerald-500" />
                        <span>Homologação</span>
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-[var(--border-hairline)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                      >
                        <Globe className="h-3 w-3" />
                        <span>+ Vercel URL</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {deletingId === project.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteProject(project.id);
                          setDeletingId(null);
                        }}
                        className="rounded-xl bg-red-500/15 border border-red-500/40 px-2.5 py-1.5 text-[11px] font-medium text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(project.id)}
                        title="Excluir projeto"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-red-400 hover:border-red-500/30 transition cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => onOpenCompleteModal(project)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] px-3 py-1.5 text-xs font-semibold text-zinc-950 shadow-[0_4px_14px_rgba(16,185,129,0.25)] transition cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Concluir Entrega &amp; Ativar Recorrência</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
