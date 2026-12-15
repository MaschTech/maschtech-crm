"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useCRM } from "@/context/CRMContext";
import { KanbanBoard } from "@/components/KanbanBoard";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { formatCurrencyCompact } from "@/lib/format";

function ProspeccaoContent() {
  const searchParams = useSearchParams();
  const {
    leads,
    projects,
    moveLead,
    setSelectedLeadId,
    openNewLeadModal,
    openNewProjectModal,
    startProposalFromLead,
  } = useCRM();

  const [onlyFollowups, setOnlyFollowups] = useState(
    searchParams.get("followups") === "1"
  );

  useEffect(() => {
    if (searchParams.get("followups") === "1") {
      setOnlyFollowups(true);
    }
  }, [searchParams]);

  const activeLeads = leads.filter(
    (l) => l.stage !== "fechado" && l.stage !== "perdido"
  );
  const pipelineVal = activeLeads.reduce(
    (acc, l) => acc + Number(l.setup_value || 0) + Number(l.monthly_value || 0),
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Prospecção</h1>
        <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
          {activeLeads.length}{" "}
          {activeLeads.length === 1 ? "lead ativo" : "leads ativos"} ·{" "}
          {formatCurrencyCompact(pipelineVal)} em pipeline
        </p>
      </div>

      <KanbanBoard
        leads={leads}
        projects={projects}
        onlyFollowups={onlyFollowups}
        onToggleOnlyFollowups={() => setOnlyFollowups((v) => !v)}
        onMoveLead={moveLead}
        onSelectLead={(lead) => setSelectedLeadId(lead.id)}
        onOpenNewLead={(stage) => openNewLeadModal(stage ?? "mapeado")}
        onConvertLeadToProject={(lead) => openNewProjectModal({ lead })}
        onGenerateProposalFromLead={startProposalFromLead}
      />
    </div>
  );
}

export default function ProspeccaoPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProspeccaoContent />
    </Suspense>
  );
}
