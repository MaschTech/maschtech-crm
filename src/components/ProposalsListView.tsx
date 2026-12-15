"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Copy,
  ExternalLink,
  FileText,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  PROPOSAL_STATUSES,
  type Proposal,
  type ProposalStatus,
} from "@/types/database";
import { getEffectivePixSetup } from "@/lib/finance";
import {
  addDaysISO,
  diffDaysFromToday,
  formatCurrency,
  formatCurrencyCompact,
  formatDateBR,
} from "@/lib/format";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { EmptyState } from "./ui/EmptyState";

interface ProposalsListViewProps {
  proposals: Proposal[];
  onNewProposal: () => void;
  onDuplicateProposal: (proposal: Proposal) => Promise<void>;
  onUpdateStatus: (proposal: Proposal, nextStatus: ProposalStatus) => Promise<void>;
  onDeleteProposal: (id: string) => Promise<void>;
}

function getProposalHeadlineValue(prop: Proposal): {
  setup: number;
  monthly: number;
} {
  const opts = prop.options_json ?? [];
  const main = opts.find((o) => o.highlighted) ?? opts[0];
  if (!main) return { setup: 0, monthly: 0 };
  return {
    setup: getEffectivePixSetup(main),
    monthly: Number(main.monthly_price || 0),
  };
}

function getExpiryInfo(prop: Proposal): {
  isExpired: boolean;
  expiringSoon: boolean;
  daysLeft: number | null;
  label: string | null;
} {
  if (prop.status === "aprovada" || prop.status === "recusada") {
    return { isExpired: false, expiringSoon: false, daysLeft: null, label: null };
  }
  if (prop.status === "expirada") {
    return { isExpired: true, expiringSoon: false, daysLeft: -1, label: "Expirada" };
  }
  if (!prop.valid_until) {
    return { isExpired: false, expiringSoon: false, daysLeft: null, label: null };
  }
  const days = diffDaysFromToday(prop.valid_until);
  if (days === null) {
    return { isExpired: false, expiringSoon: false, daysLeft: null, label: null };
  }
  if (days < 0) {
    return { isExpired: true, expiringSoon: false, daysLeft: days, label: "Expirada" };
  }
  if (days <= 2) {
    return {
      isExpired: false,
      expiringSoon: true,
      daysLeft: days,
      label: days === 0 ? "Vence hoje" : `Vence em ${days}d`,
    };
  }
  return {
    isExpired: false,
    expiringSoon: false,
    daysLeft: days,
    label: `Vence em ${days}d`,
  };
}

function statusTone(
  status: ProposalStatus
): "success" | "warning" | "danger" | "info" | "neutral" {
  switch (status) {
    case "aprovada":
      return "success";
    case "enviada":
      return "info";
    case "recusada":
    case "expirada":
      return "danger";
    default:
      return "neutral";
  }
}

