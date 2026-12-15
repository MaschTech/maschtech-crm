"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCRM } from "@/context/CRMContext";
import type { Company } from "@/types/database";
import { ExecutiveKPIs } from "@/components/ExecutiveKPIs";
import { OverviewSection } from "@/components/OverviewSection";
import { LogInteractionModal } from "@/components/LogInteractionModal";
import { MiniFlowChart } from "@/components/MiniFlowChart";
import { TaskDetailDrawer } from "@/components/TaskDetailDrawer";

export default function HojePage() {
  const router = useRouter();
  const {
    effectiveCompanies,
    tasks,
    projects,
    clients,
    tickets,
    accounts,
    proposals,
    financeSettings,
    fixedCosts,
    openNewTaskModal,
    createInteraction,
    toggleTaskComplete,
    togglePayment,
    toggleAccountPaid,
    toggleTicketStatus,
  } = useCRM();

  const [contactCompany, setContactCompany] = useState<Company | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const selectedTask = selectedTaskId
    ? tasks.find((t) => t.id === selectedTaskId) ?? null
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Hoje</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Painel do dia: follow-ups, tarefas, próximos 7 dias, cobranças e chamados
        </p>
      </div>

      {/* Faixa de KPIs: exclusiva da tela Hoje */}
      <ExecutiveKPIs
        companies={effectiveCompanies}
        projects={projects}
        clients={clients}
        tasks={tasks}
        accounts={accounts}
        onNavigateHref={(href) => router.push(href)}
      />

      <OverviewSection
        companies={effectiveCompanies}
        tasks={tasks}
        projects={projects}
        clients={clients}
        tickets={tickets}
        accounts={accounts}
        proposals={proposals}
        onNavigateHref={(href) => router.push(href)}
        onLogContact={(company) => setContactCompany(company)}
        onToggleTaskComplete={toggleTaskComplete}
        onOpenTask={(task) => setSelectedTaskId(task.id)}
        onNewTask={() => openNewTaskModal()}
        onTogglePayment={togglePayment}
        onToggleAccountPaid={toggleAccountPaid}
        onResolveTicket={toggleTicketStatus}
      />

      <MiniFlowChart
        accounts={accounts}
        clients={clients}
        financeSettings={financeSettings}
        fixedCosts={fixedCosts}
        mode="realizado_mrr"
      />

      <LogInteractionModal
        open={Boolean(contactCompany)}
        companyId={contactCompany?.id ?? null}
        companyName={contactCompany?.name ?? ""}
        onClose={() => setContactCompany(null)}
        onSubmit={createInteraction}
      />

      <TaskDetailDrawer
        task={selectedTask}
        onClose={() => setSelectedTaskId(null)}
      />
    </div>
  );
}
