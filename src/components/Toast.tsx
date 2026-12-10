"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, X } from "lucide-react";
import { APPLE_SPRING } from "@/lib/motion";

export interface ToastMessage {
  id: string;
  type: "success" | "error";
  message: string;
}

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div className="pointer-events-none fixed bottom-20 md:bottom-5 right-4 z-[80] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.97 }}
            transition={APPLE_SPRING}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] px-3.5 py-2.5 shadow-lg"
          >
            {toast.type === "success" ? (
              <Check
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: "var(--status-ok-text)" }}
              />
            ) : (
              <AlertCircle
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: "var(--status-danger-text)" }}
              />
            )}
            <p className="flex-1 text-xs font-medium text-[var(--text-primary)]">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              aria-label="Fechar aviso"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
