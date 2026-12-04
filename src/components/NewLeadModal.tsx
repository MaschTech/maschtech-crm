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
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Novo Lead de Prospecção
                </h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Adicione uma oportunidade ao funil comercial da Masch Tech
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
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
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Decisor *
                  </label>
                  <input
                    type="text"
                    required
                    value={decisionMaker}
                    onChange={(e) => setDecisionMaker(e.target.value)}
                    placeholder="Ex: Ricardo Silva"
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/60"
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
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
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
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                  <datalist id="new-lead-niches">
                    {DEFAULT_NICHES.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Etapa Inicial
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
                    Setup Estimado (R$)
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
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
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
                    Instagram
                  </label>
                  <input
                    type="text"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="@empresa"
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                    Site atual (se houver)
                  </label>
                  <input
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none focus:border-emerald-500/60"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-[var(--text-secondary)]">
                  Dor Identificada
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DEFAULT_PAIN_POINTS.map((tag) => {
                    const selected = painPoints.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => togglePain(tag)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer ${
                          selected
                            ? "bg-amber-500/15 border-amber-500/35 text-amber-400"
                            : "bg-[var(--bg-subtle)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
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
                  Anotação Inicial (opcional)
                </label>
                <textarea
                  rows={2}
                  value={initialNote}
                  onChange={(e) => setInitialNote(e.target.value)}
                  placeholder="Ex: Encontrado no Google Maps com 4.9 estrelas, mas sem link de agendamento."
                  className="w-full resize-none rounded-xl bg-[var(--bg-input)] border border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-emerald-500/60"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-zinc-950 transition cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{submitting ? "Criando..." : "Adicionar Lead"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
