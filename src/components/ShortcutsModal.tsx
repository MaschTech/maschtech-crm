"use client";

import { useCRM } from "@/context/CRMContext";
import { ModalShell } from "./ui/ModalShell";

const SHORTCUTS = [
  { keys: "Ctrl + K / Cmd + K", description: "Abrir busca global e ações rápidas" },
  { keys: "Ctrl + B / Cmd + B", description: "Alternar barra lateral (expandida, compacta ou oculta)" },
  { keys: "N", description: "Criar novo registro na tela atual" },
  { keys: "?", description: "Abrir esta lista de atalhos" },
  { keys: "Esc", description: "Fechar modal, painel lateral ou busca" },
];

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useCRM();

  return (
    <ModalShell
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      title="Atalhos de teclado"
      subtitle="Atalhos ficam desativados automaticamente enquanto você digita em campos de texto"
      maxWidthClass="max-w-md"
    >
      <div className="divide-y divide-[var(--border)]">
        {SHORTCUTS.map((item) => (
          <div
            key={item.keys}
            className="py-3 flex items-center justify-between gap-4"
          >
            <span className="type-secondary text-[var(--text)]">
              {item.description}
            </span>
            <kbd className="shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 type-label text-[var(--text)]">
              {item.keys}
            </kbd>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}
