"use client";

import Link from "next/link";
import { Building2, ArrowRight } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { RecurringSection } from "@/components/RecurringSection";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LEAD_STAGES } from "@/types/database";
import { formatCurrencyCompact } from "@/lib/format";

export default function ClientesPage() {
  const {
    effectiveCompanies,
    clients,
    tickets,
    openClientModal,
    togglePayment,
    cycleSystemStatus,
    deleteClient,
    openTicketModal,
    toggleTicketStatus,
    deleteTicket,
  } = useCRM();

  const activeMrr = clients
    .filter((c) => c.active)
    .reduce((acc, c) => acc + Number(c.monthly_value || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-page-title text-[var(--text)]">Clientes</h1>
        <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
          {effectiveCompanies.length} empresas ·{" "}
          {clients.filter((c) => c.active).length} recorrentes ·{" "}
          {formatCurrencyCompact(activeMrr)}/mês
        </p>
      </div>

      {/* Prévia rápida da base unificada (expandida com ficha 360° completa na Fase 3) */}
      {effectiveCompanies.length > 0 && (
        <Card className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[var(--text-muted)]" />
              <h2 className="type-card-title text-[var(--text)]">
                Empresas cadastradas
              </h2>
              <Badge>{effectiveCompanies.length}</Badge>
            </div>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {effectiveCompanies.slice(0, 8).map((company) => {
              const stageMeta = LEAD_STAGES.find((s) => s.id === company.stage);
              return (
                <Link
                  key={company.id}
                  href={`/clientes/${company.id}`}
                  className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-muted)] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="type-body font-medium text-[var(--text)] truncate">
                      {company.name}
                    </p>
                    <p className="type-secondary text-[var(--text-muted)] truncate">
                      {company.contact_name} · {company.niche}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    {stageMeta && (
                      <Badge dotColor={stageMeta.colorHex}>
                        {stageMeta.label}
                      </Badge>
                    )}
                    <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>
      )}

      {/* Carteira recorrente e chamados SLA */}
      <RecurringSection
        clients={clients}
        tickets={tickets}
        onOpenNewClient={() => openClientModal(null)}
        onEditClient={(client) => openClientModal(client)}
        onTogglePayment={togglePayment}
        onCycleSystemStatus={cycleSystemStatus}
        onDeleteClient={deleteClient}
        onOpenNewTicket={(clientId) => openTicketModal(clientId)}
        onToggleTicketStatus={toggleTicketStatus}
        onDeleteTicket={deleteTicket}
      />
    </div>
  );
}
