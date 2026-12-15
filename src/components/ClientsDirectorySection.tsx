"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  LifeBuoy,
  MessageCircle,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useCRM } from "@/context/CRMContext";
import { LEAD_STAGES, type Company } from "@/types/database";
import {
  buildCollectionWhatsAppUrl,
  buildWhatsAppUrl,
  formatCurrency,
  formatCurrencyCompact,
  formatDateBR,
  formatRemainingSLA,
  normalizeCompanyName,
} from "@/lib/format";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";
import { EmptyState } from "./ui/EmptyState";
import { DataTableContainer, TableTh } from "./ui/Table";

type ClientFilter =
  | "todas"
  | "prospects"
  | "ativos"
  | "recorrentes"
  | "inadimplentes"
  | "chamados";

type ClientSort = "nome" | "mensalidade" | "ultimo_contato";

export function ClientsDirectorySection() {
  const searchParams = useSearchParams();
  const {
    effectiveCompanies,
    clients,
    tickets,
    interactions,
    accounts,
    migrationRun,
    migrationReviews,
    resolveMigrationReview,
    openNewCompanyModal,
    openClientModal,
    openTicketModal,
    togglePayment,
    toggleTicketStatus,
  } = useCRM();

  const initialFilter = (searchParams.get("filtro") as ClientFilter) || "todas";
  const [filter, setFilter] = useState<ClientFilter>(
    [
      "todas",
      "prospects",
      "ativos",
      "recorrentes",
      "inadimplentes",
      "chamados",
    ].includes(initialFilter)
      ? initialFilter
      : "todas"
  );
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<ClientSort>("ultimo_contato");
  const [showMigrationReport, setShowMigrationReport] = useState(
    migrationReviews.length > 0
  );

  useEffect(() => {
    const param = searchParams.get("filtro") as ClientFilter | null;
    if (
      param &&
      [
        "todas",
        "prospects",
        "ativos",
        "recorrentes",
        "inadimplentes",
        "chamados",
      ].includes(param)
    ) {
      setFilter(param);
    }
  }, [searchParams]);

  const todayDay = new Date().getDate();

  // Enrich each company with recurring plan, open tickets, overdue payments, last contact
  const enriched = useMemo(() => {
    return effectiveCompanies.map((company) => {
      const normName = normalizeCompanyName(company.name);
      const recurring = clients.find(
        (c) =>
          c.active &&
          (c.company_id === company.id ||
            normalizeCompanyName(c.client_name) === normName)
      );
      const companyTickets = tickets.filter(
        (t) =>
          t.status === "aberto" &&
          (t.company_id === company.id ||
            (recurring && t.client_id === recurring.id))
      );
      const overdueAccounts = accounts.filter(
        (a) =>
          a.type === "receber" &&
          a.status === "pendente" &&
          a.company_id === company.id &&
          a.due_date < new Date().toISOString().slice(0, 10)
      );
      const isLateRecurring = Boolean(
        recurring &&
          recurring.payment_status === "pendente" &&
          todayDay > recurring.billing_day
      );
      const isDelinquent = isLateRecurring || overdueAccounts.length > 0;
      const lastInteraction = interactions.find(
        (i) => i.company_id === company.id
      );
      const lastContactAt =
        lastInteraction?.occurred_at ??
        company.notes_history?.[0]?.created_at ??
        company.updated_at;

      const monthlyValue = recurring
        ? Number(recurring.monthly_value || 0)
        : Number(company.monthly_value || 0);

      const isActiveClient = company.stage === "fechado" || Boolean(recurring);
      const isProspect =
        !isActiveClient && company.stage !== "perdido";

      return {
        company,
        recurring,
        openTicketsCount: companyTickets.length,
        openTickets: companyTickets,
        isDelinquent,
        isLateRecurring,
        isActiveClient,
        isProspect,
        monthlyValue,
        lastContactAt,
      };
    });
  }, [effectiveCompanies, clients, tickets, accounts, interactions, todayDay]);

  const counts = useMemo(
    () => ({
      todas: enriched.length,
      prospects: enriched.filter((e) => e.isProspect).length,
      ativos: enriched.filter((e) => e.isActiveClient).length,
      recorrentes: enriched.filter((e) => Boolean(e.recurring)).length,
      inadimplentes: enriched.filter((e) => e.isDelinquent).length,
      chamados: enriched.filter((e) => e.openTicketsCount > 0).length,
    }),
    [enriched]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter((item) => {
        if (filter === "prospects" && !item.isProspect) return false;
        if (filter === "ativos" && !item.isActiveClient) return false;
        if (filter === "recorrentes" && !item.recurring) return false;
        if (filter === "inadimplentes" && !item.isDelinquent) return false;
        if (filter === "chamados" && item.openTicketsCount === 0) return false;

        if (!q) return true;
        return (
          item.company.name.toLowerCase().includes(q) ||
          item.company.contact_name.toLowerCase().includes(q) ||
          item.company.niche.toLowerCase().includes(q) ||
          (item.company.whatsapp ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "nome") {
          return a.company.name.localeCompare(b.company.name, "pt-BR");
        }
        if (sortBy === "mensalidade") {
          return b.monthlyValue - a.monthlyValue;
        }
        return (b.lastContactAt ?? "").localeCompare(a.lastContactAt ?? "");
      });
  }, [enriched, filter, search, sortBy]);

  const activeMrr = enriched
    .filter((e) => Boolean(e.recurring))
    .reduce((acc, e) => acc + e.monthlyValue, 0);

  const openTicketsAll = tickets.filter((t) => t.status === "aberto");

  const filterTabs: { id: ClientFilter; label: string; count: number }[] = [
    { id: "todas", label: "Todas", count: counts.todas },
    { id: "prospects", label: "Prospects", count: counts.prospects },
    { id: "ativos", label: "Clientes ativos", count: counts.ativos },
    { id: "recorrentes", label: "Recorrentes", count: counts.recorrentes },
    { id: "inadimplentes", label: "Inadimplentes", count: counts.inadimplentes },
    { id: "chamados", label: "Chamados abertos", count: counts.chamados },
  ];

  function getWhatsAppForCompany(company: Company) {
    return buildWhatsAppUrl({
      phone: company.whatsapp,
      decision_maker: company.contact_name || company.name,
      company_name: company.name,
      stage: company.stage,
      pain_points: company.pain_points,
    });
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho e linha de contexto */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="type-page-title text-[var(--text)]">Clientes</h1>
          <p className="mt-1 type-secondary tabular-nums text-[var(--text-muted)]">
            {filtered.length}{" "}
            {filtered.length === 1 ? "empresa exibida" : "empresas exibidas"} ·{" "}
            {counts.recorrentes} recorrentes · {formatCurrency(activeMrr)}/mês
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {migrationRun && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowMigrationReport((v) => !v)}
            >
              <span>Relatório de migração</span>
              {migrationReviews.length > 0 && (
                <Badge tone="warning">{migrationReviews.length}</Badge>
              )}
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openTicketModal(clients[0]?.id)}
            disabled={clients.length === 0}
          >
            <LifeBuoy className="h-4 w-4" />
            <span>Abrir chamado</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => openClientModal(null)}
          >
            <Plus className="h-4 w-4" />
            <span>Nova recorrência</span>
          </Button>
          <Button variant="primary" size="sm" onClick={openNewCompanyModal}>
            <Plus className="h-4 w-4" />
            <span>Nova empresa</span>
          </Button>
        </div>
      </div>

      {/* Relatório de Migração & Fila de Revisão Manual */}
      {showMigrationReport && migrationRun && (
        <Card padded className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="type-card-title text-[var(--text)]">
                Relatório da migração para Empresa única
              </h2>
              <p className="type-secondary text-[var(--text-muted)]">
                Executada em {formatDateBR(migrationRun.executed_at)} — nenhum
                registro original foi apagado
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMigrationReport(false)}
              aria-label="Ocultar relatório"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Leads migrados", val: migrationRun.leads_migrated },
              {
                label: "Recorrentes fundidos",
                val: migrationRun.recurring_merged,
              },
              {
                label: "Recorrentes novos",
                val: migrationRun.recurring_created,
              },
              {
                label: "Projetos vinculados",
                val: migrationRun.projects_linked,
              },
              {
                label: "Propostas vinculadas",
                val: migrationRun.proposals_linked,
              },
              {
                label: "Pendentes revisão",
                val: migrationReviews.length,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg bg-[var(--surface-muted)] p-3"
              >
                <p className="type-label text-[var(--text-muted)]">
                  {stat.label}
                </p>
                <p className="mt-1 type-section-title tabular-nums text-[var(--text)]">
                  {stat.val}
                </p>
              </div>
            ))}
          </div>

          {migrationReviews.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--border)]">
              <p className="type-secondary font-medium text-[var(--text)]">
                Possíveis duplicados para revisão manual
              </p>
              <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                {migrationReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <p className="type-body font-medium text-[var(--text)]">
                        {rev.source_name}{" "}
                        {rev.candidate_company_name && (
                          <span className="text-[var(--text-muted)]">
                            ↔ possível match com {rev.candidate_company_name}
                          </span>
                        )}
                      </p>
                      <p className="type-label text-[var(--text-muted)]">
                        {rev.reason}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {rev.candidate_company_id && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() =>
                            resolveMigrationReview(
                              rev.id,
                              rev.candidate_company_id ?? undefined
                            )
                          }
                        >
                          Fundir na empresa
                        </Button>
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => resolveMigrationReview(rev.id)}
                      >
                        Manter separado
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Filtros, Busca e Ordenação */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {filterTabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 type-secondary font-medium border transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--primary-soft)] text-[var(--primary)] border-transparent font-semibold"
                    : "bg-[var(--surface)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <span>{tab.label}</span>
                <span className="tabular-nums type-label opacity-80">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar empresa, contato, nicho ou WhatsApp..."
              className="crm-input w-full pl-9 pr-8 py-2"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="clients-sort"
              className="type-label text-[var(--text-muted)]"
            >
              Ordenar por
            </label>
            <select
              id="clients-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ClientSort)}
              className="crm-input px-3 py-2 text-[13px]"
            >
              <option value="ultimo_contato">Último contato</option>
              <option value="nome">Nome (A–Z)</option>
              <option value="mensalidade">Maior mensalidade</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista de Empresas (Tabela Desktop / Cards Mobile) */}
      {filtered.length === 0 ? (
        <EmptyState
          bordered
          icon={Building2}
          title="Nenhuma empresa neste filtro"
          description="Cadastre uma empresa ou limpe os filtros para visualizar toda a base."
          action={
            <Button variant="primary" size="sm" onClick={openNewCompanyModal}>
              <Plus className="h-4 w-4" />
              <span>Nova empresa</span>
            </Button>
          }
        />
      ) : (
        <>
          {/* Tabela Desktop (>= 1024px) */}
          <DataTableContainer className="hidden lg:block">
            <table className="w-full min-w-[780px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]">
                  <TableTh>Empresa</TableTh>
                  <TableTh>Etapa</TableTh>
                  <TableTh>Plano / Recorrência</TableTh>
                  <TableTh>Mensalidade</TableTh>
                  <TableTh>Mês atual</TableTh>
                  <TableTh>Último contato</TableTh>
                  <TableTh align="right">Ações</TableTh>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((item) => {
                  const stageMeta = LEAD_STAGES.find(
                    (s) => s.id === item.company.stage
                  );
                  const waHref = item.isDelinquent && item.recurring
                    ? buildCollectionWhatsAppUrl(
                        item.company.whatsapp,
                        item.company.name,
                        item.company.contact_name,
                        item.monthlyValue,
                        `dia ${item.recurring.billing_day}`
                      )
                    : getWhatsAppForCompany(item.company);

                  return (
                    <tr
                      key={item.company.id}
                      className="min-h-[48px] hover:bg-[var(--surface-muted)] transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/clientes/${item.company.id}`}
                          className="group block"
                        >
                          <div className="flex items-center gap-2">
                            <span className="type-body font-medium text-[var(--text)] group-hover:text-[var(--primary)] transition-colors">
                              {item.company.name}
                            </span>
                            {item.openTicketsCount > 0 && (
                              <Badge tone="warning">
                                {item.openTicketsCount} SLA
                              </Badge>
                            )}
                          </div>
                          <p className="type-label text-[var(--text-muted)]">
                            {item.company.contact_name} · {item.company.niche}
                          </p>
                        </Link>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {stageMeta && (
                          <Badge dotColor={stageMeta.colorHex}>
                            {stageMeta.label}
                          </Badge>
                        )}
                      </td>

                      <td className="py-3.5 px-4 type-secondary text-[var(--text-muted)]">
                        {item.recurring ? (
                          <div>
                            <p className="text-[var(--text)] font-medium">
                              {item.recurring.plan_service}
                            </p>
                            <p className="type-label tabular-nums text-[var(--text-muted)]">
                              Venc. dia{" "}
                              {String(item.recurring.billing_day).padStart(
                                2,
                                "0"
                              )}{" "}
                              · SLA {item.recurring.sla_hours ?? 24}h
                            </p>
                          </div>
                        ) : (
                          <span>Sem recorrência</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 type-body font-semibold tabular-nums text-[var(--text)] whitespace-nowrap">
                        {item.monthlyValue > 0
                          ? formatCurrency(item.monthlyValue)
                          : "—"}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.recurring ? (
                          <button
                            type="button"
                            onClick={() => togglePayment(item.recurring!)}
                            className="cursor-pointer"
                            title="Clique para alternar Pago / Pendente"
                          >
                            {item.recurring.payment_status === "pago" ? (
                              <Badge tone="success">
                                <Check className="h-3.5 w-3.5" />
                                Pago
                              </Badge>
                            ) : item.isLateRecurring ? (
                              <Badge tone="danger">
                                <Clock className="h-3.5 w-3.5" />
                                {todayDay - item.recurring.billing_day}d atraso
                              </Badge>
                            ) : (
                              <Badge tone="warning">
                                <Clock className="h-3.5 w-3.5" />
                                Pendente
                              </Badge>
                            )}
                          </button>
                        ) : (
                          <span className="type-label text-[var(--text-muted)]">
                            —
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 type-secondary tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                        {formatDateBR(item.lastContactAt)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {waHref && (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir WhatsApp de ${item.company.name}`}
                              title={
                                item.isDelinquent
                                  ? "Cobrar no WhatsApp"
                                  : "Abrir WhatsApp"
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                          )}
                          <Link
                            href={`/clientes/${item.company.id}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] transition-colors"
                          >
                            <span>Abrir ficha</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </DataTableContainer>

          {/* Cards Mobile & Tablet (< 1024px) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
            {filtered.map((item) => {
              const stageMeta = LEAD_STAGES.find(
                (s) => s.id === item.company.stage
              );
              const waHref = getWhatsAppForCompany(item.company);

              return (
                <Card key={item.company.id} padded className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/clientes/${item.company.id}`}
                      className="min-w-0 flex-1"
                    >
                      <h3 className="type-card-title text-[var(--text)] truncate">
                        {item.company.name}
                      </h3>
                      <p className="type-secondary text-[var(--text-muted)] truncate">
                        {item.company.contact_name} · {item.company.niche}
                      </p>
                    </Link>
                    {stageMeta && (
                      <Badge dotColor={stageMeta.colorHex}>
                        {stageMeta.shortLabel}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
                    <div>
                      <p className="type-body font-semibold tabular-nums text-[var(--text)]">
                        {item.monthlyValue > 0
                          ? `${formatCurrencyCompact(item.monthlyValue)}/mês`
                          : "Sem recorrência"}
                      </p>
                      <p className="type-label tabular-nums text-[var(--text-muted)]">
                        Último contato: {formatDateBR(item.lastContactAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {item.recurring && (
                        <button
                          type="button"
                          onClick={() => togglePayment(item.recurring!)}
                          className="cursor-pointer"
                        >
                          {item.recurring.payment_status === "pago" ? (
                            <Badge tone="success">Pago</Badge>
                          ) : item.isLateRecurring ? (
                            <Badge tone="danger">Atrasado</Badge>
                          ) : (
                            <Badge tone="warning">Pendente</Badge>
                          )}
                        </button>
                      )}
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`WhatsApp de ${item.company.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text)]"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                      <Link
                        href={`/clientes/${item.company.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2.5 type-label text-[var(--primary)]"
                      >
                        <span>Ficha</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}

      {/* Chamados abertos (acessível quando no filtro Chamados ou quando há abertos) */}
      {(filter === "chamados" || openTicketsAll.length > 0) && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="type-section-title text-[var(--text)]">
                Chamados de suporte abertos
              </h2>
              <Badge tone={openTicketsAll.length > 0 ? "warning" : "success"}>
                {openTicketsAll.length}
              </Badge>
            </div>
          </div>

          {openTicketsAll.length === 0 ? (
            <EmptyState
              bordered
              compact
              icon={CheckCircle2}
              title="Nenhum chamado aberto"
              description="Todos os atendimentos de SLA estão resolvidos."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {openTicketsAll.map((ticket) => {
                const rc = clients.find((c) => c.id === ticket.client_id);
                const sla = formatRemainingSLA(
                  ticket.opened_at,
                  ticket.sla_hours ?? rc?.sla_hours ?? 24
                );
                return (
                  <Card
                    key={ticket.id}
                    padded
                    className="flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {ticket.priority === "urgente" && (
                              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--danger)]" />
                            )}
                            <h3 className="type-card-title text-[var(--text)] truncate">
                              {ticket.title}
                            </h3>
                          </div>
                          <p className="type-secondary text-[var(--text-muted)]">
                            {rc?.client_name ?? "Cliente"}
                          </p>
                        </div>
                        <Badge tone={sla.breached ? "danger" : "warning"}>
                          {sla.label}
                        </Badge>
                      </div>
                      <p className="type-secondary text-[var(--text-muted)] whitespace-pre-wrap">
                        {ticket.description}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
                      <span className="type-label tabular-nums text-[var(--text-muted)]">
                        Aberto em {formatDateBR(ticket.opened_at)}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleTicketStatus(ticket)}
                      >
                        <Check className="h-4 w-4" />
                        <span>Resolver</span>
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
