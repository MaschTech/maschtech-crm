"use client";

import type { ReactNode } from "react";

export type BadgeTone =
  | "neutral"
  | "primary"
  | "success"
  | "warning"
  | "danger"
  | "info";

interface BadgeProps {
  tone?: BadgeTone;
  dotColor?: string;
  children: ReactNode;
  className?: string;
  title?: string;
}

const TONE_STYLES: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--surface-muted)] text-[var(--text-muted)] border-[var(--border)]",
  primary:
    "bg-[var(--primary-soft)] text-[var(--primary)] border-transparent",
  success:
    "bg-[var(--success-soft)] text-[var(--success-soft-text)] border-[var(--status-ok-border)]",
  warning:
    "bg-[var(--warning-soft)] text-[var(--warning-soft-text)] border-[var(--status-warn-border)]",
  danger:
    "bg-[var(--danger-soft)] text-[var(--danger-soft-text)] border-[var(--status-danger-border)]",
  info:
    "bg-[var(--info-soft)] text-[var(--info-soft-text)] border-transparent",
};

export function Badge({
  tone = "neutral",
  dotColor,
  children,
  className = "",
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] leading-[16px] font-medium whitespace-nowrap ${TONE_STYLES[tone]} ${className}`}
    >
      {dotColor && (
        <span
          className="h-2 w-2 rounded-full shrink-0"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
