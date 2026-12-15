"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  GitBranch,
  Globe,
  Pencil,
  Plus,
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
import { APPLE_FAST, APPLE_SPRING } from "@/lib/motion";
import { EmptyState } from "./ui/EmptyState";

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
  const [filterStatus, setFilterStatus] = useState<
    "em_producao" | "concluido" | "all"
  >("em_producao");
  const [newTaskInputs, setNewTaskInputs] = useState<Record<string, string>>(
    {}
  );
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
      {/* Responsive Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="inline-flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-1 self-start overflow-x-auto max-w-full no-scrollbar">
          {(
            [
              { id: "em_producao", label: "Em produção", count: activeCount },
              { id: "concluido", label: "Entregues", count: doneCount },
              { id: "all", label: "Todos", count: projects.length },
            ] as const
          ).map((tab) => {
            const active = filterStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`relative shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="projects-filter-pill"
                    transition={APPLE_SPRING}
                    className="absolute inset-0 rounded-md bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)]"
                  />
                )}
                <span className="relative z-10">
                  {tab.label}{" "}
                  <span className="ml-1 font-mono text-[10px] opacity-75">
                    {tab.count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onOpenNewProject}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Novo projeto</span>
        </motion.button>
      </div>

      {/* Empty State */}
      {visibleProjects.length === 0 ? (
        <EmptyState
          bordered
          icon={FolderKanban}
          title={
            filterStatus === "em_producao"
              ? "Nenhum projeto em produção"
              : "Nenhum projeto neste filtro"
          }
          description="Crie um novo projeto de entrega ou converta um lead fechado direto no funil comercial."
          action={
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onOpenNewProject}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3.5 py-2 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Criar projeto</span>
            </motion.button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {visibleProjects.map((project) => {
            const daysLeft = diffDaysFromToday(project.due_date) ?? 0;
            const totalItems = project.checklist.length;
            const completedItems = project.checklist.filter(
              (c) => c.done
            ).length;
            const progressPct =
              totalItems > 0
                ? Math.round((completedItems / totalItems) * 100)
                : 0;

            const isCompleted = project.status === "concluido";
            const deadlineStyle = isCompleted
              ? {
                  color: "var(--status-ok-text)",
                  backgroundColor: "var(--status-ok-bg)",
                  borderColor: "var(--status-ok-border)",
                }
              : daysLeft < 0
              ? {
                  color: "var(--status-danger-text)",
                  backgroundColor: "var(--status-danger-bg)",
                  borderColor: "var(--status-danger-border)",
                }
              : daysLeft <= 5
              ? {
                  color: "var(--status-warn-text)",
                  backgroundColor: "var(--status-warn-bg)",
                  borderColor: "var(--status-warn-border)",
                }
              : {
                  color: "var(--status-ok-text)",
                  backgroundColor: "var(--status-ok-bg)",
                  borderColor: "var(--status-ok-border)",
                };

            const barColor =
              !isCompleted && daysLeft < 0
                ? "var(--status-danger-text)"
                : !isCompleted && daysLeft <= 5
                ? "var(--status-warn-text)"
                : "var(--text-primary)";

            const githubHref = normalizeUrl(project.github_url);
            const stagingHref = normalizeUrl(project.staging_url);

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
                    !isCompleted && daysLeft < 0
                      ? "var(--status-danger-border)"
                      : undefined,
                }}
              >
                <div className="space-y-4">
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                          {project.client_name}
                        </h3>
                        <span className="rounded-md bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          {project.project_type}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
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
                      <span
                        className="rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium"
                        style={deadlineStyle}
                      >
                        {isCompleted
                          ? "Entregue"
                          : daysLeft < 0
                          ? `${Math.abs(daysLeft)}d atraso`
                          : daysLeft === 0
                          ? "HOJE"
                          : `${daysLeft}d`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        title="Editar projeto"
                        aria-label={`Editar ${project.client_name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px] text-[var(--text-muted)]">
                      <span>
                        Etapas: {completedItems}/{totalItems}
                      </span>
                      <span>{progressPct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                      <motion.div
                        initial={false}
                        animate={{ width: `${progressPct}%` }}
                        transition={APPLE_FAST}
                        className="h-full rounded-full"
                        style={{ backgroundColor: barColor }}
                      />
                    </div>
                  </div>

                  {/* Checklist */}
                  <div className="space-y-1">
                    {project.checklist.map((item) => (
                      <div
                        key={item.id}
                        className="group flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-[var(--bg-subtle)] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(project, item.id)}
                          className="flex flex-1 items-center gap-2.5 text-left cursor-pointer min-w-0"
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                              item.done
                                ? "bg-[var(--accent-bg)] border-transparent text-[var(--accent-fg)]"
                                : "border-[var(--border-strong)] bg-[var(--bg-input)]"
                            }`}
                          >
                            {item.done && (
                              <Check className="h-3 w-3 stroke-[2.5]" />
                            )}
                          </span>
                          <span
                            className={`text-xs transition-colors truncate ${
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
                          title="Remover etapa"
                          aria-label={`Remover etapa ${item.label}`}
                          className="opacity-65 sm:opacity-0 sm:group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer shrink-0"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}

                    {!isCompleted && (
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
                          placeholder="Adicionar etapa..."
                          className="crm-input flex-1 rounded-lg px-2.5 py-1.5 text-xs"
                        />
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => addChecklistItem(project)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] transition-colors cursor-pointer"
                          title="Adicionar"
                          aria-label="Adicionar etapa"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </motion.button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Responsive Footer */}
                <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {githubHref ? (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <GitBranch className="h-3 w-3" />
                        <span>GitHub</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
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
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] px-2 py-1 text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <Globe className="h-3 w-3" />
                        <span>Homologação</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEditProject(project)}
                        className="inline-flex items-center gap-1 rounded-md border border-dashed border-[var(--border-hairline)] px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <Globe className="h-3 w-3" />
                        <span>+ URL</span>
                      </button>
                    )}

                    {deletingId === project.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteProject(project.id);
                          setDeletingId(null);
                        }}
                        className="rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer"
                        style={{
                          color: "var(--status-danger-text)",
                          backgroundColor: "var(--status-danger-bg)",
                          borderColor: "var(--status-danger-border)",
                        }}
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeletingId(project.id)}
                        title="Excluir projeto"
                        aria-label={`Excluir ${project.client_name}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {!isCompleted && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => onOpenCompleteModal(project)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] px-3 py-1.5 font-display text-[11px] font-semibold text-[var(--accent-fg)] transition cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Concluir e mover para recorrente</span>
                    </motion.button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
