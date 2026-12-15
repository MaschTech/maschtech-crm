"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] border border-transparent font-semibold",
  secondary:
    "bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--border-strong)] font-medium",
  ghost:
    "bg-transparent hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent font-medium",
  danger:
    "bg-[var(--danger-soft)] hover:opacity-90 text-[var(--danger-soft-text)] border border-[var(--status-danger-border)] font-medium",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px] leading-[18px] gap-1.5 rounded-lg",
  md: "h-9 px-4 text-[14px] leading-[20px] gap-2 rounded-lg",
  icon: "h-8 w-8 p-0 justify-center rounded-lg",
};

export function Button({
  variant = "secondary",
  size = "sm",
  loading = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center shrink-0 transition-colors active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-75" />
      )}
      {children}
    </button>
  );
}
