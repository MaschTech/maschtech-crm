"use client";

import {
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ActiveTab } from "./ExecutiveKPIs";
import { useTheme } from "./ThemeProvider";
import { BrandMark } from "./BrandMark";
import { APPLE_FAST, APPLE_SHEET_SPRING, APPLE_SPRING } from "@/lib/motion";
import {
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  type SidebarMode,
} from "@/hooks/useSidebarState";

export interface SidebarNavItem {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  href?: string;
  group: "operacao" | "financeiro";
  icon: LucideIcon;
}

interface FloatingTooltipState {
  label: string;
  badge?: number;
  shortcut?: string;
  top: number;
  left: number;
}

interface AppSidebarProps {
  navItems: SidebarNavItem[];
  activeTab: ActiveTab;
  badges: Partial<Record<ActiveTab, number>>;
  userEmail: string;
  mode: SidebarMode;
  width: number;
  hydrated: boolean;
  isResizing: boolean;
  mobileOpen: boolean;
  onNavigate: (tab: ActiveTab) => void;
  onCloseMobile: () => void;
  onCycleMode: () => void;
  onSetMode: (mode: SidebarMode) => void;
  onStartResize: (e: ReactPointerEvent) => void;
  onResetWidth: () => void;
  onNudgeWidth: (delta: number) => void;
  onSignOut: () => void;
}

