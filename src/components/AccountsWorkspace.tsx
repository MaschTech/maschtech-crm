"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  ACCOUNT_CATEGORIES_PAYABLE,
  ACCOUNT_CATEGORIES_RECEIVABLE,
  ACCOUNT_RECURRENCES,
  type AccountEntry,
  type AccountRecurrence,
  type AccountStatus,
  type AccountType,
} from "@/types/database";
import {
  diffDaysFromToday,
  formatCurrency,
  formatCurrencyCompact,
  formatDateBR,
  formatMonthYearBR,
  getCurrentYearMonth,
  getTodayISO,
  shiftYearMonth,
} from "@/lib/format";
import { useCRM } from "@/context/CRMContext";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { ConfirmDialog } from "./ui/ConfirmDialog";
import { EmptyState } from "./ui/EmptyState";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";
import { ModalShell } from "./ui/ModalShell";
import { MiniFlowChart } from "./MiniFlowChart";

type TypeFilter = "todas" | "receber" | "pagar";
type StatusFilter = "todos" | "pendentes" | "atrasadas" | "vencendo_7d" | "pagas";

function getEffectiveStatus(entry: AccountEntry): "pago" | "atrasado" | "pendente" {
  if (entry.status === "pago") return "pago";
  const d = diffDaysFromToday(entry.due_date);
  if (d !== null && d < 0) return "atrasado";
  return "pendente";
}

