"use client";

import { useCRM } from "@/context/CRMContext";
import { DreSimulatorSection } from "@/components/DreSimulatorSection";

export default function DrePage() {
  const {
    financeSettings,
    fixedCosts,
    services,
    clients,
    saveFinanceSettings,
  } = useCRM();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">DRE &amp; Meta</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Meta de 6 clientes recorrentes, ocupação de tempo e resultado mensal
        </p>
      </div>

      <DreSimulatorSection
        settings={financeSettings}
        fixedCosts={fixedCosts}
        services={services}
        clients={clients}
        onSaveSettings={saveFinanceSettings}
      />
    </div>
  );
}
