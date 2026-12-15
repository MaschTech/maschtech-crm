"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import {
  DEFAULT_NICHES,
  DEFAULT_PAIN_POINTS,
  LEAD_ORIGINS,
  LEAD_STAGES,
  type Company,
  type LeadOrigin,
  type LeadStage,
} from "@/types/database";
import { getTodayISO, maskPhoneBR } from "@/lib/format";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";

interface CompanyFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreateCompany: (
    payload: Omit<Company, "id" | "created_at" | "updated_at">
  ) => Promise<Company | null>;
}

export function CompanyFormModal({
  open,
  onClose,
  onCreateCompany,
}: CompanyFormModalProps) {
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [niche, setNiche] = useState("Comércio");
  const [origin, setOrigin] = useState<LeadOrigin>("indicacao");
  const [stage, setStage] = useState<LeadStage>("mapeado");
  const [hasWebsite, setHasWebsite] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [instagramUrl, setInstagramUrl] = useState("");
  const [setupValue, setSetupValue] = useState("1500");
  const [monthlyValue, setMonthlyValue] = useState("250");
  const [nextFollowupDate, setNextFollowupDate] = useState(getTodayISO());
  const [nextAction, setNextAction] = useState("");
  const [painPoints, setPainPoints] = useState<string[]>(["Sem site"]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setNextFollowupDate(getTodayISO());
  }, [open]);

  function togglePain(tag: string) {
    setPainPoints((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Informe o nome da empresa.");
      return;
    }
    if (!contactName.trim()) {
      setError("Informe o contato principal.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const created = await onCreateCompany({
        name: name.trim(),
        niche: niche.trim() || "Comércio",
        contact_name: contactName.trim(),
        whatsapp: whatsapp.trim() || null,
        instagram_url: instagramUrl.trim() || null,
        website_url: websiteUrl.trim() || null,
        has_website: hasWebsite || Boolean(websiteUrl.trim()),
        origin,
        stage,
        pain_points: painPoints,
        setup_value: Number(setupValue) || 0,
        monthly_value: Number(monthlyValue) || 0,
        next_followup_date: nextFollowupDate || null,
        next_action: nextAction.trim() || null,
        loss_reason: null,
        notes: notes.trim() || null,
        notes_history: [],
      });

      if (created) {
        setName("");
        setContactName("");
        setWhatsapp("");
        setWebsiteUrl("");
        setInstagramUrl("");
        setNextAction("");
        setNotes("");
        setPainPoints(["Sem site"]);
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Nova empresa"
      subtitle="Cadastro único usado em Prospecção, Produção, Propostas e Recorrência"
      maxWidthClass="max-w-xl"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="new-company-form"
            variant="primary"
            loading={submitting}
          >
            <Plus className="h-4 w-4" />
            <span>Cadastrar empresa</span>
          </Button>
        </>
      }
    >
      <form id="new-company-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-[var(--danger-soft)] px-3 py-2 type-secondary text-[var(--danger-soft-text)]"
          >
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FieldWrapper label="Nome da empresa" required>
            <TextInput
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Clínica Odonto Vida"
            />
          </FieldWrapper>
          <FieldWrapper label="Contato principal" required>
            <TextInput
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Ex: Dra. Camila Rocha"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FieldWrapper label="WhatsApp">
            <TextInput
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(maskPhoneBR(e.target.value))}
              placeholder="(11) 99999-8888"
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Nicho">
            <TextInput
              list="company-niches-list"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
            />
            <datalist id="company-niches-list">
              {DEFAULT_NICHES.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </FieldWrapper>
          <FieldWrapper label="Origem">
            <SelectInput
              value={origin}
              onChange={(e) => setOrigin(e.target.value as LeadOrigin)}
            >
              {LEAD_ORIGINS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <FieldWrapper label="Etapa no funil">
            <SelectInput
              value={stage}
              onChange={(e) => setStage(e.target.value as LeadStage)}
            >
              {LEAD_STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </SelectInput>
          </FieldWrapper>
          <FieldWrapper label="Setup estimado (R$)">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={setupValue}
              onChange={(e) => setSetupValue(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Mensalidade (R$)">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={monthlyValue}
              onChange={(e) => setMonthlyValue(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FieldWrapper label="Instagram">
            <TextInput
              value={instagramUrl}
              onChange={(e) => setInstagramUrl(e.target.value)}
              placeholder="@empresa"
            />
          </FieldWrapper>
          <FieldWrapper label="Site atual">
            <TextInput
              value={websiteUrl}
              onChange={(e) => {
                setWebsiteUrl(e.target.value);
                if (e.target.value.trim()) setHasWebsite(true);
              }}
              placeholder="https://..."
            />
          </FieldWrapper>
        </div>

        <label className="inline-flex items-center gap-2 type-secondary text-[var(--text)] cursor-pointer">
          <input
            type="checkbox"
            checked={hasWebsite}
            onChange={(e) => setHasWebsite(e.target.checked)}
          />
          <span>A empresa já possui site publicado</span>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FieldWrapper label="Data de follow-up">
            <TextInput
              type="date"
              value={nextFollowupDate}
              onChange={(e) => setNextFollowupDate(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
          <FieldWrapper label="Próxima ação">
            <TextInput
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="Ex: Enviar demo rápida pelo WhatsApp"
            />
          </FieldWrapper>
        </div>

        <div className="space-y-2">
          <p className="type-label text-[var(--text-muted)]">
            Dores identificadas
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEFAULT_PAIN_POINTS.map((tag) => {
              const selected = painPoints.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => togglePain(tag)}
                  className={`rounded-full px-3 py-1 type-label border transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                      : "bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <FieldWrapper label="Anotações iniciais">
          <TextareaInput
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contexto relevante para a abordagem..."
          />
        </FieldWrapper>
      </form>
    </ModalShell>
  );
}
