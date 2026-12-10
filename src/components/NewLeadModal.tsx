"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import {
  DEFAULT_NICHES,
  DEFAULT_PAIN_POINTS,
  LEAD_STAGES,
  type Lead,
  type LeadStage,
} from "@/types/database";
import { getTodayISO } from "@/lib/format";
import { APPLE_MODAL } from "@/lib/motion";

interface NewLeadModalProps {
  open: boolean;
  defaultStage: LeadStage;
  onClose: () => void;
  onCreateLead: (
    payload: Omit<Lead, "id" | "created_at" | "updated_at">
  ) => Promise<void>;
}

export function NewLeadModal({
  open,
  defaultStage,
  onClose,
  onCreateLead,
}: NewLeadModalProps) {
  const [companyName, setCompanyName] = useState("");
  const [decisionMaker, setDecisionMaker] = useState("");
  const [phone, setPhone] = useState("");
  const [niche, setNiche] = useState("Comércio");
  const [stage, setStage] = useState<LeadStage>(defaultStage);
  const [setupValue, setSetupValue] = useState("1500");
  const [monthlyValue, setMonthlyValue] = useState("250");
  const [nextFollowupDate, setNextFollowupDate] = useState(getTodayISO());
  const [instagramUrl, setInstagramUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [painPoints, setPainPoints] = useState<string[]>(["Sem site"]);
  const [initialNote, setInitialNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setStage(defaultStage);
      setNextFollowupDate(getTodayISO());
    }
  }, [open, defaultStage]);

  function togglePain(tag: string) {
    setPainPoints((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!companyName.trim() || !decisionMaker.trim()) return;
    setSubmitting(true);
    try {
      await onCreateLead({
        company_name: companyName.trim(),
        decision_maker: decisionMaker.trim(),
        phone: phone.trim() || null,
        niche: niche.trim() || "Comércio",
        pain_points: painPoints,
        stage,
        setup_value: Number(setupValue) || 0,
        monthly_value: Number(monthlyValue) || 0,
        next_followup_date: nextFollowupDate || null,
        instagram_url: instagramUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
        notes_history: initialNote.trim()
          ? [
              {
                id: String(Date.now()),
                content: initialNote.trim(),
                created_at: new Date().toISOString(),
              },
            ]
          : [],
        position: 0,
      });

      setCompanyName("");
      setDecisionMaker("");
      setPhone("");
      setInstagramUrl("");
      setWebsiteUrl("");
      setInitialNote("");
      setPainPoints(["Sem site"]);
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 6 }}
            transition={APPLE_MODAL}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Novo lead
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Empresa / Negócio *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex: Barbearia Dom Pedro"
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Contato *
                  </label>
                  <input
                    type="text"
                    required
                    value={decisionMaker}
                    onChange={(e) => setDecisionMaker(e.target.value)}
                    placeholder="Ex: Ricardo Silva"
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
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
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Nicho
                  </label>
                  <input
                    type="text"
                    list="new-lead-niches"
                    value={niche}
                    onChange={(e) => setNiche(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                  <datalist id="new-lead-niches">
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
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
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
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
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
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Follow-up
                  </label>
                  <input
                    type="date"
                    value={nextFollowupDate}
                    onChange={(e) => setNextFollowupDate(e.target.value)}
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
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
                    placeholder="@empresa"
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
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
                    className="w-full rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Dor principal
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_PAIN_POINTS.map((tag) => {
                    const selected = painPoints.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => togglePain(tag)}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                          selected
                            ? "bg-[var(--accent-bg)] text-[var(--accent-fg)] border-transparent"
                            : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Observação inicial
                </label>
                <textarea
                  rows={2}
                  value={initialNote}
                  onChange={(e) => setInitialNote(e.target.value)}
                  placeholder="Contexto rápido do lead..."
                  className="w-full resize-none rounded-lg bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-bg)] hover:bg-[var(--accent-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--accent-fg)] transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{submitting ? "Salvando..." : "Criar lead"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
