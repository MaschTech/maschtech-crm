"use client";

import { use } from "react";
import Link from "next/link";
import { ArrowLeft, Building2 } from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { LEAD_STAGES } from "@/types/database";
import { formatCurrency } from "@/lib/format";

export default function ClienteDetalhePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { effectiveCompanies } = useCRM();

  const company = effectiveCompanies.find(
    (c) => c.id === id || c.legacy_lead_id === id
  );

  if (!company) {
    return (
      <div className="space-y-4">
        <Link
          href="/clientes"
          className="inline-flex items-center gap-1.5 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para Clientes
        </Link>
        <EmptyState
          bordered
          icon={Building2}
          title="Empresa não encontrada"
          description="Este registro pode ter sido removido ou fundido na migração."
        />
      </div>
    );
  }

  const stageMeta = LEAD_STAGES.find((s) => s.id === company.stage);

  return (
    <div className="space-y-6">
      <Link
        href="/clientes"
        className="inline-flex items-center gap-1.5 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Clientes
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title text-[var(--text)]">{company.name}</h1>
          <p className="mt-1 type-secondary text-[var(--text-muted)]">
            {company.contact_name} · {company.niche}
          </p>
        </div>
        {stageMeta && (
          <Badge dotColor={stageMeta.colorHex}>{stageMeta.label}</Badge>
        )}
      </div>

      <Card padded className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <p className="type-label text-[var(--text-muted)]">Setup estimado</p>
          <p className="mt-1 type-section-title tabular-nums text-[var(--text)]">
            {formatCurrency(company.setup_value)}
          </p>
        </div>
        <div>
          <p className="type-label text-[var(--text-muted)]">Mensalidade</p>
          <p className="mt-1 type-section-title tabular-nums text-[var(--text)]">
            {formatCurrency(company.monthly_value)}
          </p>
        </div>
        <div>
          <p className="type-label text-[var(--text-muted)]">WhatsApp</p>
          <p className="mt-1 type-body text-[var(--text)]">
            {company.whatsapp || "Não informado"}
          </p>
        </div>
      </Card>
    </div>
  );
}