export function AppSidebar({
  navItems,
  activeTab,
  badges,
  userEmail,
  mode,
  width,
  hydrated,
  isResizing,
  mobileOpen,
  onNavigate,
  onCloseMobile,
  onCycleMode,
  onSetMode,
  onStartResize,
  onResetWidth,
  onNudgeWidth,
  onSignOut,
}: AppSidebarProps) {
  const { toggleTheme } = useTheme();
  const [tooltip, setTooltip] = useState<FloatingTooltipState | null>(null);

  const operacaoNav = navItems.filter((i) => i.group === "operacao");
  const financeiroNav = navItems.filter((i) => i.group === "financeiro");

  const isCompact = mode === "compact";
  const isHidden = mode === "hidden";

  function showCompactTooltip(
    el: HTMLElement,
    label: string,
    options?: { badge?: number; shortcut?: string }
  ) {
    if (!isCompact) return;
    const rect = el.getBoundingClientRect();
    setTooltip({
      label,
      badge: options?.badge,
      shortcut: options?.shortcut,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  }

  function hideTooltip() {
    setTooltip(null);
  }

  function handleSeparatorKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      onNudgeWidth(-12);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      onNudgeWidth(12);
    } else if (e.key === "Enter" || e.key === "Home") {
      e.preventDefault();
      onResetWidth();
    }
  }

  function renderNavGroup(
    title: string,
    items: SidebarNavItem[],
    layoutScope: "desktop" | "mobile",
    compactMode: boolean
  ) {
    return (
      <div className="space-y-1">
        {!compactMode ? (
          <p className="px-3 pb-1.5 pt-1 type-group-label select-none truncate">
            {title}
          </p>
        ) : (
          <div className="mx-2 my-2 h-px bg-[var(--border)] first:hidden" />
        )}

        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge = badges[item.id];
          const hasBadge = typeof badge === "number" && badge > 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                hideTooltip();
                if (layoutScope === "mobile") onCloseMobile();
              }}
              onMouseEnter={(e) =>
                compactMode &&
                showCompactTooltip(e.currentTarget, item.label, {
                  badge: hasBadge ? badge : undefined,
                })
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                compactMode &&
                showCompactTooltip(e.currentTarget, item.label, {
                  badge: hasBadge ? badge : undefined,
                })
              }
              onBlur={hideTooltip}
              aria-label={compactMode ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={`group relative w-full flex items-center rounded-lg text-[14px] leading-[20px] font-medium transition-colors cursor-pointer ${
                compactMode
                  ? "justify-center h-10 px-0"
                  : "justify-between gap-2 px-3 py-2"
              } ${
                active
                  ? "text-[var(--primary)] font-semibold"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`sidebar-active-${layoutScope}`}
                  transition={APPLE_SPRING}
                  className="absolute inset-0 rounded-lg bg-[var(--primary-soft)]"
                />
              )}

              <span
                className={`relative z-10 flex items-center min-w-0 ${
                  compactMode ? "justify-center" : "gap-2.5"
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!compactMode && <span className="truncate">{item.label}</span>}
              </span>

              {!compactMode && hasBadge && (
                <span
                  className={`relative z-10 rounded-full px-2 py-0.5 text-[12px] leading-[16px] font-medium tabular-nums ${
                    active
                      ? "bg-[var(--surface)] text-[var(--primary)]"
                      : "bg-[var(--surface-muted)] text-[var(--text-muted)]"
                  }`}
                >
                  {badge}
                </span>
              )}

              {compactMode && hasBadge && (
                <span className="absolute right-2 top-2 z-10 h-2 w-2 rounded-full bg-[var(--primary)]" />
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {/* Desktop Sidebar (>= 1024px) */}
      <aside
        aria-label="Navegação principal"
        aria-hidden={isHidden}
        data-resizing={isResizing ? "true" : "false"}
        data-hydrated={hydrated ? "true" : "false"}
        className="app-sidebar-shell no-print relative hidden lg:flex shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen select-none"
      >
        <div
          className={`h-16 shrink-0 border-b border-[var(--border)] flex items-center ${
            isCompact ? "justify-center px-2" : "justify-between gap-2 px-4"
          }`}
        >
          {isCompact ? (
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onSetMode("expanded");
              }}
              onMouseEnter={(e) =>
                showCompactTooltip(e.currentTarget, "Expandir menu", {
                  shortcut: "Ctrl+B",
                })
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCompactTooltip(e.currentTarget, "Expandir menu", {
                  shortcut: "Ctrl+B",
                })
              }
              onBlur={hideTooltip}
              aria-label="Expandir menu lateral"
              className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <BrandMark compact size="sm" />
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate("overview")}
                className="min-w-0 text-left cursor-pointer rounded-lg"
                title="Ir para Hoje"
              >
                <BrandMark size="sm" />
              </button>

              <button
                type="button"
                onClick={onCycleMode}
                title="Recolher menu (Ctrl+B)"
                aria-label="Recolher menu para ícones"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </>
          )}
        </div>

        {isCompact && (
          <div className="px-2 pt-2.5 pb-1 flex justify-center">
            <button
              type="button"
              onClick={() => {
                hideTooltip();
                onCycleMode();
              }}
              onMouseEnter={(e) =>
                showCompactTooltip(e.currentTarget, "Ocultar menu", {
                  shortcut: "Ctrl+B",
                })
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCompactTooltip(e.currentTarget, "Ocultar menu", {
                  shortcut: "Ctrl+B",
                })
              }
              onBlur={hideTooltip}
              aria-label="Ocultar menu lateral"
              className="flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
        )}

        <nav
          className={`flex-1 overflow-y-auto overflow-x-hidden ${
            isCompact ? "px-2 py-2 space-y-1" : "p-3 space-y-5"
          }`}
        >
          {renderNavGroup("Operação", operacaoNav, "desktop", isCompact)}
          {renderNavGroup(
            "Financeiro & Comercial",
            financeiroNav,
            "desktop",
            isCompact
          )}
        </nav>

        {/* Rodapé */}
        <div
          className={`shrink-0 border-t border-[var(--border)] ${
            isCompact ? "p-2 space-y-1.5" : "p-3 space-y-2"
          }`}
        >
          <button
            type="button"
            onClick={toggleTheme}
            onMouseEnter={(e) =>
              isCompact && showCompactTooltip(e.currentTarget, "Alternar tema")
            }
            onMouseLeave={hideTooltip}
            onFocus={(e) =>
              isCompact && showCompactTooltip(e.currentTarget, "Alternar tema")
            }
            onBlur={hideTooltip}
            aria-label="Alternar tema claro ou escuro"
            className={`w-full flex items-center rounded-lg type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer ${
              isCompact
                ? "justify-center h-9 px-0"
                : "justify-between px-3 py-2"
            }`}
          >
            <span className="theme-dark-only items-center gap-2.5">
              <Moon className="h-4 w-4 shrink-0" />
              {!isCompact && <span>Tema escuro</span>}
            </span>
            <span className="theme-light-only items-center gap-2.5">
              <Sun className="h-4 w-4 shrink-0" />
              {!isCompact && <span>Tema claro</span>}
            </span>

            {!isCompact && (
              <>
                <span className="theme-dark-only type-label text-[var(--text-muted)]">
                  Escuro
                </span>
                <span className="theme-light-only type-label text-[var(--text-muted)]">
                  Claro
                </span>
              </>
            )}
          </button>

          {isCompact ? (
            <button
              type="button"
              onClick={onSignOut}
              onMouseEnter={(e) =>
                showCompactTooltip(e.currentTarget, `Sair (${userEmail})`)
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCompactTooltip(e.currentTarget, `Sair (${userEmail})`)
              }
              onBlur={hideTooltip}
              aria-label="Sair da conta"
              className="flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandMark compact size="sm" />
                <div className="min-w-0">
                  <p className="type-label text-[var(--text)] truncate">
                    {userEmail}
                  </p>
                  <p className="type-label text-[var(--text-muted)]">
                    Ctrl+B recolher
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                title="Sair"
                aria-label="Sair da conta"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Divisória ajustável */}
        {mode === "expanded" && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Ajustar largura da barra lateral"
            aria-valuemin={SIDEBAR_MIN_WIDTH}
            aria-valuemax={SIDEBAR_MAX_WIDTH}
            aria-valuenow={width}
            tabIndex={0}
            title="Arraste para redimensionar · Duplo clique para padrão"
            onPointerDown={onStartResize}
            onDoubleClick={onResetWidth}
            onKeyDown={handleSeparatorKeyDown}
            className="group absolute top-0 -right-1 bottom-0 z-30 flex w-2.5 cursor-col-resize items-center justify-center"
          >
            <span
              className={`h-full w-[2px] rounded-full transition-colors duration-150 ${
                isResizing
                  ? "bg-[var(--primary)]"
                  : "bg-transparent group-hover:bg-[var(--primary)]/60 group-focus-visible:bg-[var(--primary)]"
              }`}
            />
          </div>
        )}
      </aside>

      {/* Tooltip flutuante modo compacto */}
      <AnimatePresence>
        {isCompact && tooltip && (
          <motion.div
            key={tooltip.label}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -4 }}
            transition={APPLE_FAST}
            style={{
              top: tooltip.top,
              left: tooltip.left,
              transform: "translateY(-50%)",
            }}
            className="no-print pointer-events-none fixed z-[75] hidden lg:flex items-center gap-2 rounded-lg crm-elevated px-3 py-1.5 whitespace-nowrap"
          >
            <span className="type-secondary font-medium text-[var(--text)]">
              {tooltip.label}
            </span>
            {typeof tooltip.badge === "number" && (
              <span className="rounded-full bg-[var(--primary-soft)] px-2 py-0.5 type-label tabular-nums text-[var(--primary)]">
                {tooltip.badge}
              </span>
            )}
            {tooltip.shortcut && (
              <kbd className="rounded-md bg-[var(--surface-muted)] border border-[var(--border)] px-1.5 py-0.5 type-label text-[var(--text-muted)]">
                {tooltip.shortcut}
              </kbd>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Drawer Mobile & Tablet (< 1024px) */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              aria-hidden="true"
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navegação"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={APPLE_SHEET_SPRING}
              className="relative z-10 flex h-[100dvh] w-[284px] max-w-[85vw] flex-col border-r border-[var(--border)] bg-[var(--surface)] shadow-2xl"
            >
              <div className="h-16 shrink-0 flex items-center justify-between gap-2 border-b border-[var(--border)] px-4">
                <BrandMark size="sm" />
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Fechar menu"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto p-3 space-y-5">
                {renderNavGroup("Operação", operacaoNav, "mobile", false)}
                {renderNavGroup(
                  "Financeiro & Comercial",
                  financeiroNav,
                  "mobile",
                  false
                )}
              </nav>

              <div className="shrink-0 border-t border-[var(--border)] p-3 space-y-2 pb-safe">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between rounded-lg hover:bg-[var(--surface-muted)] px-3 py-2 type-secondary font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                >
                  <span className="theme-dark-only items-center gap-2.5">
                    <Moon className="h-4 w-4" />
                    <span>Tema escuro</span>
                  </span>
                  <span className="theme-light-only items-center gap-2.5">
                    <Sun className="h-4 w-4" />
                    <span>Tema claro</span>
                  </span>
                  <span className="theme-dark-only type-label text-[var(--text-muted)]">
                    Escuro
                  </span>
                  <span className="theme-light-only type-label text-[var(--text-muted)]">
                    Claro
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)] px-3 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <BrandMark compact size="sm" />
                    <p className="type-label text-[var(--text)] truncate">
                      {userEmail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMobile();
                      onSignOut();
                    }}
                    title="Sair"
                    aria-label="Sair da conta"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export function SidebarRestoreButton({
  mode,
  onRestore,
}: {
  mode: SidebarMode;
  onRestore: () => void;
}) {
  if (mode === "expanded") return null;

  return (
    <button
      type="button"
      onClick={onRestore}
      title={
        mode === "hidden"
          ? "Mostrar barra lateral (Ctrl+B)"
          : "Expandir barra lateral (Ctrl+B)"
      }
      aria-label={
        mode === "hidden" ? "Mostrar barra lateral" : "Expandir barra lateral"
      }
      className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-muted)] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
    >
      <PanelLeftOpen className="h-4 w-4" />
    </button>
  );
}
