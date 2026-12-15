import { describe, it } from "node:test";
import assert from "node:assert/strict";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = relLuminance(fg);
  const l2 = relLuminance(bg);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

describe("Auditoria de contraste WCAG AA (temas claro e escuro)", () => {
  const lightPairs: [string, string, string, number][] = [
    ["--text sobre --bg", "#141824", "#F6F7F9", 4.5],
    ["--text sobre --surface", "#141824", "#FFFFFF", 4.5],
    ["--text-muted sobre --bg", "#5B6478", "#F6F7F9", 4.5],
    ["--text-muted sobre --surface", "#5B6478", "#FFFFFF", 4.5],
    ["--primary-fg sobre --primary", "#FFFFFF", "#4F46E5", 4.5],
    ["--primary sobre --primary-soft", "#4F46E5", "#EEF0FF", 4.5],
    ["--success-soft-text sobre --success-soft", "#166534", "#DCFCE7", 4.5],
    ["--warning-soft-text sobre --warning-soft", "#92400E", "#FEF3C7", 4.5],
    ["--danger-soft-text sobre --danger-soft", "#B91C1C", "#FEE2E2", 4.5],
    ["--info-soft-text sobre --info-soft", "#1D4ED8", "#DBEAFE", 4.5],
  ];

  const darkPairs: [string, string, string, number][] = [
    ["--text sobre --bg", "#EDF1F8", "#0E1117", 4.5],
    ["--text sobre --surface", "#EDF1F8", "#161B26", 4.5],
    ["--text-muted sobre --bg", "#9AA6BC", "#0E1117", 4.5],
    ["--text-muted sobre --surface", "#9AA6BC", "#161B26", 4.5],
    ["--text-muted sobre --surface-muted", "#9AA6BC", "#1C2333", 4.5],
    ["--primary-fg sobre --primary", "#141824", "#818CF8", 4.5],
    ["--primary sobre --primary-soft", "#818CF8", "#232946", 4.5],
    ["--success-soft-text sobre --success-soft", "#86EFAC", "#14532D", 4.5],
    ["--warning-soft-text sobre --warning-soft", "#FDE68A", "#451A03", 4.5],
    ["--danger-soft-text sobre --danger-soft", "#FCA5A5", "#450A0A", 4.5],
    ["--info-soft-text sobre --info-soft", "#93C5FD", "#172554", 4.5],
  ];

  for (const [label, fg, bg, minRatio] of lightPairs) {
    it(`[Light] ${label} >= ${minRatio}:1`, () => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(
        ratio >= minRatio,
        `Contraste insuficiente (${ratio.toFixed(2)}:1 < ${minRatio}:1) para ${label}`
      );
    });
  }

  for (const [label, fg, bg, minRatio] of darkPairs) {
    it(`[Dark] ${label} >= ${minRatio}:1`, () => {
      const ratio = contrastRatio(fg, bg);
      assert.ok(
        ratio >= minRatio,
        `Contraste insuficiente (${ratio.toFixed(2)}:1 < ${minRatio}:1) para ${label}`
      );
    });
  }
});
