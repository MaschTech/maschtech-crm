"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCRM } from "@/context/CRMContext";
import type { Company, LeadStage } from "@/types/database";
import { KanbanBoard } from "@/components/KanbanBoard";
import { LogInteractionModal } from "@/components/LogInteractionModal";
import { LossReasonModal } from "@/components/LossReasonModal";
import { CloseLeadFlowModal } from "@/components/CloseLeadFlowModal";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { formatCurrencyCompact } from "@/lib/format";

function ProspeccaoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    effectiveCompanies,
    interactions,
    projects,
    services,
    updateCompany,
    createInteraction,
    openNewLeadModal,
    startProposalFromCompany,
  } = useCRM();

  const [onlyFollowups, setOnlyFollowups] = useState(
    searchParams.get("followups") === "1"
  );
  const [contactCompany, setContactCompany] = useState<Company | null>(null);
  const [losingCompany, setLosingCompany] = useState<Company | null>(null);
  const [closingCompany, setClosingCompany] = useState<Company | null>(null);

  useEffect(() => {
    if (searchParams.get("followups") === "1") {
      setOnlyFollowups(true);
    }
  }, [searchParams]);

  async function handleMoveCompany(company: Company, newStage: LeadStage) {
    if (newStage === "perdido") {
      setLosingCompany(company);
      return;
    }
    await updateCompany(company.id, { stage: newStage });
    if (newStage === "fechado") {
      setClosingCompany({ ...company, stage: "fechado" });
    }
  }

  const activeLeads = effectiveCompanies.filter(
    (c) => c.stage !== "fechado" && c.stage !== "perdido"
  );
  const pipelineVal = activeLeads.reduce(
    (acc, c) => acc + Number(c.setup_value || 0) + Number(c.monthly_value || 0),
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
        companies={effectiveCompanies}
        interactions={interactions}
        projects={projects}
        onlyFollowups={onlyFollowups}
        onToggleOnlyFollowups={() => setOnlyFollowups((v) => !v)}
        onMoveCompany={handleMoveCompany}
        onOpenCompany={(company) => router.push(`/clientes/${company.id}`)}
        onOpenNewLead={(stage) => openNewLeadModal(stage ?? "mapeado")}
        onLogContact={(company) => setContactCompany(company)}
        onConvertToProduction={(company) => setClosingCompany(company)}
        onGenerateProposal={startProposalFromCompany}
      />

      <LogInteractionModal
        open={Boolean(contactCompany)}
        companyId={contactCompany?.id ?? null}
        companyName={contactCompany?.name ?? ""}
        onClose={() => setContactCompany(null)}
        onSubmit={createInteraction}
      />

      <LossReasonModal
        open={Boolean(losingCompany)}
        companyName={losingCompany?.name ?? ""}
        onClose={() => setLosingCompany(null)}
        onConfirm={async (reason) => {
          if (!losingCompany) return;
          await updateCompany(losingCompany.id, {
            stage: "perdido",
            loss_reason: reason,
          });
          setLosingCompany(null);
        }}
      />

      <CloseLeadFlowModal
        company={closingCompany}
        services={services}
        onClose={() => setClosingCompany(null)}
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
