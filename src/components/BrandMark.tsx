"use client";

import { useTheme } from "./ThemeProvider";

interface BrandMarkProps {
  compact?: boolean;
  size?: "sm" | "md";
}

export function BrandMark({ compact = false, size = "md" }: BrandMarkProps) {
  const { theme } = useTheme();
  const isLight = theme === "light";

  if (compact) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[#090D16] ${
          size === "sm" ? "h-7 w-7" : "h-8 w-8"
        }`}
      >
        <img
          src="/brand/logo-icon.jpeg"
          alt="MaschTech"
          className="h-full w-full object-cover scale-[1.28]"
        />
      </div>
    );
  }

  if (isLight) {
    return (
      <div className="flex items-center">
        <div
          className={`relative overflow-hidden rounded-md bg-white ${
            size === "sm" ? "h-7 w-[112px]" : "h-8 w-[128px]"
          }`}
        >
          <img
            src="/brand/logo-light.jpeg"
            alt="MaschTech"
            className="h-full w-full object-cover scale-[1.55]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`relative shrink-0 overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[#090D16] ${
          size === "sm" ? "h-7 w-7" : "h-8 w-8"
        }`}
      >
        <img
          src="/brand/logo-icon.jpeg"
          alt="MaschTech"
          className="h-full w-full object-cover scale-[1.28]"
        />
      </div>
      <div className="min-w-0">
        <span className="block font-display text-[15px] font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-none">
          MaschTech
        </span>
        <span className="block font-mono text-[10px] tracking-wider uppercase text-[var(--text-muted)] mt-1 leading-none">
          CRM
        </span>
      </div>
    </div>
  );
}
