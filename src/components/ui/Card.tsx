"use client";

import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
}

export function Card({
  children,
  padded = false,
  className = "",
  ...rest
}: CardProps) {
  return (
    <div
      className={`crm-surface rounded-xl ${padded ? "p-4 sm:p-5" : ""} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  title: string;
  subtitle?: string;
  count?: number;
  action?: ReactNode;
  className?: string;
}

export function CardHeader({
  title,
  subtitle,
  count,
  action,
  className = "",
}: CardHeaderProps) {
  return (
    <div
      className={`px-4 sm:px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 ${className}`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className="type-card-title text-[var(--text)] truncate">
            {title}
          </h2>
          {typeof count === "number" && (
            <span className="inline-flex items-center justify-center rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[12px] leading-[16px] font-medium tabular-nums text-[var(--text-muted)]">
              {count}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-0.5 type-secondary text-[var(--text-muted)]">
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
