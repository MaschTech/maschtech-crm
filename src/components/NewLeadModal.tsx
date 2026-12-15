"use client";

import { useEffect, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import {
  DEFAULT_NICHES,
  DEFAULT_PAIN_POINTS,
  LEAD_STAGES,
  type Lead,
  type LeadStage,
} from "@/types/database";
import { getTodayISO } from "@/lib/format";
import { ModalShell } from "./ui/ModalShell";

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
    <ModalShell
      open={open}
      onClose={onClose}
      title="Novo lead"
      subtitle="Cadastre uma oportunidade no funil comercial"
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] hover:border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <motion.button
            type="submit"
            form="new-lead-form"
            whileTap={{ scale: 0.98 }}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] hover:bg-[var(--primary-hover)] disabled:opacity-50 px-3.5 py-1.5 font-display text-xs font-semibold text-[var(--primary-fg)] transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{submitting ? "Salvando..." : "Criar lead"}</span>
          </motion.button>
        </>
      }
    >
      <form id="new-lead-form" onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Empresa / Negócio *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="Ex: Barbearia Dom Pedro"
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Contato *
            </label>
            <input
              type="text"
              required
              value={decisionMaker}
              onChange={(e) => setDecisionMaker(e.target.value)}
              placeholder="Ex: Ricardo Silva"
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              WhatsApp
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="11999998888"
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Nicho
            </label>
            <input
              type="text"
              list="new-lead-niches"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
            <datalist id="new-lead-niches">
              {DEFAULT_NICHES.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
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
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Setup (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={setupValue}
              onChange={(e) => setSetupValue(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Mensal (R$)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Follow-up
            </label>
            <input
              type="date"
              value={nextFollowupDate}
              onChange={(e) => setNextFollowupDate(e.target.value)}
              className="crm-input w-full rounded-lg px-3 py-2 tabular-nums text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
              Instagram
            </label>
            <input
              type="text"
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="@empresa"
              className="crm-input w-full rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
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

        <div className="space-y-1.5">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Dor principal
          </label>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_PAIN_POINTS.map((tag) => {
              const selected = painPoints.includes(tag);
              return (
                <motion.button
                  key={tag}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => togglePain(tag)}
                  className={`rounded-md px-2.5 py-1 text-[12px] leading-[16px] font-medium border transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                      : "bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {tag}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[12px] leading-[16px] font-medium text-[var(--text-muted)]">
            Observação inicial
          </label>
          <textarea
            rows={2}
            value={initialNote}
            onChange={(e) => setInitialNote(e.target.value)}
            placeholder="Contexto rápido do lead..."
            className="crm-input w-full resize-none rounded-lg px-3 py-2 text-xs"
          />
        </div>
      </form>
    </ModalShell>
  );
}
