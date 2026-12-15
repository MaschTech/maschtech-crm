"use client";

import { useCRM } from "@/context/CRMContext";
import { DreSimulatorSection } from "@/components/DreSimulatorSection";

export default function DrePage() {
  const {
    financeSettings,
    fixedCosts,
    services,
    clients,
    accounts,
    saveFinanceSettings,
  } = useCRM();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">DRE &amp; Meta</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Resultado realizado de Contas do mês, ponto de equilíbrio, projeção de 6 clientes e evolução do MRR
        </p>
      </div>

      <DreSimulatorSection
        settings={financeSettings}
        fixedCosts={fixedCosts}
        services={services}
        clients={clients}
        accounts={accounts}
        onSaveSettings={saveFinanceSettings}
      />
    </div>
  );
}
