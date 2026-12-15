"use client";

import { CheckSquare } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function TarefasPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Tarefas</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Visões Lista, Quadro e Calendário integradas às empresas e projetos
        </p>
      </div>

      <EmptyState
        bordered
        icon={CheckSquare}
        title="Módulo de Tarefas pronto para a Fase 4"
        description="A rota /tarefas já está ativa e navegável por URL, sidebar e busca rápida Ctrl+K."
      />
    </div>
  );
}
