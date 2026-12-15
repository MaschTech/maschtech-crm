"use client";

interface BrandMarkProps {
  compact?: boolean;
  size?: "sm" | "md";
}

export function BrandMark({ compact = false, size = "md" }: BrandMarkProps) {
  if (compact) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[#0E1117] ${
          size === "sm" ? "h-8 w-8" : "h-9 w-9"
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

  return (
    <div className="flex items-center min-w-0">
      <div className="theme-light-only items-center">
        <div
          className={`relative overflow-hidden rounded-lg bg-[var(--surface)] border border-[var(--border)] ${
            size === "sm" ? "h-8 w-[116px]" : "h-9 w-[132px]"
          }`}
        >
          <img
            src="/brand/logo-light.jpeg"
            alt="MaschTech"
            className="h-full w-full object-cover scale-[1.55]"
          />
        </div>
      </div>

      <div className="theme-dark-only items-center gap-2.5 min-w-0">
        <div
          className={`relative shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[#0E1117] ${
            size === "sm" ? "h-8 w-8" : "h-9 w-9"
          }`}
        >
          <img
            src="/brand/logo-icon.jpeg"
            alt="MaschTech"
            className="h-full w-full object-cover scale-[1.28]"
          />
        </div>
        <div className="min-w-0">
          <span className="block font-display text-[15px] leading-[18px] font-bold tracking-[-0.02em] text-[var(--text)] truncate">
            MaschTech
          </span>
          <span className="block text-[12px] leading-[14px] font-medium text-[var(--text-muted)]">
            CRM
          </span>
        </div>
      </div>
    </div>
  );
}