export function ProposalsListView({
  proposals,
  onNewProposal,
  onDuplicateProposal,
  onUpdateStatus,
  onDeleteProposal,
}: ProposalsListViewProps) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<ProposalStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Proposal | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Métricas comerciais: taxa de conversão e valor médio
  const metrics = useMemo(() => {
    const sentOrDecided = proposals.filter(
      (p) =>
        p.status === "enviada" ||
        p.status === "aprovada" ||
        p.status === "recusada" ||
        p.status === "expirada"
    );
    const approved = proposals.filter((p) => p.status === "aprovada");
    const conversionPct =
      sentOrDecided.length > 0
        ? Math.round((approved.length / sentOrDecided.length) * 100)
        : 0;

    const totalValues = proposals.map((p) => {
      const v = getProposalHeadlineValue(p);
      return v.setup + v.monthly;
    });
    const avgTicket =
      totalValues.length > 0
        ? totalValues.reduce((a, b) => a + b, 0) / totalValues.length
        : 0;

    const expiringSoonCount = proposals.filter(
      (p) => getExpiryInfo(p).expiringSoon
    ).length;

    return {
      sentCount: sentOrDecided.length,
      approvedCount: approved.length,
      conversionPct,
      avgTicket,
      expiringSoonCount,
    };
  }, [proposals]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return proposals.filter((p) => {
      const exp = getExpiryInfo(p);
      const effectiveStatus: ProposalStatus =
        p.status === "enviada" && exp.isExpired ? "expirada" : p.status;

      if (statusFilter !== "all" && effectiveStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.company_name.toLowerCase().includes(q) ||
        p.client_name.toLowerCase().includes(q)
      );
    });
  }, [proposals, statusFilter, search]);

  async function handleDuplicate(prop: Proposal) {
    setDuplicatingId(prop.id);
    try {
      await onDuplicateProposal({
        ...prop,
        valid_until: addDaysISO(7),
      });
    } finally {
      setDuplicatingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDeleteProposal(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Linha fina de contexto comercial */}
      <div className="crm-surface rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 type-secondary">
          <div>
            <span className="text-[var(--text-muted)]">Conversão: </span>
            <strong className="tabular-nums text-[var(--text)]">
              {metrics.conversionPct}%
            </strong>
            <span className="ml-1 type-label text-[var(--text-muted)]">
              ({metrics.approvedCount}/{metrics.sentCount} enviadas)
            </span>
          </div>

          <div>
            <span className="text-[var(--text-muted)]">Valor médio: </span>
            <strong className="tabular-nums text-[var(--text)]">
              {formatCurrency(metrics.avgTicket)}
            </strong>
          </div>

          {metrics.expiringSoonCount > 0 && (
            <Badge tone="warning">
              {metrics.expiringSoonCount}{" "}
              {metrics.expiringSoonCount === 1
                ? "vencendo em até 2 dias"
                : "vencendo em até 2 dias"}
            </Badge>
          )}
        </div>

        <Button variant="primary" size="sm" onClick={onNewProposal}>
          <Plus className="h-4 w-4" />
          <span>Nova proposta</span>
        </Button>
      </div>

      {/* Filtros + Busca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
          {[
            { id: "all" as const, label: `Todas (${proposals.length})` },
            ...PROPOSAL_STATUSES,
          ].map((st) => {
            const active = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`rounded-md px-2.5 py-1.5 type-label transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {st.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa ou decisor..."
            className="crm-input h-9 w-full rounded-lg pl-9 pr-3 type-secondary"
          />
        </div>
      </div>

      {/* Lista vazia */}
      {filtered.length === 0 ? (
        <EmptyState
          bordered
          icon={FileText}
          title={
            proposals.length === 0
              ? "Nenhuma proposta criada ainda"
              : "Nenhuma proposta encontrada neste filtro"
          }
          description={
            proposals.length === 0
              ? "Monte propostas com 2 ou 3 opções ancoradas, margem protegida pelo seu custo/hora, desconto Pix e PDF pronto."
              : "Limpe a busca ou troque o filtro de status."
          }
          action={
            <Button variant="primary" size="sm" onClick={onNewProposal}>
              <Plus className="h-4 w-4" />
              <span>Criar primeira proposta</span>
            </Button>
          }
        />
      ) : (
        <>
          {/* Tabela Desktop (>= 1024px) */}
          <div className="hidden lg:block crm-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] type-group-label">
                    <th className="py-3 px-4 font-medium">Empresa / Decisor</th>
                    <th className="py-3 px-4 font-medium">Opções</th>
                    <th className="py-3 px-4 font-medium text-right">
                      Valor destaque
                    </th>
                    <th className="py-3 px-4 font-medium">Validade</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] type-secondary">
                  {filtered.map((prop) => {
                    const val = getProposalHeadlineValue(prop);
                    const exp = getExpiryInfo(prop);
                    const effectiveStatus: ProposalStatus =
                      prop.status === "enviada" && exp.isExpired
                        ? "expirada"
                        : prop.status;

                    return (
                      <tr
                        key={prop.id}
                        className="min-h-[48px] hover:bg-[var(--surface-muted)] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <Link
                            href={`/propostas/${prop.id}`}
                            className="type-body font-semibold text-[var(--text)] hover:text-[var(--primary)]"
                          >
                            {prop.company_name}
                          </Link>
                          <p className="type-label text-[var(--text-muted)]">
                            {prop.client_name}
                          </p>
                        </td>

                        <td className="py-3 px-4 tabular-nums text-[var(--text-muted)]">
                          {(prop.options_json ?? []).length}{" "}
                          {(prop.options_json ?? []).length === 1
                            ? "opção"
                            : "opções"}
                        </td>

                        <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                          <p className="font-semibold text-[var(--text)]">
                            {formatCurrency(val.setup)}
                          </p>
                          {val.monthly > 0 && (
                            <p className="type-label text-[var(--text-muted)]">
                              + {formatCurrencyCompact(val.monthly)}/mês
                            </p>
                          )}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="tabular-nums text-[var(--text-muted)]">
                              {prop.valid_until
                                ? formatDateBR(prop.valid_until)
                                : "—"}
                            </span>
                            {exp.isExpired && (
                              <Badge tone="danger">Expirada</Badge>
                            )}
                            {exp.expiringSoon && exp.label && (
                              <Badge tone="warning">
                                <Clock className="h-3 w-3" />
                                {exp.label}
                              </Badge>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <select
                            aria-label={`Status da proposta ${prop.company_name}`}
                            value={effectiveStatus}
                            onChange={(e) =>
                              onUpdateStatus(
                                prop,
                                e.target.value as ProposalStatus
                              )
                            }
                            className="crm-input h-8 rounded-lg px-2 type-label"
                          >
                            {PROPOSAL_STATUSES.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                router.push(`/propostas/${prop.id}`)
                              }
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>Abrir</span>
                            </button>

                            <button
                              type="button"
                              disabled={duplicatingId === prop.id}
                              onClick={() => handleDuplicate(prop)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer disabled:opacity-50"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Duplicar</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(prop)}
                              aria-label={`Excluir proposta de ${prop.company_name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cartões empilhados no Mobile & Tablet (< 1024px) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
            {filtered.map((prop) => {
              const val = getProposalHeadlineValue(prop);
              const exp = getExpiryInfo(prop);
              const effectiveStatus: ProposalStatus =
                prop.status === "enviada" && exp.isExpired
                  ? "expirada"
                  : prop.status;
              const statusLabel =
                PROPOSAL_STATUSES.find((s) => s.id === effectiveStatus)?.label ??
                effectiveStatus;

              return (
                <article
                  key={prop.id}
                  className="crm-surface rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/propostas/${prop.id}`} className="min-w-0">
                      <p className="type-card-title text-[var(--text)] truncate">
                        {prop.company_name}
                      </p>
                      <p className="type-label text-[var(--text-muted)] truncate">
                        {prop.client_name} · {(prop.options_json ?? []).length}{" "}
                        opções
                      </p>
                    </Link>
                    <Badge tone={statusTone(effectiveStatus)}>
                      {statusLabel}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="tabular-nums type-secondary font-semibold text-[var(--text)]">
                      {formatCurrency(val.setup)}
                      {val.monthly > 0
                        ? ` + ${formatCurrencyCompact(val.monthly)}/m`
                        : ""}
                    </span>
                    {exp.isExpired ? (
                      <Badge tone="danger">Expirada</Badge>
                    ) : exp.expiringSoon && exp.label ? (
                      <Badge tone="warning">{exp.label}</Badge>
                    ) : prop.valid_until ? (
                      <span className="tabular-nums type-label text-[var(--text-muted)]">
                        Val. {formatDateBR(prop.valid_until)}
                      </span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/propostas/${prop.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2.5 type-label text-[var(--primary)] font-semibold"
                      >
                        Abrir
                      </Link>
                      <button
                        type="button"
                        disabled={duplicatingId === prop.id}
                        onClick={() => handleDuplicate(prop)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Duplicar
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(prop)}
                      aria-label={`Excluir proposta de ${prop.company_name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir proposta"
        recordName={deleteTarget?.company_name ?? "proposta"}
        description="Esta ação exclui permanentemente esta proposta comercial."
        confirmLabel="Excluir proposta"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
