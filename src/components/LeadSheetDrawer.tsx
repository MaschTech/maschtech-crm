"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  ExternalLink,
  Globe,
  Instagram,
  MessageCircle,
  Plus,
  Rocket,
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

interface LeadSheetDrawerProps {
  lead: Lead | null;
  onClose: () => void;
  onUpdateLead: (id: string, patch: Partial<Lead>) => Promise<void>;
  onDeleteLead: (id: string) => Promise<void>;
  onConvertLeadToProject: (lead: Lead) => void;
}

export function LeadSheetDrawer({
  lead,
  onClose,
  onUpdateLead,
  onDeleteLead,
  onConvertLeadToProject,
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
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (lead) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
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
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Apple Sheet Drawer */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className="relative z-10 flex h-full w-full max-w-xl flex-col bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] shadow-[-24px_0_64px_rgba(0,0,0,0.45)]"
          >
            {/* Sheet Header */}
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Ficha do Lead
                </p>
                <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">
                  {lead.company_name}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500 hover:text-zinc-950 transition"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition cursor-pointer"
                  aria-label="Fechar painel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
              {/* Quick External Links Bar */}
              {(igHref || siteHref) && (
                <div className="flex flex-wrap gap-2">
                  {igHref && (
                    <a
                      href={igHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                    >
                      <Instagram className="h-3.5 w-3.5 text-pink-400" />
                      <span>Abrir Instagram</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  )}
                  {siteHref && (
                    <a
                      href={siteHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                    >
                      <Globe className="h-3.5 w-3.5 text-sky-400" />
                      <span>Site Atual</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>
                  )}
                </div>
              )}

              {/* Quick Edit Form */}
              <form id="lead-sheet-form" onSubmit={handleSave} className="space-y-4">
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
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Nome do Decisor
                    </label>
                    <input
                      type="text"
                      required
                      value={decisionMaker}
                      onChange={(e) => setDecisionMaker(e.target.value)}
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      WhatsApp (DDD + número)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="11999998888"
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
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
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                    <datalist id="masch-niches-list">
                      {DEFAULT_NICHES.map((n) => (
                        <option key={n} value={n} />
                      ))}
                    </datalist>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Etapa do Funil
                    </label>
                    <select
                      value={stage}
                      onChange={(e) => setStage(e.target.value as LeadStage)}
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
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
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Mensalidade (R$)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={monthlyValue}
                      onChange={(e) => setMonthlyValue(e.target.value)}
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)] flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Próx. Follow-up
                    </label>
                    <input
                      type="date"
                      value={nextFollowupDate}
                      onChange={(e) => setNextFollowupDate(e.target.value)}
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                      Instagram (URL ou @perfil)
                    </label>
                    <input
                      type="text"
                      value={instagramUrl}
                      onChange={(e) => setInstagramUrl(e.target.value)}
                      placeholder="@barbearia.premium"
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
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
                      placeholder="https://siteatual.com.br"
                      className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                    />
                  </div>
                </div>

                {/* Pain Points Picker */}
                <div className="space-y-2">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Dores Identificadas
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.from(
                      new Set([...DEFAULT_PAIN_POINTS, ...painPoints])
                    ).map((tag) => {
                      const active = painPoints.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => togglePain(tag)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer ${
                            active
                              ? "bg-amber-500/15 border-amber-500/35 text-amber-400"
                              : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {tag}
                        </button>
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
                      placeholder="Adicionar tag de dor personalizada..."
                      className="flex-1 rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/60"
                    />
                    <button
                      type="button"
                      onClick={addCustomPain}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:bg-[var(--bg-surface-hover)] px-3 py-1.5 text-xs text-[var(--text-secondary)] transition cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </form>

              {/* Notes History */}
              <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Histórico de Anotações
                  </h3>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {(lead.notes_history ?? []).length} registros
                  </span>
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
                    placeholder="Registrar ligação, objeção ou próximo passo... (Ctrl+Enter para enviar)"
                    className="flex-1 resize-none rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/60"
                  />
                  <button
                    type="button"
                    onClick={handleAddNote}
                    disabled={!newNote.trim()}
                    className="self-end flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-zinc-950 transition cursor-pointer"
                    title="Adicionar anotação"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  {(lead.notes_history ?? []).length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-3 text-center rounded-xl border border-dashed border-[var(--border-hairline)]">
                      Nenhuma anotação registrada ainda.
                    </p>
                  ) : (
                    (lead.notes_history ?? []).map((note) => (
                      <div
                        key={note.id}
                        className="group rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] p-3"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="font-mono text-[10px] text-[var(--text-muted)]">
                            {formatDateTimeBR(note.created_at)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-400 transition cursor-pointer"
                            title="Remover anotação"
                          >
                            <X className="h-3 w-3" />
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

            {/* Sticky Footer */}
            <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-muted)] hover:text-red-400 hover:border-red-500/30 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Excluir</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await onDeleteLead(lead.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/15 border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                  >
                    Confirmar exclusão
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onConvertLeadToProject(lead);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-2 text-xs font-medium text-emerald-400 transition cursor-pointer"
                >
                  <Rocket className="h-3.5 w-3.5" />
                  <span>Produção</span>
                </button>
              </div>

              <button
                type="submit"
                form="lead-sheet-form"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-zinc-950 transition cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{saving ? "Salvando..." : "Salvar Alterações"}</span>
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
