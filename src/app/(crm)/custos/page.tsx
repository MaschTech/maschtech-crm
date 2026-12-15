"use client";

import { useCRM } from "@/context/CRMContext";
import { getCurrentYearMonth } from "@/lib/format";
import { FinanceCostsSection } from "@/components/FinanceCostsSection";

export default function CustosPage() {
  const {
    financeSettings,
    fixedCosts,
    saveFinanceSettings,
    createFixedCost,
    updateFixedCost,
    deleteFixedCost,
    generateMonthlyAccountsFromFixedCosts,
  } = useCRM();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Custos &amp; Hora</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Modelo de precificação (para calcular hora-máquina e piso). Para caixa real, use Contas do mês.
        </p>
      </div>

      <FinanceCostsSection
        settings={financeSettings}
        fixedCosts={fixedCosts}
        onSaveSettings={saveFinanceSettings}
        onCreateCost={createFixedCost}
        onUpdateCost={updateFixedCost}
        onDeleteCost={deleteFixedCost}
        onGenerateMonthlyAccounts={async () => {
          await generateMonthlyAccountsFromFixedCosts(getCurrentYearMonth());
        }}
      />
    </div>
  );
}
