"use client";

import { useCRM } from "@/context/CRMContext";
import { ProjectsSection } from "@/components/ProjectsSection";
import { formatCurrencyCompact } from "@/lib/format";

export default function ProducaoPage() {
  const {
    projects,
    tasks,
    clients,
    openNewProjectModal,
    openNewTaskModal,
    updateProject,
    deleteProject,
    setCompletingProject,
  } = useCRM();

  const activeProjects = projects.filter(
    (p) => p.status !== "concluido" && p.status !== "entregue"
  );
  const totalSetup = activeProjects.reduce(
    (acc, p) => acc + Number(p.setup_value || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Produção</h1>
        <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
          {activeProjects.length}{" "}
          {activeProjects.length === 1 ? "projeto ativo" : "projetos ativos"} ·{" "}
          {formatCurrencyCompact(totalSetup)} em setup
        </p>
      </div>

      <ProjectsSection
        projects={projects}
        tasks={tasks}
        clients={clients}
        onOpenNewProject={() => openNewProjectModal()}
        onEditProject={(project) => openNewProjectModal({ project })}
        onUpdateProject={updateProject}
        onDeleteProject={deleteProject}
        onOpenCompleteModal={(project) => setCompletingProject(project)}
        onNewTaskForProject={(project) =>
          openNewTaskModal({
            projectId: project.id,
            companyId: project.company_id ?? undefined,
          })
        }
      />
    </div>
  );
}
