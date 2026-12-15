"use client";

import { useCRM } from "@/context/CRMContext";
import { ServiceCatalogSection } from "@/components/ServiceCatalogSection";

export default function CardapioPage() {
  const {
    financeSettings,
    fixedCosts,
    services,
    createService,
    updateService,
    deleteService,
    startProposalFromService,
  } = useCRM();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Cardápio</h1>
        <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
          {services.filter((s) => s.active).length} serviços ativos · fonte única para Produção e Propostas
        </p>
      </div>

      <ServiceCatalogSection
        settings={financeSettings}
        fixedCosts={fixedCosts}
        services={services}
        onCreateService={createService}
        onUpdateService={updateService}
        onDeleteService={deleteService}
        onUseInNewProposal={startProposalFromService}
      />
    </div>
  );
}
