"use client";

import { useCRM } from "@/context/CRMContext";
import { ProposalsSection } from "@/components/ProposalsSection";

export default function PropostasPage() {
  const {
    financeSettings,
    fixedCosts,
    services,
    leads,
    proposals,
    proposalDraftSeed,
    clearProposalDraftSeed,
    createProposal,
    updateProposal,
    deleteProposal,
    pushToast,
  } = useCRM();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Propostas</h1>
        <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
          {proposals.length}{" "}
          {proposals.length === 1 ? "proposta salva" : "propostas salvas"} ·
          validade padrão 7 dias
        </p>
      </div>

      <ProposalsSection
        settings={financeSettings}
        fixedCosts={fixedCosts}
        services={services}
        leads={leads}
        proposals={proposals}
        draftSeed={proposalDraftSeed}
        onClearDraftSeed={clearProposalDraftSeed}
        onCreateProposal={createProposal}
        onUpdateProposal={updateProposal}
        onDeleteProposal={deleteProposal}
        onNotify={(type, msg) => pushToast(type, msg)}
      />
    </div>
  );
}
