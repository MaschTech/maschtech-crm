"use client";

import { Wallet } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ContasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Contas do mês</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Controle real de caixa: contas a pagar, contas a receber e saldo do mês
        </p>
      </div>

      <EmptyState
        bordered
        icon={Wallet}
        title="Módulo de Contas do mês pronto para a Fase 5"
        description="A rota /contas já está ativa e navegável por URL, sidebar e busca rápida Ctrl+K."
      />
    </div>
  );
}
