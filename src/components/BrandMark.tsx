"use client";

interface BrandMarkProps {
  compact?: boolean;
  size?: "sm" | "md";
}

export function BrandMark({ compact = false, size = "md" }: BrandMarkProps) {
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

  return (
    <div className="flex items-center min-w-0">
      {/* Light mode horizontal lockup (zero-flash via CSS theme classes) */}
      <div className="theme-light-only items-center">
        <div
          className={`relative overflow-hidden rounded-md bg-white border border-[var(--border-hairline)] ${
            size === "sm" ? "h-7 w-[110px]" : "h-8 w-[124px]"
          }`}
        >
          <img
            src="/brand/logo-light.jpeg"
            alt="MaschTech"
            className="h-full w-full object-cover scale-[1.55]"
          />
        </div>
      </div>

      {/* Dark mode icon + display wordmark (zero-flash via CSS theme classes) */}
      <div className="theme-dark-only items-center gap-2.5 min-w-0">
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
          <span className="block font-display text-[15px] font-bold tracking-[-0.03em] text-[var(--text-primary)] leading-none truncate">
            MaschTech
          </span>
          <span className="block font-mono text-[10px] tracking-wider uppercase text-[var(--text-muted)] mt-1 leading-none">
            CRM
          </span>
        </div>
      </div>
    </div>
  );
}
