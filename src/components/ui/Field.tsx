"use client";

import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";

interface FieldWrapperProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string | null;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FieldWrapper({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
  className = "",
}: FieldWrapperProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label
        htmlFor={htmlFor}
        className="block type-label text-[var(--text-muted)]"
      >
        {label}
        {required && (
          <span className="ml-0.5 text-[var(--danger)]" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p role="alert" className="type-label text-[var(--danger-soft-text)]">
          {error}
        </p>
      ) : hint ? (
        <p className="type-label text-[var(--text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextInput({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`crm-input w-full px-3 py-2 text-[14px] leading-[20px] ${className}`}
      {...props}
    />
  );
}

export function SelectInput({
  className = "",
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`crm-input w-full px-3 py-2 text-[14px] leading-[20px] ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function TextareaInput({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`crm-input w-full resize-none px-3 py-2 text-[14px] leading-[20px] ${className}`}
      {...props}
    />
  );
}
