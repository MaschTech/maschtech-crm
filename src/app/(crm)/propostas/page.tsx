"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import type { Proposal, ProposalStatus } from "@/types/database";
import { addDaysISO } from "@/lib/format";
import { ProposalsListView } from "@/components/ProposalsListView";
import { ProposalsSection } from "@/components/ProposalsSection";
import { ApproveProposalFlowModal } from "@/components/ApproveProposalFlowModal";
import { PageSkeleton } from "@/components/ui/Skeleton";

function PropostasContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    financeSettings,
    fixedCosts,
    services,
    leads,
    effectiveCompanies,
    proposals,
    proposalDraftSeed,
    clearProposalDraftSeed,
    createProposal,
    updateProposal,
    deleteProposal,
    pushToast,
  } = useCRM();

  const [builderMode, setBuilderMode] = useState(
    searchParams.get("nova") === "1" || Boolean(proposalDraftSeed)
  );
  const [approvingProposal, setApprovingProposal] = useState<Proposal | null>(
    null
  );

  useEffect(() => {
    if (searchParams.get("nova") === "1" || proposalDraftSeed) {
      setBuilderMode(true);
    }
  }, [searchParams, proposalDraftSeed]);

  async function handleDuplicate(prop: Proposal) {
    const created = await createProposal({
      company_id: prop.company_id ?? null,
      lead_id: prop.lead_id,
      client_name: prop.client_name,
      company_name: `${prop.company_name} (Cópia)`,
      status: "rascunho",
      options_json: (prop.options_json ?? []).map((o) => ({ ...o })),
      negotiation_notes: prop.negotiation_notes,
      valid_until: addDaysISO(7),
    });
    if (created) {
      pushToast("success", `Proposta duplicada como rascunho.`);
      router.push(`/propostas/${created.id}`);
    }
  }

  async function handleQuickStatusChange(
    prop: Proposal,
    nextStatus: ProposalStatus
  ) {
    await updateProposal(prop.id, { status: nextStatus });
    if (nextStatus === "aprovada" && prop.status !== "aprovada") {
      setApprovingProposal({ ...prop, status: "aprovada" });
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {builderMode && (
          <button
            type="button"
            onClick={() => {
              setBuilderMode(false);
              router.replace("/propostas");
            }}
            className="inline-flex items-center gap-1.5 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para lista de Propostas
          </button>
        )}
        <h1 className="type-page-title text-[var(--text)]">
          {builderMode ? "Nova proposta" : "Propostas"}
        </h1>
        <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
          {proposals.length}{" "}
          {proposals.length === 1 ? "proposta salva" : "propostas salvas"} ·
          validade padrão 7 dias
        </p>
      </div>

      {builderMode ? (
        <ProposalsSection
          settings={financeSettings}
          fixedCosts={fixedCosts}
          services={services}
          leads={leads}
          companies={effectiveCompanies}
          proposals={proposals}
          draftSeed={proposalDraftSeed}
          onClearDraftSeed={clearProposalDraftSeed}
          onCreateProposal={createProposal}
          onUpdateProposal={updateProposal}
          onDeleteProposal={deleteProposal}
          onNotify={(type, msg) => pushToast(type, msg)}
          onApprovedProposal={(prop) => setApprovingProposal(prop)}
        />
      ) : (
        <ProposalsListView
          proposals={proposals}
          onNewProposal={() => setBuilderMode(true)}
          onDuplicateProposal={handleDuplicate}
          onUpdateStatus={handleQuickStatusChange}
          onDeleteProposal={deleteProposal}
        />
      )}

      <ApproveProposalFlowModal
        proposal={approvingProposal}
        onClose={() => setApprovingProposal(null)}
      />
    </div>
  );
}

export default function PropostasPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PropostasContent />
    </Suspense>
  );
}
