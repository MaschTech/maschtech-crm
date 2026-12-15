"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
  bordered?: boolean;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  bordered = false,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        bordered ? "crm-surface rounded-xl" : ""
      } ${compact ? "px-4 py-8" : "px-6 py-12"}`}
    >
      <div
        className={`flex items-center justify-center rounded-xl bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-muted)] ${
          compact ? "h-9 w-9 mb-3" : "h-11 w-11 mb-3.5"
        }`}
      >
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} />
      </div>
      <p className="type-card-title text-[var(--text)]">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm type-secondary text-[var(--text-muted)]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
