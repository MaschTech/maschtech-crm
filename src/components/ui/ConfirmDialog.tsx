"use client";

import { AlertTriangle } from "lucide-react";
import { ModalShell } from "./ModalShell";
import { Button } from "./Button";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  recordName: string;
  description?: string;
  confirmLabel?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  title,
  recordName,
  description,
  confirmLabel = "Excluir",
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <ModalShell
      open={open}
      onClose={onCancel}
      title={title}
      maxWidthClass="max-w-md"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger-soft-text)]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <p className="type-body text-[var(--text)]">
            Tem certeza que deseja excluir{" "}
            <strong className="font-semibold">&ldquo;{recordName}&rdquo;</strong>?
          </p>
          {description && (
            <p className="type-secondary text-[var(--text-muted)]">
              {description}
            </p>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
