"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  ExternalLink,
  FileText,
  Globe,
  Instagram,
  MessageCircle,
  Plus,
  Save,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  DEFAULT_NICHES,
  DEFAULT_PAIN_POINTS,
  LEAD_STAGES,
  type Lead,
  type LeadStage,
  type NoteEntry,
} from "@/types/database";
import {
  buildWhatsAppUrl,
  formatDateTimeBR,
  normalizeUrl,
} from "@/lib/format";
import { APPLE_SHEET_SPRING } from "@/lib/motion";

interface LeadSheetDrawerProps {
  lead: Lead | null;
  onClose: () => void;
  onUpdateLead: (id: string, patch: Partial<Lead>) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
  onConvertLeadToProject: (lead: Lead) => void;
  onGenerateProposalFromLead: (lead: Lead) => void;
}

export function LeadSheetDrawer({
  lead,
  onClose,
  onUpdateLead,
  onDeleteLead,
  onConvertLeadToProject,
  onGenerateProposalFromLead,
}: LeadSheetDrawerProps) {
  const [companyName, setCompanyName] = useState("");
  const [decisionMaker, setDecisionMaker] = useState("");
  const [phone, setPhone] = useState("");
  const [niche, setNiche] = useState("");
  const [stage, setStage] = useState<LeadStage>("mapeado");
  const [setupValue, setSetupValue] = useState("0");
  const [monthlyValue, setMonthlyValue] = useState("0");
  const [nextFollowupDate, setNextFollowupDate] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [painPoints, setPainPoints] = useState<string[]>([]);
  const [customPain, setCustomPain] = useState("");
  const [newNote, setNewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!lead) return;
    setCompanyName(lead.company_name);
    setDecisionMaker(lead.decision_maker);
    setPhone(lead.phone ?? "");
    setNiche(lead.niche);
    setStage(lead.stage);
    setSetupValue(String(lead.setup_value ?? 0));
    setMonthlyValue(String(lead.monthly_value ?? 0));
    setNextFollowupDate(lead.next_followup_date ?? "");
    setInstagramUrl(lead.instagram_url ?? "");
    setWebsiteUrl(lead.website_url ?? "");
    setPainPoints(lead.pain_points ?? []);
    setCustomPain("");
    setNewNote("");
    setConfirmDelete(false);
  }, [lead]);

  useEffect(() => {
    if (!lead) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lead, onClose]);

  function togglePain(tag: string) {
    setPainPoints((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  function addCustomPain() {
    const clean = customPain.trim();
    if (!clean) return;
    if (!painPoints.includes(clean)) {
      setPainPoints((prev) => [...prev, clean]);
    }
    setCustomPain("");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!lead) return;
    setSaving(true);
    try {
      await onUpdateLead(lead.id, {
        company_name: companyName.trim(),
        decision_maker: decisionMaker.trim(),
        phone: phone.trim() || null,
        niche: niche.trim() || "Comércio",
        stage,
        setup_value: Number(setupValue) || 0,
        monthly_value: Number(monthlyValue) || 0,
        next_followup_date: nextFollowupDate || null,
        instagram_url: instagramUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
        pain_points: painPoints,
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleAddNote() {
    if (!lead || !newNote.trim()) return;
    const entry: NoteEntry = {
      id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : String(Date.now()),
      content: newNote.trim(),
      created_at: new Date().toISOString(),
    };
    const updatedHistory = [entry, ...(lead.notes_history ?? [])];
    setNewNote("");
    await onUpdateLead(lead.id, { notes_history: updatedHistory });
  }

  async function handleDeleteNote(noteId: string) {
    if (!lead) return;
    const updatedHistory = (lead.notes_history ?? []).filter(
      (n) => n.id !== noteId
    );
    await onUpdateLead(lead.id, { notes_history: updatedHistory });
  }

  const previewLead = lead
    ? {
        ...lead,
        company_name: companyName || lead.company_name,
        decision_maker: decisionMaker || lead.decision_maker,
        phone: phone || lead.phone,
        stage,
        pain_points: painPoints,
      }
    : null;

  const waUrl = previewLead ? buildWhatsAppUrl(previewLead) : null;
  const igHref = normalizeUrl(instagramUrl);
  const siteHref = normalizeUrl(websiteUrl);

  return (
    <AnimatePresence>
      {lead && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${lead.company_name}`}
          className="no-print fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={APPLE_SHEET_SPRING}
            className="relative z-10 flex h-[100dvh] w-full max-w-lg flex-col bg-[var(--bg-surface-elevated)] border-l border-[var(--border-hairline)] shadow-2xl"
          >
            {/* Pinned Header */}
            <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-4 sm:px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                  {lead.company_name}
                </h2>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {lead.decision_maker}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </a>
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>
            </div>

            {/* Internal Scrollable Body */}
            <div className="flex-1 overflow-y-auto min-h-0 px-4 sm:px-5 py-4 space-y-5">
              {(igHref || siteHref) && (
                <div className="flex flex-wrap gap-2">
                  {igHref && (
                    <a
                      href={igHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Instagram className="h-3.5 w-3.5" />
                      <span>Instagram</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  )}
                  {siteHref && (
                    <a
                      href={siteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      <Globe className="h-3.5 w-3.5" />
                      <span>Site atual</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  )}
                </div>
              )}

              <form
                id="lead-sheet-form"
                onSubmit={handleSave}
                className="space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Empresa / Negócio
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="crm-input w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Contato / Decisor
                    </label>
                    <input
                      type="text"
                      required
                      value={decisionMaker}
                      onChange={(e) => setDecisionMaker(e.target.value)}
                      className="crm-input w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="11999998888"
                      className="crm-input w-full rounded-lg px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Nicho
                    </label>
                    <input
                      type="text"
                      list="masch-niches-list"
                      value={niche}
                      onChange={(e) => setNiche(e.target.value)}
                      className="crm-input w-full rounded-lg px-3 py-2 text-xs"
                    />
                    <datalist id="masch-niches-list">
                      {DEFAULT_NICHES.map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Etapa
                    </label>
                    <select
                      value={stage}
                      onChange={(e) => setStage(e.target.value as LeadStage)}
                      className="crm-input w-full rounded-lg px-3 py-2 text-xs"
                    >
                      {LEAD_STAGES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Setup (R$)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={setupValue}
                      onChange={(e) => setSetupValue(e.target.value)}
                      className="crm-input w-full rounded-lg px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Mensal (R$)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={monthlyValue}
                      onChange={(e) => setMonthlyValue(e.target.value)}
                      className="crm-input w-full rounded-lg px-3 py-2 font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Follow-up
                    </label>
                    <input
                      type="date"
                      value={nextFollowupDate}
                      onChange={(e) => setNextFollowupDate(e.target.value)}
                      className="crm-input w-full rounded-lg px-3 py-2 font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Instagram
                    </label>
                    <input
                      type="text"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      placeholder="@perfil"
                      className="crm-input w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Site atual
                    </label>
                    <input
                      type="text"
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://..."
                      className="crm-input w-full rounded-lg px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Dores identificadas
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(
                      new Set([...DEFAULT_PAIN_POINTS, ...painPoints])
                    ).map((tag) => {
                      const active = painPoints.includes(tag);
                      return (
                        <motion.button
                          key={tag}
                          type="button"
                          whileTap={{ scale: 0.96 }}
                          onClick={() => togglePain(tag)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-transparent"
                              : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {tag}
                        </motion.button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customPain}
                      onChange={(e) => setCustomPain(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addCustomPain();
                        }
                      }}
                      placeholder="Outra dor..."
                      className="crm-input flex-1 rounded-lg px-3 py-1.5 text-xs"
                    />
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={addCustomPain}
                      aria-label="Adicionar dor"
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition-colors cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </motion.button>
                  </div>
                </div>
              </form>

              {/* Notes */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Anotações ({(lead.notes_history ?? []).length})
                  </h3>
                </div>

                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        handleAddNote();
                      }
                    }}
                    placeholder="Registrar contato, objeção ou próximo passo... (Ctrl+Enter)"
                    className="crm-input flex-1 resize-none rounded-lg px-3 py-2 text-xs"
                  />
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleAddNote}
                    disabled={!newNote.trim()}
                    className="self-end flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--accent-fg)] transition cursor-pointer"
                    title="Salvar anotação"
                    aria-label="Salvar anotação"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </motion.button>
                </div>

                <div className="space-y-2">
                  {(lead.notes_history ?? []).length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[var(--border-hairline)] px-3 py-4 text-center">
                      <p className="text-xs text-[var(--text-muted)]">
                        Nenhuma anotação registrada.
                      </p>
                    </div>
                  ) : (
                    (lead.notes_history ?? []).map((note) => (
                      <div
                        key={note.id}
                        className="group rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatDateTimeBR(note.created_at)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            className="opacity-65 sm:opacity-0 sm:group-hover:opacity-100 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition cursor-pointer"
                            title="Remover anotação"
                            aria-label="Remover anotação"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                          {note.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Pinned Responsive Footer */}
            <div className="shrink-0 border-t border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-4 sm:px-5 py-3 pb-safe flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Excluir</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteLead(lead.id);
                      onClose();
                    }}
                    className="rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer"
                    style={{
                      color: "var(--status-danger-text)",
                      backgroundColor: "var(--status-danger-bg)",
                      borderColor: "var(--status-danger-border)",
                    }}
                  >
                    Confirmar
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onGenerateProposalFromLead(lead);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Proposta</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onConvertLeadToProject(lead);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span>Produção</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <motion.button
                type="submit"
                form="lead-sheet-form"
                whileTap={{ scale: 0.98 }}
                disabled={saving}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 px-4 py-2 sm:py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Salvando..." : "Salvar"}</span>
              </motion.button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
