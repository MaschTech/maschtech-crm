"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, RotateCcw, X } from "lucide-react";
import { APPLE_SPRING } from "@/lib/motion";

export interface ToastMessage {
  id: string;
  type: "success" | "error";
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 sm:bottom-5 right-4 sm:right-5 z-[80] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pb-safe"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={APPLE_SPRING}
            role={toast.type === "error" ? "alert" : "status"}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl crm-elevated px-4 py-3"
          >
            {toast.type === "success" ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--success-soft)] text-[var(--success-soft-text)]">
                <Check className="h-3.5 w-3.5" />
              </span>
            ) : (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger-soft-text)]">
                <AlertCircle className="h-3.5 w-3.5" />
              </span>
            )}
            <p className="flex-1 type-secondary font-medium text-[var(--text)]">
              {toast.message}
            </p>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss(toast.id);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2.5 py-1 type-label text-[var(--primary)] hover:opacity-90 transition cursor-pointer shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{toast.actionLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
