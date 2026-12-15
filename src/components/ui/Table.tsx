"use client";

import type { ReactNode } from "react";

export function DataTableContainer({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`crm-surface rounded-xl overflow-hidden ${className}`}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}

export function TableTh({
  children,
  align = "left",
  className = "",
}: {
  children: ReactNode;
  align?: "left" | "center" | "right";
  className?: string;
}) {
  const alignClass =
    align === "right"
      ? "text-right"
      : align === "center"
      ? "text-center"
      : "text-left";
  return (
    <th
      className={`py-3 px-4 type-group-label whitespace-nowrap ${alignClass} ${className}`}
    >
      {children}
    </th>
  );
}
