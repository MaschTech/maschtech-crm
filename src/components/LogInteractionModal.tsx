"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import {
  INTERACTION_TYPES,
  type Interaction,
  type InteractionType,
} from "@/types/database";
import { addDaysISO } from "@/lib/format";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, SelectInput, TextareaInput, TextInput } from "./ui/Field";

interface LogInteractionModalProps {
  open: boolean;
  companyId: string | null;
  companyName: string;
  onClose: () => void;
  onSubmit: (
    payload: Omit<Interaction, "id" | "created_at">
  ) => Promise<Interaction | null>;
}

export function LogInteractionModal({
  open,
  companyId,
  companyName,
  onClose,
  onSubmit,
}: LogInteractionModalProps) {
  const [type, setType] = useState<InteractionType>("whatsapp");
  const [summary, setSummary] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [nextActionDate, setNextActionDate] = useState(addDaysISO(3));
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType("whatsapp");
    setSummary("");
    setNextAction("");
    setNextActionDate(addDaysISO(3));
  }, [open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!companyId || !summary.trim()) return;
    setSubmitting(true);
    try {
      const created = await onSubmit({
        company_id: companyId,
        type,
        summary: summary.trim(),
        next_action: nextAction.trim() || null,
        next_action_date: nextActionDate || null,
        occurred_at: new Date().toISOString(),
      });
      if (created) onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={open && Boolean(companyId)}
      onClose={onClose}
      title="Registrar contato"
      subtitle={`${companyName} · Atualiza o follow-up automaticamente`}
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="log-interaction-form"
            variant="primary"
            loading={submitting}
          >
            <Send className="h-4 w-4" />
            <span>Registrar contato</span>
          </Button>
        </>
      }
    >
      <form
        id="log-interaction-form"
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <FieldWrapper label="Canal" required>
          <SelectInput
            value={type}
            onChange={(e) => setType(e.target.value as InteractionType)}
          >
            {INTERACTION_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </SelectInput>
        </FieldWrapper>

        <FieldWrapper label="Resumo curto do contato" required>
          <TextareaInput
            rows={3}
            required
            autoFocus
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Ex: Conversei com o sócio; pediu proposta com opção de site + manutenção."
          />
        </FieldWrapper>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FieldWrapper label="Próxima ação">
            <TextInput
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              placeholder="Ex: Cobrar retorno da proposta"
            />
          </FieldWrapper>
          <FieldWrapper label="Data do próximo follow-up">
            <TextInput
              type="date"
              value={nextActionDate}
              onChange={(e) => setNextActionDate(e.target.value)}
              className="tabular-nums"
            />
          </FieldWrapper>
        </div>
      </form>
    </ModalShell>
  );
}
