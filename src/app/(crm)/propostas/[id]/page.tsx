"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { ProposalsSection } from "@/components/ProposalsSection";

export default function PropostaDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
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

  const current = proposals.find((p) => p.id === id);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link
          href="/propostas"
          className="inline-flex items-center gap-1.5 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Propostas
        </Link>
        <h1 className="type-page-title text-[var(--text)]">
          {current ? `Proposta — ${current.company_name}` : "Proposta comercial"}
        </h1>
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
