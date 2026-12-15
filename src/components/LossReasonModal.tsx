"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ModalShell } from "./ui/ModalShell";
import { Button } from "./ui/Button";
import { FieldWrapper, TextareaInput } from "./ui/Field";

const QUICK_REASONS = [
  "Sem orçamento no momento",
  "Fechou com concorrente",
  "Sem retorno após follow-ups",
  "Decidiu não priorizar agora",
  "Fora do perfil / escopo",
];

interface LossReasonModalProps {
  open: boolean;
  companyName: string;
  onClose: () => void;
  onConfirm: (reason: string) => void | Promise<void>;
}

export function LossReasonModal({
  open,
  companyName,
  onClose,
  onConfirm,
}: LossReasonModalProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Motivo da perda"
      subtitle={`Obrigatório ao mover "${companyName}" para Perdido`}
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="loss-reason-form"
            variant="danger"
            disabled={!reason.trim()}
            loading={submitting}
          >
            Confirmar como Perdido
          </Button>
        </>
      }
    >
      <form id="loss-reason-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setReason(item)}
              className={`rounded-full px-3 py-1 type-label border transition-colors cursor-pointer ${
                reason === item
                  ? "bg-[var(--primary)] text-[var(--primary-fg)] border-transparent"
                  : "bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <FieldWrapper label="Motivo detalhado" required>
          <TextareaInput
            rows={3}
            required
            autoFocus
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Descreva o motivo principal para consultar depois..."
          />
        </FieldWrapper>
      </form>
    </ModalShell>
  );
}
