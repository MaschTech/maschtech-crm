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
      } ${compact ? "px-4 py-7" : "px-6 py-12"}`}
    >
      <div
        className={`flex items-center justify-center rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--text-muted)] ${
          compact ? "h-8 w-8 mb-2.5" : "h-10 w-10 mb-3"
        }`}
      >
        <Icon className={compact ? "h-4 w-4" : "h-4.5 w-4.5"} />
      </div>
      <p
        className={`font-display font-semibold text-[var(--text-primary)] ${
          compact ? "text-xs" : "text-[13px]"
        }`}
      >
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-xs text-[11px] leading-relaxed text-[var(--text-muted)]">
          {description}
        </p>
      )}
      {action && <div className="mt-3.5">{action}</div>}
    </div>
  );
}
