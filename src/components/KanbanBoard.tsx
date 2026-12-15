"use client";

import { useEffect, useMemo, useState, type DragEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  Check,
  ChevronRight,
  FileText,
  Filter,
  Globe,
  GripVertical,
  LayoutGrid,
  List,
  MessageCircle,
  Plus,
  Search,
  Send,
  X,
} from "lucide-react";
import {
  DEFAULT_NICHES,
  LEAD_ORIGINS,
  LEAD_STAGES,
  type Company,
  type Interaction,
  type LeadOrigin,
  type LeadStage,
  type Project,
} from "@/types/database";
import {
  buildWhatsAppUrl,
  diffDaysFromToday,
  formatCurrencyCompact,
  formatDateShortBR,
} from "@/lib/format";
import { APPLE_FAST } from "@/lib/motion";
import { Badge } from "./ui/Badge";
import { EmptyState } from "./ui/EmptyState";

type PipelineView = "board" | "list";
type PipelineSort = "followup" | "value" | "last_contact";

interface KanbanBoardProps {
  companies: Company[];
  interactions: Interaction[];
  projects: Project[];
  onlyFollowups: boolean;
  onToggleOnlyFollowups: () => void;
  onMoveCompany: (company: Company, newStage: LeadStage) => void;
  onOpenCompany: (company: Company) => void;
  onOpenNewLead: (defaultStage?: LeadStage) => void;
  onLogContact: (company: Company) => void;
  onConvertToProduction: (company: Company) => void;
  onGenerateProposal: (company: Company) => void;
}

const VIEW_STORAGE_KEY = "masch-os-pipeline-view";

