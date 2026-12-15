"use client";

import { useRouter } from "next/navigation";
import { useCRM } from "@/context/CRMContext";
import { ExecutiveKPIs, type ActiveTab } from "@/components/ExecutiveKPIs";
import { OverviewSection } from "@/components/OverviewSection";

function tabToHref(tab: ActiveTab, options?: { filterFollowups?: boolean }) {
  switch (tab) {
    case "overview":
      return "/hoje";
    case "pipeline":
      return options?.filterFollowups ? "/prospeccao?followups=1" : "/prospeccao";
    case "projects":
      return "/producao";
    case "recurring":
      return "/clientes?filtro=recorrentes";
    case "finance_costs":
      return "/custos";
    case "service_catalog":
      return "/cardapio";
    case "proposals":
      return "/propostas";
    case "dre_simulator":
      return "/dre";
  }
}

export default function HojePage() {
  const router = useRouter();
  const {
    leads,
    projects,
    clients,
    tickets,
    setSelectedLeadId,
    togglePayment,
    toggleTicketStatus,
  } = useCRM();

  const navigate = (tab: ActiveTab, options?: { filterFollowups?: boolean }) => {
    router.push(tabToHref(tab, options));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Hoje</h1>
        <p className="mt-1 type-secondary text-[var(--text-muted)]">
          Visão geral do dia: follow-ups, entregas, cobranças e chamados abertos
        </p>
      </div>

      {/* Faixa de KPIs: exclusiva da tela Hoje */}
      <ExecutiveKPIs
        leads={leads}
        projects={projects}
        clients={clients}
        onSelectTab={navigate}
      />

      <OverviewSection
        leads={leads}
        projects={projects}
        clients={clients}
        tickets={tickets}
        onNavigate={navigate}
        onOpenLead={(lead) => setSelectedLeadId(lead.id)}
        onTogglePayment={togglePayment}
        onResolveTicket={toggleTicketStatus}
      />
    </div>
  );
}
