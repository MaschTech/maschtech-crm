"use client";

import { useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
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
      <div className="space-y-0.5">
        {!compactMode ? (
          <p className="px-3 pb-1.5 pt-1 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--text-muted)] select-none truncate">
            {title}
          </p>
        ) : (
          <div className="mx-2 my-1.5 h-px bg-[var(--border-hairline)] first:hidden" />
        )}

        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge = badges[item.id];
          const hasBadge = typeof badge === "number" && badge > 0;

          return (
            <motion.button
              key={item.id}
              type="button"
              whileTap={{ scale: 0.98 }}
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
              className={`group relative w-full flex items-center rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                compactMode
                  ? "justify-center h-9 px-0"
                  : "justify-between gap-2 px-3 py-2"
              } ${
                active
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId={`sidebar-active-${layoutScope}`}
                  transition={APPLE_SPRING}
                  className="absolute inset-0 rounded-lg bg-[var(--bg-nav-active)] border border-[var(--border-hairline)]"
                  style={{ boxShadow: "var(--shadow-card)" }}
                />
              )}

              <span
                className={`relative z-10 flex items-center min-w-0 ${
                  compactMode ? "justify-center" : "gap-2.5"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-opacity ${
                    active ? "opacity-100" : "opacity-75 group-hover:opacity-100"
                  }`}
                />
                {!compactMode && <span className="truncate">{item.label}</span>}
              </span>

              {!compactMode && hasBadge && (
                <span className="relative z-10 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-hairline)]">
                  {badge}
                </span>
              )}

              {compactMode && hasBadge && (
                <span className="absolute right-1.5 top-1.5 z-10 h-1.5 w-1.5 rounded-full bg-[var(--text-primary)] opacity-85" />
              )}
            </motion.button>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {/* ==================== DESKTOP SMART SIDEBAR (>= 1024px) ==================== */}
      <aside
        aria-label="Navegação principal"
        aria-hidden={isHidden}
        data-resizing={isResizing ? "true" : "false"}
        data-hydrated={hydrated ? "true" : "false"}
        className="app-sidebar-shell no-print relative hidden lg:flex shrink-0 flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] sticky top-0 h-screen select-none"
      >
        {/* Top Header aligned with main header (h-14) */}
        <div
          className={`h-14 shrink-0 border-b border-[var(--border-hairline)] flex items-center ${
            isCompact ? "justify-center px-2" : "justify-between gap-2 px-3.5"
          }`}
        >
          {isCompact ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                hideTooltip();
                onSetMode("expanded");
              }}
              onMouseEnter={(e) =>
                showCompactTooltip(e.currentTarget, "Expandir barra lateral", {
                  shortcut: "Ctrl+B",
                })
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCompactTooltip(e.currentTarget, "Expandir barra lateral", {
                  shortcut: "Ctrl+B",
                })
              }
              onBlur={hideTooltip}
              aria-label="Expandir barra lateral"
              className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
            >
              <BrandMark compact size="sm" />
            </motion.button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate("overview")}
                className="min-w-0 text-left cursor-pointer focus:outline-none"
                title="Ir para Hoje"
              >
                <BrandMark size="sm" />
              </button>

              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onCycleMode}
                title="Recolher para ícones (Ctrl+B)"
                aria-label="Recolher barra lateral para modo compacto"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" />
              </motion.button>
            </>
          )}
        </div>

        {/* Compact Rail Quick Mode Toggle (Compact -> Hidden) */}
        {isCompact && (
          <div className="px-2 pt-2.5 pb-1 flex justify-center">
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                hideTooltip();
                onCycleMode();
              }}
              onMouseEnter={(e) =>
                showCompactTooltip(e.currentTarget, "Ocultar barra lateral", {
                  shortcut: "Ctrl+B",
                })
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCompactTooltip(e.currentTarget, "Ocultar barra lateral", {
                  shortcut: "Ctrl+B",
                })
              }
              onBlur={hideTooltip}
              aria-label="Ocultar barra lateral"
              className="flex h-8 w-full items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        )}

        {/* Navigation Groups */}
        <nav
          className={`flex-1 overflow-y-auto overflow-x-hidden ${
            isCompact ? "px-2 py-2 space-y-1" : "p-2.5 space-y-5"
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

        {/* Bottom Controls */}
        <div
          className={`shrink-0 border-t border-[var(--border-hairline)] ${
            isCompact ? "p-2 space-y-1.5" : "p-2.5 space-y-2"
          }`}
        >
          {/* Theme Switcher (zero-flash CSS dark/light icons) */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={toggleTheme}
            onMouseEnter={(e) =>
              isCompact && showCompactTooltip(e.currentTarget, "Alternar tema")
            }
            onMouseLeave={hideTooltip}
            onFocus={(e) =>
              isCompact && showCompactTooltip(e.currentTarget, "Alternar tema")
            }
            onBlur={hideTooltip}
            aria-label="Alternar tema claro/escuro"
            className={`w-full flex items-center rounded-lg text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer ${
              isCompact
                ? "justify-center h-9 px-0"
                : "justify-between px-3 py-2"
            }`}
          >
            <span className="theme-dark-only items-center gap-2.5">
              <Moon className="h-3.5 w-3.5 shrink-0" />
              {!isCompact && <span>Tema escuro</span>}
            </span>
            <span className="theme-light-only items-center gap-2.5">
              <Sun className="h-3.5 w-3.5 shrink-0" />
              {!isCompact && <span>Tema claro</span>}
            </span>

            {!isCompact && (
              <>
                <span className="theme-dark-only font-mono text-[10px] text-[var(--text-muted)]">
                  DARK
                </span>
                <span className="theme-light-only font-mono text-[10px] text-[var(--text-muted)]">
                  LIGHT
                </span>
              </>
            )}
          </motion.button>

          {/* User Profile & Sign Out */}
          {isCompact ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onSignOut}
              onMouseEnter={(e) =>
                showCompactTooltip(e.currentTarget, `Sair (${userEmail})`)
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showCompactTooltip(e.currentTarget, `Sair (${userEmail})`)
              }
              onBlur={hideTooltip}
              aria-label="Sair"
              className="flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </motion.button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-2.5 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <BrandMark compact size="sm" />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[var(--text-primary)] truncate">
                    {userEmail}
                  </p>
                  <p className="font-mono text-[9px] text-[var(--text-muted)]">
                    Ctrl+B · Barra
                  </p>
                </div>
              </div>
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={onSignOut}
                title="Sair"
                aria-label="Sair"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </motion.button>
            </div>
          )}
        </div>

        {/* Subtle Draggable Resize Divider (Expanded Desktop Only) */}
        {mode === "expanded" && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Ajustar largura da barra lateral"
            aria-valuemin={SIDEBAR_MIN_WIDTH}
            aria-valuemax={SIDEBAR_MAX_WIDTH}
            aria-valuenow={width}
            tabIndex={0}
            title="Arraste para redimensionar · Duplo clique para restaurar"
            onPointerDown={onStartResize}
            onDoubleClick={onResetWidth}
            onKeyDown={handleSeparatorKeyDown}
            className="group absolute top-0 -right-1 bottom-0 z-30 flex w-2.5 cursor-col-resize items-center justify-center focus:outline-none"
          >
            <span
              className={`h-full w-[2px] rounded-full transition-colors duration-150 ${
                isResizing
                  ? "bg-[var(--text-secondary)]"
                  : "bg-transparent group-hover:bg-[var(--border-strong)] group-focus-visible:bg-[var(--text-secondary)]"
              }`}
            />
          </div>
        )}
      </aside>

      {/* ==================== COMPACT FLOATING TOOLTIP (ZERO CLIPPING) ==================== */}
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
            className="no-print pointer-events-none fixed z-[75] hidden lg:flex items-center gap-2 rounded-lg crm-elevated px-2.5 py-1.5 whitespace-nowrap"
          >
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {tooltip.label}
            </span>
            {typeof tooltip.badge === "number" && (
              <span className="rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                {tooltip.badge}
              </span>
            )}
            {tooltip.shortcut && (
              <kbd className="rounded bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {tooltip.shortcut}
              </kbd>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== MOBILE & TABLET DRAWER (< 1024px) ==================== */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 flex lg:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={onCloseMobile}
              aria-hidden="true"
              className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
            />

            {/* Slide-Over Drawer */}
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu de navegação"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={APPLE_SHEET_SPRING}
              className="relative z-10 flex h-[100dvh] w-[280px] max-w-[85vw] flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-sidebar)] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="h-14 shrink-0 flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4">
                <BrandMark size="sm" />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94 }}
                  onClick={onCloseMobile}
                  aria-label="Fechar menu"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              </div>

              {/* Drawer Nav */}
              <nav className="flex-1 overflow-y-auto p-3 space-y-5">
                {renderNavGroup("Operação", operacaoNav, "mobile", false)}
                {renderNavGroup(
                  "Financeiro & Comercial",
                  financeiroNav,
                  "mobile",
                  false
                )}
              </nav>

              {/* Drawer Footer */}
              <div className="shrink-0 border-t border-[var(--border-hairline)] p-3 space-y-2 pb-safe">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between rounded-lg hover:bg-[var(--bg-surface-hover)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <span className="theme-dark-only items-center gap-2.5">
                    <Moon className="h-3.5 w-3.5" />
                    <span>Tema escuro</span>
                  </span>
                  <span className="theme-light-only items-center gap-2.5">
                    <Sun className="h-3.5 w-3.5" />
                    <span>Tema claro</span>
                  </span>
                  <span className="theme-dark-only font-mono text-[10px] text-[var(--text-muted)]">
                    DARK
                  </span>
                  <span className="theme-light-only font-mono text-[10px] text-[var(--text-muted)]">
                    LIGHT
                  </span>
                </motion.button>

                <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-2.5 py-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BrandMark compact size="sm" />
                    <p className="text-[11px] font-medium text-[var(--text-primary)] truncate">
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
                    aria-label="Sair"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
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

/**
 * Clean desktop sidebar restore button shown in the main top bar when sidebar is hidden or compact.
 */
export function SidebarRestoreButton({
  mode,
  onRestore,
}: {
  mode: SidebarMode;
  onRestore: () => void;
}) {
  if (mode === "expanded") return null;

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={onRestore}
      title={
        mode === "hidden"
          ? "Mostrar barra lateral (Ctrl+B)"
          : "Expandir barra lateral (Ctrl+B)"
      }
      aria-label={
        mode === "hidden" ? "Mostrar barra lateral" : "Expandir barra lateral"
      }
      className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
    >
      <PanelLeftOpen className="h-4 w-4" />
    </motion.button>
  );
}