export function KanbanBoard({
  companies,
  interactions,
  projects,
  onlyFollowups,
  onToggleOnlyFollowups,
  onMoveCompany,
  onOpenCompany,
  onOpenNewLead,
  onLogContact,
  onConvertToProduction,
  onGenerateProposal,
}: KanbanBoardProps) {
  const [view, setView] = useState<PipelineView>("board");
  const [search, setSearch] = useState("");
  const [nicheFilter, setNicheFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState<LeadStage | "all">("all");
  const [originFilter, setOriginFilter] = useState<LeadOrigin | "all">("all");
  const [noFollowupOnly, setNoFollowupOnly] = useState(false);
  const [staleDays, setStaleDays] = useState<number>(0);
  const [sortBy, setSortBy] = useState<PipelineSort>("followup");

  const [expandedEmptyStages, setExpandedEmptyStages] = useState<
    Record<string, boolean>
  >({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "board" || saved === "list") setView(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  function handleChangeView(next: PipelineView) {
    setView(next);
    try {
      localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  // Cadência por empresa a partir das interações
  const cadenceByCompany = useMemo(() => {
    const map = new Map<
      string,
      { attempts: number; lastDate: string | null; daysSinceLast: number | null }
    >();
    for (const inter of interactions) {
      if (inter.type === "mudanca_etapa") continue;
      const cur = map.get(inter.company_id) ?? {
        attempts: 0,
        lastDate: null,
        daysSinceLast: null,
      };
      cur.attempts += 1;
      const dStr = inter.occurred_at.slice(0, 10);
      if (!cur.lastDate || dStr > cur.lastDate) {
        cur.lastDate = dStr;
      }
      map.set(inter.company_id, cur);
    }
    for (const [k, v] of map.entries()) {
      if (v.lastDate) {
        const diff = diffDaysFromToday(v.lastDate);
        v.daysSinceLast = diff !== null ? Math.max(0, -diff) : null;
      }
      map.set(k, v);
    }
    return map;
  }, [interactions]);

  const convertedCompanyIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of projects) {
      if (p.company_id) ids.add(p.company_id);
      if (p.lead_id) ids.add(p.lead_id);
    }
    return ids;
  }, [projects]);

  const allNiches = useMemo(() => {
    const set = new Set<string>(DEFAULT_NICHES);
    for (const c of companies) {
      if (c.niche) set.add(c.niche);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [companies]);

  const normalizedQuery = search.trim().toLowerCase();

  const filteredCompanies = useMemo(() => {
    const list = companies.filter((c) => {
      if (onlyFollowups) {
        if (c.stage === "fechado" || c.stage === "perdido") return false;
        const d = diffDaysFromToday(c.next_followup_date);
        if (d === null || d > 0) return false;
      }

      if (noFollowupOnly) {
        if (c.stage === "fechado" || c.stage === "perdido") return false;
        if (c.next_followup_date) return false;
      }

      if (nicheFilter !== "all" && c.niche !== nicheFilter) return false;
      if (stageFilter !== "all" && c.stage !== stageFilter) return false;
      if (originFilter !== "all" && (c.origin ?? "outro") !== originFilter)
        return false;

      if (staleDays > 0) {
        if (c.stage === "fechado" || c.stage === "perdido") return false;
        const cad = cadenceByCompany.get(c.id);
        const lastRef = cad?.lastDate ?? c.updated_at.slice(0, 10);
        const diff = diffDaysFromToday(lastRef);
        const elapsed = diff !== null ? -diff : 999;
        if (elapsed < staleDays) return false;
      }

      if (!normalizedQuery) return true;
      return (
        c.name.toLowerCase().includes(normalizedQuery) ||
        c.contact_name.toLowerCase().includes(normalizedQuery) ||
        c.niche.toLowerCase().includes(normalizedQuery) ||
        (c.pain_points ?? []).some((p) =>
          p.toLowerCase().includes(normalizedQuery)
        )
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "value") {
        const valA = Number(a.setup_value || 0) + Number(a.monthly_value || 0);
        const valB = Number(b.setup_value || 0) + Number(b.monthly_value || 0);
        return valB - valA;
      }
      if (sortBy === "last_contact") {
        const lastA =
          cadenceByCompany.get(a.id)?.lastDate ?? a.updated_at.slice(0, 10);
        const lastB =
          cadenceByCompany.get(b.id)?.lastDate ?? b.updated_at.slice(0, 10);
        return lastB.localeCompare(lastA);
      }
      // followup (mais urgentes primeiro)
      const fA = a.next_followup_date ?? "9999-12-31";
      const fB = b.next_followup_date ?? "9999-12-31";
      return fA.localeCompare(fB);
    });
  }, [
    companies,
    onlyFollowups,
    noFollowupOnly,
    nicheFilter,
    stageFilter,
    originFilter,
    staleDays,
    normalizedQuery,
    sortBy,
    cadenceByCompany,
  ]);

  const activeFiltersCount =
    (onlyFollowups ? 1 : 0) +
    (noFollowupOnly ? 1 : 0) +
    (nicheFilter !== "all" ? 1 : 0) +
    (stageFilter !== "all" ? 1 : 0) +
    (originFilter !== "all" ? 1 : 0) +
    (staleDays > 0 ? 1 : 0);

  function clearAllFilters() {
    if (onlyFollowups) onToggleOnlyFollowups();
    setNoFollowupOnly(false);
    setNicheFilter("all");
    setStageFilter("all");
    setOriginFilter("all");
    setStaleDays(0);
    setSearch("");
  }

  function handleDragStart(e: DragEvent<HTMLDivElement>, companyId: string) {
    setDraggingId(companyId);
    e.dataTransfer.setData("text/plain", companyId);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverStage(null);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>, stageId: LeadStage) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverStage !== stageId) {
      setDragOverStage(stageId);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>, stageId: LeadStage) {
    e.preventDefault();
    const companyId = e.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    setDragOverStage(null);

    if (!companyId) return;
    const company = companies.find((c) => c.id === companyId);
    if (!company || company.stage === stageId) return;

    onMoveCompany(company, stageId);
  }

  const visibleStages =
    stageFilter === "all"
      ? LEAD_STAGES
      : LEAD_STAGES.filter((s) => s.id === stageFilter);

  return (
    <div className="space-y-4">
      {/* Barra principal: Busca + Alternância Quadro/Lista + Novo Lead */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa, contato, nicho ou dor..."
            className="crm-input h-9 w-full rounded-lg pl-9 pr-8 type-secondary"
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

        <div className="flex flex-wrap items-center gap-2">
          {/* Alternância Quadro / Lista */}
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
            <button
              type="button"
              onClick={() => handleChangeView("board")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 type-label transition-colors cursor-pointer ${
                view === "board"
                  ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Quadro</span>
            </button>
            <button
              type="button"
              onClick={() => handleChangeView("list")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 type-label transition-colors cursor-pointer ${
                view === "list"
                  ? "bg-[var(--primary-soft)] text-[var(--primary)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <List className="h-4 w-4" />
              <span>Lista</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleOnlyFollowups}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 type-label transition-colors cursor-pointer"
            style={
              onlyFollowups
                ? {
                    backgroundColor: "var(--warning-soft)",
                    borderColor: "var(--status-warn-border)",
                    color: "var(--warning-soft-text)",
                  }
                : {
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--text-muted)",
                  }
            }
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Follow-ups hoje</span>
          </button>

          <button
            type="button"
            onClick={() => setNoFollowupOnly((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 type-label transition-colors cursor-pointer"
            style={
              noFollowupOnly
                ? {
                    backgroundColor: "var(--info-soft)",
                    borderColor: "var(--border-strong)",
                    color: "var(--info-soft-text)",
                  }
                : {
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    color: "var(--text-muted)",
                  }
            }
          >
            <span>Sem follow-up</span>
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenNewLead("mapeado")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-3.5 text-[13px] leading-[18px] font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Novo lead</span>
          </motion.button>
        </div>
      </div>

      {/* Barra de filtros estruturados & ordenação */}
      <div className="crm-surface rounded-xl p-3 flex flex-wrap items-center gap-2.5">
        <select
          aria-label="Filtrar por etapa"
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as LeadStage | "all")}
          className="crm-input h-8 rounded-lg px-2.5 type-label"
        >
          <option value="all">Todas as etapas</option>
          {LEAD_STAGES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por nicho"
          value={nicheFilter}
          onChange={(e) => setNicheFilter(e.target.value)}
          className="crm-input h-8 rounded-lg px-2.5 type-label"
        >
          <option value="all">Todos os nichos</option>
          {allNiches.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por origem"
          value={originFilter}
          onChange={(e) =>
            setOriginFilter(e.target.value as LeadOrigin | "all")
          }
          className="crm-input h-8 rounded-lg px-2.5 type-label"
        >
          <option value="all">Todas as origens</option>
          {LEAD_ORIGINS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar sem contato há X dias"
          value={String(staleDays)}
          onChange={(e) => setStaleDays(Number(e.target.value))}
          className="crm-input h-8 rounded-lg px-2.5 type-label"
        >
          <option value="0">Qualquer recência</option>
          <option value="3">Sem contato há 3+ dias</option>
          <option value="7">Sem contato há 7+ dias</option>
          <option value="14">Sem contato há 14+ dias</option>
        </select>

        <div className="sm:ml-auto flex items-center gap-2">
          <label className="type-label text-[var(--text-muted)]">
            Ordenar:
          </label>
          <select
            aria-label="Ordenar leads"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as PipelineSort)}
            className="crm-input h-8 rounded-lg px-2.5 type-label"
          >
            <option value="followup">Follow-up mais urgente</option>
            <option value="value">Maior valor</option>
            <option value="last_contact">Última interação</option>
          </select>

          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="type-label text-[var(--primary)] hover:underline cursor-pointer"
            >
              Limpar ({activeFiltersCount})
            </button>
          )}
        </div>
      </div>

      {/* VISÃO LISTA */}
      {view === "list" ? (
        filteredCompanies.length === 0 ? (
          <EmptyState
            bordered
            icon={Search}
            title="Nenhum lead encontrado"
            description="Ajuste os filtros ou cadastre um novo prospect para iniciar o funil."
            action={
              <button
                type="button"
                onClick={() => onOpenNewLead("mapeado")}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 text-[13px] font-semibold text-[var(--primary-fg)] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Novo lead
              </button>
            }
          />
        ) : (
          <>
            {/* Tabela Desktop */}
            <div className="hidden lg:block crm-surface rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)] type-group-label">
                      <th className="py-3 px-4 font-medium">Empresa / Contato</th>
                      <th className="py-3 px-4 font-medium">Etapa</th>
                      <th className="py-3 px-4 font-medium">Nicho / Origem</th>
                      <th className="py-3 px-4 font-medium">Cadência</th>
                      <th className="py-3 px-4 font-medium">Follow-up</th>
                      <th className="py-3 px-4 font-medium text-right">
                        Setup / Mensal
                      </th>
                      <th className="py-3 px-4 font-medium text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] type-secondary">
                    {filteredCompanies.map((c) => {
                      const stageMeta = LEAD_STAGES.find((s) => s.id === c.stage);
                      const cad = cadenceByCompany.get(c.id);
                      const days = diffDaysFromToday(c.next_followup_date);
                      const isOverdue =
                        days !== null &&
                        days < 0 &&
                        c.stage !== "fechado" &&
                        c.stage !== "perdido";
                      const isToday =
                        days === 0 &&
                        c.stage !== "fechado" &&
                        c.stage !== "perdido";
                      const waUrl = buildWhatsAppUrl({
                        phone: c.whatsapp,
                        decision_maker: c.contact_name,
                        company_name: c.name,
                        stage: c.stage,
                        pain_points: c.pain_points,
                      });
                      const originLabel =
                        LEAD_ORIGINS.find((o) => o.id === c.origin)?.label ??
                        "Outro";

                      return (
                        <tr
                          key={c.id}
                          className="min-h-[48px] hover:bg-[var(--surface-muted)] transition-colors"
                        >
                          <td className="py-3 px-4">
                            <Link
                              href={`/clientes/${c.id}`}
                              className="type-body font-semibold text-[var(--text)] hover:text-[var(--primary)]"
                            >
                              {c.name}
                            </Link>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 type-label text-[var(--text-muted)]">
                              <span>{c.contact_name}</span>
                              {!c.has_website && (
                                <Badge tone="warning">Sem site</Badge>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <select
                              aria-label={`Alterar etapa de ${c.name}`}
                              value={c.stage}
                              onChange={(e) =>
                                onMoveCompany(c, e.target.value as LeadStage)
                              }
                              className="crm-input h-8 rounded-lg px-2 type-label"
                              style={{
                                borderLeftWidth: 3,
                                borderLeftColor: stageMeta?.colorHex,
                              }}
                            >
                              {LEAD_STAGES.map((s) => (
                                <option key={s.id} value={s.id}>
                                  {s.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-[var(--text)]">{c.niche}</p>
                            <p className="type-label text-[var(--text-muted)]">
                              {originLabel}
                            </p>
                          </td>
                          <td className="py-3 px-4 tabular-nums type-label text-[var(--text-muted)]">
                            {cad && cad.attempts > 0 ? (
                              <>
                                <p className="text-[var(--text)] font-medium">
                                  {cad.attempts}{" "}
                                  {cad.attempts === 1
                                    ? "tentativa"
                                    : "tentativas"}
                                </p>
                                <p>
                                  Último:{" "}
                                  {cad.lastDate
                                    ? formatDateShortBR(cad.lastDate)
                                    : "—"}
                                </p>
                              </>
                            ) : (
                              <span>Sem registro</span>
                            )}
                          </td>
                          <td className="py-3 px-4 tabular-nums">
                            {c.next_followup_date ? (
                              <Badge
                                tone={
                                  isOverdue
                                    ? "danger"
                                    : isToday
                                    ? "warning"
                                    : "neutral"
                                }
                              >
                                {isOverdue
                                  ? `${Math.abs(days!)}d atraso`
                                  : isToday
                                  ? "Hoje"
                                  : formatDateShortBR(c.next_followup_date)}
                              </Badge>
                            ) : (
                              <span className="type-label text-[var(--text-muted)]">
                                Sem data
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                            <p className="font-semibold text-[var(--text)]">
                              {formatCurrencyCompact(Number(c.setup_value || 0))}
                            </p>
                            <p className="type-label text-[var(--text-muted)]">
                              +{formatCurrencyCompact(Number(c.monthly_value || 0))}
                              /mês
                            </p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onLogContact(c)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                              >
                                <Send className="h-3.5 w-3.5" />
                                Contato
                              </button>
                              <button
                                type="button"
                                onClick={() => onGenerateProposal(c)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Proposta
                              </button>
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--success-soft)] px-2.5 type-label text-[var(--success-soft-text)]"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  WhatsApp
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards na Lista */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 lg:hidden">
              {filteredCompanies.map((c) => {
                const stageMeta = LEAD_STAGES.find((s) => s.id === c.stage);
                return (
                  <article
                    key={c.id}
                    className="crm-surface rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link href={`/clientes/${c.id}`} className="min-w-0">
                        <p className="type-card-title text-[var(--text)] truncate">
                          {c.name}
                        </p>
                        <p className="type-label text-[var(--text-muted)] truncate">
                          {c.contact_name} · {c.niche}
                        </p>
                      </Link>
                      <Badge
                        dotColor={stageMeta?.colorHex}
                        tone="neutral"
                      >
                        {stageMeta?.shortLabel ?? c.stage}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
                      <span className="tabular-nums type-label font-medium text-[var(--text)]">
                        {formatCurrencyCompact(Number(c.setup_value || 0))} +{" "}
                        {formatCurrencyCompact(Number(c.monthly_value || 0))}/m
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onLogContact(c)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Contato
                        </button>
                        <button
                          type="button"
                          onClick={() => onGenerateProposal(c)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 type-label text-[var(--text)] cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Proposta
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )
      ) : (
        /* VISÃO QUADRO (KANBAN com colunas vazias recolhíveis) */
        <div className="flex gap-3 sm:gap-3.5 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 scroll-px-4 sm:scroll-px-0 snap-x snap-mandatory lg:snap-none scroll-smooth">
          {visibleStages.map((stage) => {
            const columnItems = filteredCompanies.filter(
              (c) => c.stage === stage.id
            );
            const colSetup = columnItems.reduce(
              (acc, c) => acc + Number(c.setup_value || 0),
              0
            );
            const colMonthly = columnItems.reduce(
              (acc, c) => acc + Number(c.monthly_value || 0),
              0
            );
            const isOver = dragOverStage === stage.id;
            const isEmpty = columnItems.length === 0;
            const isCollapsed =
              isEmpty &&
              stageFilter === "all" &&
              !expandedEmptyStages[stage.id] &&
              !isOver;

            if (isCollapsed) {
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => handleDragOver(e, stage.id)}
                  onDragLeave={() => {
                    if (dragOverStage === stage.id) setDragOverStage(null);
                  }}
                  onDrop={(e) => handleDrop(e, stage.id)}
                  className="snap-start shrink-0 w-[132px] lg:w-[68px] rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-muted)]/70 hover:bg-[var(--surface-muted)] transition-colors flex flex-col items-center justify-between py-3 px-2 min-h-[200px] lg:min-h-[420px]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEmptyStages((prev) => ({
                        ...prev,
                        [stage.id]: true,
                      }))
                    }
                    title={`Expandir coluna ${stage.label} (vazia)`}
                    aria-label={`Expandir coluna vazia ${stage.label}`}
                    className="flex flex-col items-center gap-2 cursor-pointer w-full"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: stage.colorHex }}
                    />
                    <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                      0
                    </span>
                    <span className="type-label text-[var(--text-muted)] text-center leading-tight lg:[writing-mode:vertical-rl] lg:rotate-180 lg:mt-2">
                      {stage.label}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenNewLead(stage.id)}
                    title={`Adicionar lead em ${stage.label}`}
                    aria-label={`Adicionar lead em ${stage.label}`}
                    className="mt-2 flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={stage.id}
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={() => {
                  if (dragOverStage === stage.id) setDragOverStage(null);
                }}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`snap-start snap-always shrink-0 rounded-xl border transition-colors flex flex-col max-h-[calc(100dvh-250px)] min-h-[420px] ${
                  stageFilter !== "all"
                    ? "w-full max-w-none lg:w-[360px]"
                    : "w-[86vw] max-w-[330px] sm:w-[310px] lg:w-[300px]"
                } ${
                  isOver
                    ? "bg-[var(--primary-soft)] border-[var(--primary)]"
                    : "bg-[var(--surface-muted)] border-[var(--border)]"
                }`}
              >
                {/* Cabeçalho da coluna */}
                <div className="px-3.5 py-3 border-b border-[var(--border)] flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: stage.colorHex }}
                      />
                      <h3 className="type-card-title text-[var(--text)] truncate">
                        {stage.label}
                      </h3>
                      <span className="rounded-full bg-[var(--surface)] border border-[var(--border)] px-2 py-0.5 tabular-nums type-label text-[var(--text-muted)]">
                        {columnItems.length}
                      </span>
                    </div>
                    <p className="mt-1 tabular-nums type-label text-[var(--text-muted)]">
                      Setup {formatCurrencyCompact(colSetup)} · Mensal{" "}
                      {formatCurrencyCompact(colMonthly)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isEmpty && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEmptyStages((prev) => ({
                            ...prev,
                            [stage.id]: false,
                          }))
                        }
                        title="Recolher coluna vazia"
                        aria-label={`Recolher coluna ${stage.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenNewLead(stage.id)}
                      title={`Adicionar em ${stage.label}`}
                      aria-label={`Adicionar lead em ${stage.label}`}
                      className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Cartões */}
                <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
                  <AnimatePresence initial={false}>
                    {columnItems.map((company) => {
                      const followupDays = diffDaysFromToday(
                        company.next_followup_date
                      );
                      const isOverdue =
                        followupDays !== null &&
                        followupDays < 0 &&
                        company.stage !== "fechado" &&
                        company.stage !== "perdido";
                      const isToday =
                        followupDays === 0 &&
                        company.stage !== "fechado" &&
                        company.stage !== "perdido";
                      const waUrl = buildWhatsAppUrl({
                        phone: company.whatsapp,
                        decision_maker: company.contact_name,
                        company_name: company.name,
                        stage: company.stage,
                        pain_points: company.pain_points,
                      });
                      const alreadyInProduction =
                        convertedCompanyIds.has(company.id) ||
                        (company.legacy_lead_id
                          ? convertedCompanyIds.has(company.legacy_lead_id)
                          : false);
                      const visiblePains = (company.pain_points ?? []).slice(
                        0,
                        3
                      );
                      const extraPainsCount = Math.max(
                        0,
                        (company.pain_points?.length ?? 0) - 3
                      );
                      const cad = cadenceByCompany.get(company.id);

                      return (
                        <motion.div
                          key={company.id}
                          layout
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={APPLE_FAST}
                        >
                          <div
                            draggable
                            onDragStart={(e) => handleDragStart(e, company.id)}
                            onDragEnd={handleDragEnd}
                            onClick={() => onOpenCompany(company)}
                            className={`group crm-surface rounded-xl p-3.5 transition-colors cursor-pointer hover:border-[var(--border-strong)] ${
                              draggingId === company.id ? "opacity-45" : ""
                            }`}
                            style={{
                              borderColor: isOverdue
                                ? "var(--status-danger-border)"
                                : undefined,
                            }}
                          >
                            {/* Empresa & Contato */}
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1">
                                  <GripVertical className="hidden lg:block h-3.5 w-3.5 text-[var(--text-muted)]/40 group-hover:text-[var(--text-muted)] shrink-0 -ml-1 cursor-grab" />
                                  <h4 className="type-card-title text-[var(--text)] truncate">
                                    {company.name}
                                  </h4>
                                </div>
                                <p className="mt-0.5 type-label text-[var(--text-muted)] truncate">
                                  {company.contact_name}
                                </p>
                              </div>
                              {!company.has_website && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 type-label shrink-0"
                                  style={{
                                    backgroundColor: "var(--warning-soft)",
                                    color: "var(--warning-soft-text)",
                                  }}
                                >
                                  <Globe className="h-3 w-3" />
                                  Sem site
                                </span>
                              )}
                            </div>

                            {/* Nicho & Dores (máx. 3 + "+N") */}
                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 type-label text-[var(--text-muted)]">
                                {company.niche}
                              </span>
                              {visiblePains.map((pain) => (
                                <span
                                  key={pain}
                                  className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 type-label text-[var(--text-muted)]"
                                >
                                  {pain}
                                </span>
                              ))}
                              {extraPainsCount > 0 && (
                                <span className="tabular-nums type-label text-[var(--text-muted)]">
                                  +{extraPainsCount}
                                </span>
                              )}
                            </div>

                            {/* Cadência visível */}
                            {cad && cad.attempts > 0 && (
                              <p className="mt-2 tabular-nums type-label text-[var(--text-muted)]">
                                {cad.attempts}{" "}
                                {cad.attempts === 1 ? "contato" : "contatos"} ·
                                último em{" "}
                                {cad.lastDate
                                  ? formatDateShortBR(cad.lastDate)
                                  : "—"}
                              </p>
                            )}

                            {/* Valores + Follow-up com selo de urgência */}
                            <div className="mt-2.5 pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
                              <div className="tabular-nums type-label font-semibold text-[var(--text)] truncate">
                                {formatCurrencyCompact(
                                  Number(company.setup_value || 0)
                                )}
                                <span className="font-normal text-[var(--text-muted)]">
                                  {" "}
                                  +{" "}
                                  {formatCurrencyCompact(
                                    Number(company.monthly_value || 0)
                                  )}
                                  /m
                                </span>
                              </div>

                              {company.next_followup_date && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 tabular-nums type-label shrink-0"
                                  style={
                                    isOverdue
                                      ? {
                                          color: "var(--danger-soft-text)",
                                          backgroundColor: "var(--danger-soft)",
                                        }
                                      : isToday
                                      ? {
                                          color: "var(--warning-soft-text)",
                                          backgroundColor:
                                            "var(--warning-soft)",
                                        }
                                      : {
                                          color: "var(--text-muted)",
                                          backgroundColor:
                                            "var(--surface-muted)",
                                        }
                                  }
                                >
                                  <Calendar className="h-3 w-3" />
                                  {isOverdue
                                    ? `Atrasado (${formatDateShortBR(
                                        company.next_followup_date
                                      )})`
                                    : isToday
                                    ? "Hoje"
                                    : formatDateShortBR(
                                        company.next_followup_date
                                      )}
                                </span>
                              )}
                            </div>

                            {/* Ações com texto explícito (nunca ícone mudo) */}
                            <div
                              className="mt-2.5 pt-2 border-t border-[var(--border)] flex flex-wrap items-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:bg-[var(--success-soft)] px-2 type-label text-[var(--success-soft-text)] transition-colors"
                                >
                                  <MessageCircle className="h-3.5 w-3.5" />
                                  <span>WhatsApp</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => onGenerateProposal(company)}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-2 type-label text-[var(--text)] transition-colors cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                <span>Proposta</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onLogContact(company)}
                                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] hover:border-[var(--border-strong)] px-2 type-label text-[var(--text)] transition-colors cursor-pointer"
                              >
                                <Send className="h-3.5 w-3.5" />
                                <span>Contato</span>
                              </button>
                            </div>

                            {/* Seletor de etapa acessível (mobile + teclado) */}
                            <div
                              className="mt-2 lg:hidden"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <select
                                aria-label={`Mover etapa de ${company.name}`}
                                value={company.stage}
                                onChange={(e) =>
                                  onMoveCompany(
                                    company,
                                    e.target.value as LeadStage
                                  )
                                }
                                className="crm-input h-8 w-full rounded-lg px-2 type-label text-[var(--text-muted)]"
                              >
                                {LEAD_STAGES.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    Etapa: {s.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {/* Fechado -> Criar projeto + recorrência */}
                            {stage.id === "fechado" && (
                              <div
                                className="mt-2.5 pt-2 border-t border-[var(--border)]"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {alreadyInProduction ? (
                                  <div
                                    className="flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 type-label font-medium"
                                    style={{
                                      color: "var(--success-soft-text)",
                                      backgroundColor: "var(--success-soft)",
                                    }}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Em produção</span>
                                  </div>
                                ) : (
                                  <motion.button
                                    type="button"
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() =>
                                      onConvertToProduction(company)
                                    }
                                    className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] px-2.5 py-1.5 type-label font-semibold text-[var(--primary-fg)] transition cursor-pointer"
                                  >
                                    <span>Criar projeto + recorrência</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  </motion.button>
                                )}
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {isEmpty && (
                    <div className="rounded-lg border border-dashed border-[var(--border)] py-7 px-3 text-center">
                      <p className="type-label text-[var(--text-muted)]">
                        Arraste um lead para cá ou clique em +
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