export function AccountsWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    accounts,
    effectiveCompanies,
    projects,
    clients,
    financeSettings,
    fixedCosts,
    needsV2Schema,
    createAccount,
    updateAccount,
    toggleAccountPaid,
    deleteAccount,
    generateMonthlyAccountsFromRecurring,
    generateMonthlyAccountsFromFixedCosts,
  } = useCRM();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth());
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("todas");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("todos");
  const [search, setSearch] = useState("");
  const [generatingRecurring, setGeneratingRecurring] = useState(false);
  const [generatingCosts, setGeneratingCosts] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<AccountEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AccountEntry | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Abrir modal direto quando vindo de /contas?novo=1
  useEffect(() => {
    if (searchParams.get("novo") === "1") {
      setEditingEntry(null);
      setModalOpen(true);
      router.replace("/contas");
    }
  }, [searchParams, router]);

  const companyMap = useMemo(
    () => new Map(effectiveCompanies.map((c) => [c.id, c])),
    [effectiveCompanies]
  );
  const projectMap = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  // Contas do mês selecionado
  const monthAccounts = useMemo(() => {
    return accounts
      .filter(
        (a) =>
          a.reference_month === selectedMonth ||
          a.due_date.startsWith(selectedMonth)
      )
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [accounts, selectedMonth]);

  // Totais do mês
  const totals = useMemo(() => {
    let toReceive = 0;
    let received = 0;
    let toPay = 0;
    let paid = 0;
    let overdueCount = 0;
    let overdueAmount = 0;
    let dueSoonCount = 0;
    let dueSoonAmount = 0;

    for (const a of monthAccounts) {
      const val = Number(a.amount || 0);
      const st = getEffectiveStatus(a);
      const days = diffDaysFromToday(a.due_date);

      if (a.type === "receber") {
        if (st === "pago") received += val;
        else toReceive += val;
      } else {
        if (st === "pago") paid += val;
        else toPay += val;
      }

      if (st === "atrasado") {
        overdueCount += 1;
        overdueAmount += val;
      } else if (st === "pendente" && days !== null && days >= 0 && days <= 7) {
        dueSoonCount += 1;
        dueSoonAmount += val;
      }
    }

    const totalReceivable = toReceive + received;
    const totalPayable = toPay + paid;
    const projectedBalance = totalReceivable - totalPayable;
    const realizedBalance = received - paid;

    return {
      toReceive,
      received,
      toPay,
      paid,
      totalReceivable,
      totalPayable,
      projectedBalance,
      realizedBalance,
      overdueCount,
      overdueAmount,
      dueSoonCount,
      dueSoonAmount,
    };
  }, [monthAccounts]);

  // Lista filtrada
  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return monthAccounts.filter((a) => {
      if (typeFilter !== "todas" && a.type !== typeFilter) return false;
      const st = getEffectiveStatus(a);
      const days = diffDaysFromToday(a.due_date);

      if (statusFilter === "pendentes" && st === "pago") return false;
      if (statusFilter === "atrasadas" && st !== "atrasado") return false;
      if (
        statusFilter === "vencendo_7d" &&
        !(st !== "pago" && days !== null && days >= 0 && days <= 7)
      ) {
        return false;
      }
      if (statusFilter === "pagas" && st !== "pago") return false;

      if (q) {
        const companyName = a.company_id
          ? companyMap.get(a.company_id)?.name ?? ""
          : "";
        const haystack =
          `${a.description} ${a.category} ${companyName} ${a.notes ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [monthAccounts, typeFilter, statusFilter, search, companyMap]);

  async function handleGenerateRecurring() {
    setGeneratingRecurring(true);
    try {
      await generateMonthlyAccountsFromRecurring(selectedMonth);
    } finally {
      setGeneratingRecurring(false);
    }
  }

  async function handleGenerateCosts() {
    setGeneratingCosts(true);
    try {
      await generateMonthlyAccountsFromFixedCosts(selectedMonth);
    } finally {
      setGeneratingCosts(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAccount(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const currentYm = getCurrentYearMonth();

  return (
    <div className="space-y-6">
      {/* Cabeçalho + linha de contexto */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="type-page-title text-[var(--text)]">Contas do mês</h1>
          <p className="mt-1 type-secondary text-[var(--text-muted)]">
            Caixa real (a pagar e a receber) ·{" "}
            <span className="tabular-nums font-medium text-[var(--text)]">
              {monthAccounts.length}{" "}
              {monthAccounts.length === 1 ? "lançamento" : "lançamentos"}
            </span>{" "}
            em {formatMonthYearBR(selectedMonth)} · Diferente de{" "}
            <Link
              href="/custos"
              className="text-[var(--primary)] hover:underline font-medium"
            >
              Custos &amp; Hora
            </Link>{" "}
            (modelo de precificação).
          </p>
        </div>

        {/* Navegador de meses */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftYearMonth(m, -1))}
              aria-label="Mês anterior"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="px-3 type-secondary font-semibold text-[var(--text)] capitalize min-w-[148px] text-center">
              {formatMonthYearBR(selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedMonth((m) => shiftYearMonth(m, 1))}
              aria-label="Próximo mês"
              className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {selectedMonth !== currentYm && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedMonth(currentYm)}
            >
              Mês atual
            </Button>
          )}
        </div>
      </div>

      {/* Faixa de totais do mês */}
      <section
        aria-label="Totais do mês"
        className="crm-surface rounded-xl overflow-hidden"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-[var(--border)]">
          <div className="bg-[var(--surface)] px-4 py-4">
            <p className="type-label text-[var(--text-muted)]">
              A receber (pendente)
            </p>
            <p className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold text-[var(--text)]">
              {formatCurrency(totals.toReceive)}
            </p>
            <p
              className="mt-1 tabular-nums type-label font-medium"
              style={{ color: "var(--success-soft-text)" }}
            >
              Já recebido: {formatCurrency(totals.received)}
            </p>
          </div>

          <div className="bg-[var(--surface)] px-4 py-4">
            <p className="type-label text-[var(--text-muted)]">
              A pagar (pendente)
            </p>
            <p className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold text-[var(--text)]">
              {formatCurrency(totals.toPay)}
            </p>
            <p
              className="mt-1 tabular-nums type-label font-medium"
              style={{ color: "var(--danger-soft-text)" }}
            >
              Já pago: {formatCurrency(totals.paid)}
            </p>
          </div>

          <div className="bg-[var(--surface)] px-4 py-4">
            <p className="type-label text-[var(--text-muted)]">
              Saldo previsto do mês
            </p>
            <p
              className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold"
              style={{
                color:
                  totals.projectedBalance >= 0
                    ? "var(--success-soft-text)"
                    : "var(--danger-soft-text)",
              }}
            >
              {formatCurrency(totals.projectedBalance)}
            </p>
            <p className="mt-1 tabular-nums type-label text-[var(--text-muted)]">
              {formatCurrencyCompact(totals.totalReceivable)} −{" "}
              {formatCurrencyCompact(totals.totalPayable)}
            </p>
          </div>

          <div className="bg-[var(--surface)] px-4 py-4">
            <p className="type-label text-[var(--text-muted)]">
              Saldo realizado (caixa)
            </p>
            <p
              className="mt-1.5 font-display tabular-nums text-[20px] leading-[26px] font-bold"
              style={{
                color:
                  totals.realizedBalance >= 0
                    ? "var(--success-soft-text)"
                    : "var(--danger-soft-text)",
              }}
            >
              {formatCurrency(totals.realizedBalance)}
            </p>
            <p className="mt-1 tabular-nums type-label text-[var(--text-muted)]">
              Recebido − pago no mês
            </p>
          </div>
        </div>
      </section>

      {/* Destaques acionáveis: Atrasadas e Vencendo em 7 dias */}
      {(totals.overdueCount > 0 || totals.dueSoonCount > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {totals.overdueCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "atrasadas" ? "todos" : "atrasadas"
                )
              }
              className="rounded-xl border p-3.5 text-left flex items-center justify-between gap-3 transition-opacity hover:opacity-95 cursor-pointer"
              style={{
                backgroundColor: "var(--danger-soft)",
                borderColor: "var(--status-danger-border)",
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--danger-soft-text)" }}
                />
                <div className="min-w-0">
                  <p
                    className="type-secondary font-semibold"
                    style={{ color: "var(--danger-soft-text)" }}
                  >
                    {totals.overdueCount}{" "}
                    {totals.overdueCount === 1
                      ? "conta atrasada"
                      : "contas atrasadas"}
                  </p>
                  <p className="type-label text-[var(--text-muted)]">
                    Clique para filtrar lançamentos vencidos
                  </p>
                </div>
              </div>
              <span
                className="tabular-nums type-card-title shrink-0"
                style={{ color: "var(--danger-soft-text)" }}
              >
                {formatCurrency(totals.overdueAmount)}
              </span>
            </button>
          )}

          {totals.dueSoonCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === "vencendo_7d" ? "todos" : "vencendo_7d"
                )
              }
              className="rounded-xl border p-3.5 text-left flex items-center justify-between gap-3 transition-opacity hover:opacity-95 cursor-pointer"
              style={{
                backgroundColor: "var(--warning-soft)",
                borderColor: "var(--status-warn-border)",
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Calendar
                  className="h-4 w-4 shrink-0"
                  style={{ color: "var(--warning-soft-text)" }}
                />
                <div className="min-w-0">
                  <p
                    className="type-secondary font-semibold"
                    style={{ color: "var(--warning-soft-text)" }}
                  >
                    {totals.dueSoonCount}{" "}
                    {totals.dueSoonCount === 1
                      ? "conta vence nos próximos 7 dias"
                      : "contas vencem nos próximos 7 dias"}
                  </p>
                  <p className="type-label text-[var(--text-muted)]">
                    Clique para filtrar vencimentos da semana
                  </p>
                </div>
              </div>
              <span
                className="tabular-nums type-card-title shrink-0"
                style={{ color: "var(--warning-soft-text)" }}
              >
                {formatCurrency(totals.dueSoonAmount)}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Barra de geração automática + lançamento avulso */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            loading={generatingRecurring}
            disabled={needsV2Schema}
            onClick={handleGenerateRecurring}
          >
            <Repeat className="h-4 w-4" />
            <span>Gerar mensalidades ({clients.filter((c) => c.active).length})</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            loading={generatingCosts}
            disabled={needsV2Schema}
            onClick={handleGenerateCosts}
          >
            <Sparkles className="h-4 w-4" />
            <span>
              Gerar custos do cenário (
              {financeSettings.mode === "enxuto" ? "Enxuto" : "Escala"})
            </span>
          </Button>
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={needsV2Schema}
          onClick={() => {
            setEditingEntry(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Lançamento avulso</span>
        </Button>
      </div>

      {/* Filtros & busca */}
      <div className="crm-surface rounded-xl p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
            {(
              [
                { id: "todas", label: "Todas" },
                { id: "receber", label: "A receber" },
                { id: "pagar", label: "A pagar" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`rounded-md px-2.5 py-1 type-label transition-colors cursor-pointer ${
                  typeFilter === opt.id
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex flex-wrap rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-0.5">
            {(
              [
                { id: "todos", label: "Todos status" },
                { id: "pendentes", label: "Pendentes" },
                { id: "atrasadas", label: "Atrasadas" },
                { id: "vencendo_7d", label: "7 dias" },
                { id: "pagas", label: "Pagas/Recebidas" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-md px-2.5 py-1 type-label transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar descrição, empresa..."
            className="crm-input h-9 w-full rounded-lg pl-9 pr-3 type-secondary"
          />
        </div>
      </div>

      {/* Lista de lançamentos */}
      {filteredAccounts.length === 0 ? (
        <EmptyState
          bordered
          icon={Wallet}
          title={
            monthAccounts.length === 0
              ? `Nenhuma conta lançada em ${formatMonthYearBR(selectedMonth)}`
              : "Nenhuma conta corresponde aos filtros"
          }
          description={
            monthAccounts.length === 0
              ? "Gere automaticamente as mensalidades dos clientes e os custos fixos do cenário sem duplicar, ou crie um lançamento avulso."
              : "Limpe a busca ou ajuste os filtros de tipo e status."
          }
          action={
            monthAccounts.length === 0 && !needsV2Schema ? (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleGenerateRecurring}
                >
                  <Repeat className="h-4 w-4" />
                  <span>Gerar mensalidades</span>
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setEditingEntry(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" />
                  <span>Lançamento avulso</span>
                </Button>
              </div>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Tabela Desktop (>= 1024px) */}
          <div className="hidden lg:block crm-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] type-group-label">
                    <th className="py-3 px-4 font-medium">Lançamento</th>
                    <th className="py-3 px-4 font-medium">Categoria</th>
                    <th className="py-3 px-4 font-medium">Vencimento</th>
                    <th className="py-3 px-4 font-medium text-right">Valor</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] type-secondary">
                  {filteredAccounts.map((acc) => {
                    const st = getEffectiveStatus(acc);
                    const days = diffDaysFromToday(acc.due_date) ?? 0;
                    const linkedCompany = acc.company_id
                      ? companyMap.get(acc.company_id)
                      : null;
                    const linkedProject = acc.project_id
                      ? projectMap.get(acc.project_id)
                      : null;

                    return (
                      <tr
                        key={acc.id}
                        className="min-h-[48px] hover:bg-[var(--surface-muted)] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-start gap-2.5">
                            <span
                              className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
                              style={
                                acc.type === "receber"
                                  ? {
                                      backgroundColor: "var(--success-soft)",
                                      color: "var(--success-soft-text)",
                                    }
                                  : {
                                      backgroundColor: "var(--danger-soft)",
                                      color: "var(--danger-soft-text)",
                                    }
                              }
                            >
                              {acc.type === "receber" ? (
                                <ArrowDownLeft className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="type-body font-medium text-[var(--text)]">
                                {acc.description}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 type-label text-[var(--text-muted)]">
                                <span>
                                  {acc.type === "receber"
                                    ? "A receber"
                                    : "A pagar"}
                                </span>
                                {linkedCompany && (
                                  <>
                                    <span>·</span>
                                    <Link
                                      href={`/clientes/${linkedCompany.id}`}
                                      className="text-[var(--primary)] hover:underline"
                                    >
                                      {linkedCompany.name}
                                    </Link>
                                  </>
                                )}
                                {linkedProject && (
                                  <>
                                    <span>·</span>
                                    <span>Projeto: {linkedProject.project_type}</span>
                                  </>
                                )}
                                {acc.notes && (
                                  <>
                                    <span>·</span>
                                    <span className="truncate max-w-xs">
                                      {acc.notes}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge tone="neutral">{acc.category}</Badge>
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap tabular-nums">
                          <p className="text-[var(--text)]">
                            {formatDateBR(acc.due_date)}
                          </p>
                          {st === "atrasado" && (
                            <p
                              className="type-label font-medium"
                              style={{ color: "var(--danger-soft-text)" }}
                            >
                              {Math.abs(days)}d atraso
                            </p>
                          )}
                          {st === "pendente" && days >= 0 && days <= 7 && (
                            <p
                              className="type-label font-medium"
                              style={{ color: "var(--warning-soft-text)" }}
                            >
                              {days === 0 ? "Vence hoje" : `Em ${days}d`}
                            </p>
                          )}
                        </td>

                        <td
                          className="py-3 px-4 text-right whitespace-nowrap tabular-nums font-semibold"
                          style={{
                            color:
                              acc.type === "receber"
                                ? "var(--success-soft-text)"
                                : "var(--text)",
                          }}
                        >
                          {acc.type === "receber" ? "+" : "-"}{" "}
                          {formatCurrency(Number(acc.amount || 0))}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          {st === "pago" ? (
                            <Badge tone="success">
                              {acc.type === "receber" ? "Recebido" : "Pago"}
                            </Badge>
                          ) : st === "atrasado" ? (
                            <Badge tone="danger">Atrasado</Badge>
                          ) : (
                            <Badge tone="warning">Pendente</Badge>
                          )}
                        </td>

                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleAccountPaid(acc)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] transition-colors cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>
                                {st === "pago"
                                  ? "Reabrir"
                                  : acc.type === "receber"
                                  ? "Recebido"
                                  : "Pago"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingEntry(acc);
                                setModalOpen(true);
                              }}
                              aria-label={`Editar ${acc.description}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeleteTarget(acc)}
                              aria-label={`Excluir ${acc.description}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)] transition-colors cursor-pointer"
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
            {filteredAccounts.map((acc) => {
              const st = getEffectiveStatus(acc);
              const days = diffDaysFromToday(acc.due_date) ?? 0;
              const linkedCompany = acc.company_id
                ? companyMap.get(acc.company_id)
                : null;

              return (
                <article
                  key={acc.id}
                  className="crm-surface rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="type-card-title text-[var(--text)] truncate">
                        {acc.description}
                      </p>
                      <p className="mt-0.5 type-label text-[var(--text-muted)]">
                        {acc.type === "receber" ? "A receber" : "A pagar"} ·{" "}
                        {acc.category}
                        {linkedCompany ? ` · ${linkedCompany.name}` : ""}
                      </p>
                    </div>
                    <span
                      className="tabular-nums type-card-title shrink-0"
                      style={{
                        color:
                          acc.type === "receber"
                            ? "var(--success-soft-text)"
                            : "var(--text)",
                      }}
                    >
                      {acc.type === "receber" ? "+" : "-"}
                      {formatCurrencyCompact(Number(acc.amount || 0))}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[var(--border)]">
                    <div className="flex items-center gap-2">
                      {st === "pago" ? (
                        <Badge tone="success">
                          {acc.type === "receber" ? "Recebido" : "Pago"}
                        </Badge>
                      ) : st === "atrasado" ? (
                        <Badge tone="danger">
                          Atrasado ({Math.abs(days)}d)
                        </Badge>
                      ) : (
                        <Badge tone="warning">
                          Vence {formatDateBR(acc.due_date)}
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAccountPaid(acc)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>
                          {st === "pago"
                            ? "Reabrir"
                            : acc.type === "receber"
                            ? "Recebido"
                            : "Pago"}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEntry(acc);
                          setModalOpen(true);
                        }}
                        aria-label={`Editar ${acc.description}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(acc)}
                        aria-label={`Excluir ${acc.description}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Fluxo de 6 meses (Previsto × Realizado) */}
      <MiniFlowChart
        accounts={accounts}
        clients={clients}
        financeSettings={financeSettings}
        fixedCosts={fixedCosts}
        mode="previsto_realizado"
        centerMonth={selectedMonth}
      />

      {/* Modal Criar / Editar Lançamento */}
      <AccountFormModal
        open={modalOpen}
        editingEntry={editingEntry}
        defaultMonth={selectedMonth}
        companies={effectiveCompanies}
        projects={projects}
        onClose={() => {
          setModalOpen(false);
          setEditingEntry(null);
        }}
        onCreate={async (payload) => {
          await createAccount(payload);
        }}
        onUpdate={updateAccount}
      />

      {/* Confirmação de Exclusão */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Excluir lançamento"
        recordName={deleteTarget?.description ?? "lançamento"}
        description={`Valor: ${formatCurrency(
          Number(deleteTarget?.amount || 0)
        )}. Você poderá desfazer logo após a exclusão.`}
        confirmLabel="Excluir lançamento"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

interface AccountFormModalProps {
  open: boolean;
  editingEntry: AccountEntry | null;
  defaultMonth: string;
  companies: { id: string; name: string }[];
  projects: { id: string; client_name: string; project_type: string }[];
  onClose: () => void;
  onCreate: (
    payload: Omit<AccountEntry, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
  onUpdate: (id: string, patch: Partial<AccountEntry>) => Promise<void>;
}

function AccountFormModal({
  open,
  editingEntry,
  defaultMonth,
  companies,
  projects,
  onClose,
  onCreate,
  onUpdate,
}: AccountFormModalProps) {
  const [type, setType] = useState<AccountType>("receber");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Mensalidade");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [status, setStatus] = useState<AccountStatus>("pendente");
  const [recurrence, setRecurrence] = useState<AccountRecurrence>("unica");
  const [companyId, setCompanyId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    if (editingEntry) {
      setType(editingEntry.type);
      setDescription(editingEntry.description);
      setCategory(editingEntry.category);
      setAmount(String(editingEntry.amount));
      setDueDate(editingEntry.due_date);
      setStatus(editingEntry.status);
      setRecurrence(editingEntry.recurrence);
      setCompanyId(editingEntry.company_id ?? "");
      setProjectId(editingEntry.project_id ?? "");
      setNotes(editingEntry.notes ?? "");
    } else {
      const today = getTodayISO();
      const defaultDate = today.startsWith(defaultMonth)
        ? today
        : `${defaultMonth}-10`;
      setType("receber");
      setDescription("");
      setCategory(ACCOUNT_CATEGORIES_RECEIVABLE[0]);
      setAmount("");
      setDueDate(defaultDate);
      setStatus("pendente");
      setRecurrence("unica");
      setCompanyId("");
      setProjectId("");
      setNotes("");
    }
  }, [open, editingEntry, defaultMonth]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const numericAmount = Number(amount.replace(",", "."));
    if (!description.trim()) {
      setErrorMsg("Informe uma descrição para o lançamento.");
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMsg("Informe um valor maior que zero.");
      return;
    }
    if (!dueDate) {
      setErrorMsg("Selecione a data de vencimento.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const payload: Omit<AccountEntry, "id" | "created_at" | "updated_at"> = {
        type,
        description: description.trim(),
        category,
        amount: numericAmount,
        due_date: dueDate,
        status,
        paid_at: status === "pago" ? new Date().toISOString() : null,
        recurrence,
        company_id: companyId || null,
        recurring_id: editingEntry?.recurring_id ?? null,
        project_id: projectId || null,
        fixed_cost_id: editingEntry?.fixed_cost_id ?? null,
        reference_month: dueDate.slice(0, 7),
        notes: notes.trim() || null,
      };

      if (editingEntry) {
        await onUpdate(editingEntry.id, payload);
      } else {
        await onCreate(payload);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title={editingEntry ? "Editar lançamento" : "Novo lançamento"}
      subtitle="Lançamento real no fluxo de caixa mensal"
      maxWidthClass="max-w-lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="account-entry-form"
            variant="primary"
            loading={submitting}
          >
            {editingEntry ? "Salvar alterações" : "Criar lançamento"}
          </Button>
        </>
      }
    >
      <form
        id="account-entry-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        {errorMsg && (
          <p
            role="alert"
            className="rounded-lg border px-3 py-2 type-label"
            style={{
              backgroundColor: "var(--danger-soft)",
              borderColor: "var(--status-danger-border)",
              color: "var(--danger-soft-text)",
            }}
          >
            {errorMsg}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: "receber", label: "Conta a receber (+)" },
              { id: "pagar", label: "Conta a pagar (-)" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setType(opt.id);
                const validCats: readonly string[] =
                  opt.id === "receber"
                    ? ACCOUNT_CATEGORIES_RECEIVABLE
                    : ACCOUNT_CATEGORIES_PAYABLE;
                if (!validCats.includes(category)) {
                  setCategory(validCats[0]);
                }
              }}
              className={`h-10 rounded-lg border type-secondary font-semibold transition-colors cursor-pointer ${
                type === opt.id
                  ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <FieldWrapper label="Descrição" required>
          <TextInput
            required
            autoFocus
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex: Setup 50% — Clínica Sorriso ou Hospedagem Vercel"
          />
        </FieldWrapper>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Valor (R$)" required>
            <TextInput
              type="number"
              step="0.01"
              min="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
              className="tabular-nums"
            />
          </FieldWrapper>

          <FieldWrapper label="Vencimento" required>
            <TextInput
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FieldWrapper label="Categoria">
            <SelectInput
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {(type === "receber"
                ? ACCOUNT_CATEGORIES_RECEIVABLE
                : ACCOUNT_CATEGORIES_PAYABLE
              ).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Status">
            <SelectInput
              value={status}
              onChange={(e) => setStatus(e.target.value as AccountStatus)}
            >
              <option value="pendente">Pendente</option>
              <option value="pago">
                {type === "receber" ? "Recebido" : "Pago"}
              </option>
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Recorrência">
            <SelectInput
              value={recurrence}
              onChange={(e) =>
                setRecurrence(e.target.value as AccountRecurrence)
              }
            >
              {ACCOUNT_RECURRENCES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Empresa vinculada (opcional)">
            <SelectInput
              value={companyId}
              onChange={(e) => setCompanyId(e.target.value)}
            >
              <option value="">Sem vínculo</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>

          <FieldWrapper label="Projeto vinculado (opcional)">
            <SelectInput
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Sem vínculo</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.client_name} · {p.project_type}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>

        <FieldWrapper label="Observação">
          <TextareaInput
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Forma de pagamento, comprovante, detalhe da cobrança..."
          />
        </FieldWrapper>
      </form>
    </ModalShell>
  );
}
