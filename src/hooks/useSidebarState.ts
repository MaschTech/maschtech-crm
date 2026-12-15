"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

export type SidebarMode = "expanded" | "compact" | "hidden";

export const SIDEBAR_MIN_WIDTH = 200;
export const SIDEBAR_MAX_WIDTH = 320;
export const SIDEBAR_DEFAULT_WIDTH = 244;
export const SIDEBAR_COMPACT_WIDTH = 64;

const MODE_STORAGE_KEY = "masch-os-sidebar-mode";
const WIDTH_STORAGE_KEY = "masch-os-sidebar-width";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

function clampWidth(value: number): number {
  if (!Number.isFinite(value)) return SIDEBAR_DEFAULT_WIDTH;
  return Math.round(
    Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, value))
  );
}

function isValidMode(val: string | null | undefined): val is SidebarMode {
  return val === "expanded" || val === "compact" || val === "hidden";
}

function applyModeToDom(mode: SidebarMode) {
  document.documentElement.dataset.sidebarMode = mode;
}

function applyWidthToDom(width: number) {
  document.documentElement.style.setProperty("--sidebar-width", `${width}px`);
}

export function useSidebarState() {
  const [mode, setModeState] = useState<SidebarMode>("expanded");
  const [width, setWidthState] = useState<number>(SIDEBAR_DEFAULT_WIDTH);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const widthRef = useRef(width);
  widthRef.current = width;

  // Synchronize React state with pre-hydration DOM values before first paint
  useIsomorphicLayoutEffect(() => {
    try {
      const domMode = document.documentElement.dataset.sidebarMode;
      const storedMode = localStorage.getItem(MODE_STORAGE_KEY);
      const resolvedMode: SidebarMode = isValidMode(storedMode)
        ? storedMode
        : isValidMode(domMode)
        ? domMode
        : "expanded";
      setModeState(resolvedMode);
      applyModeToDom(resolvedMode);

      const storedWidth = Number(localStorage.getItem(WIDTH_STORAGE_KEY));
      const resolvedWidth =
        !Number.isNaN(storedWidth) && storedWidth > 0
          ? clampWidth(storedWidth)
          : SIDEBAR_DEFAULT_WIDTH;
      setWidthState(resolvedWidth);
      widthRef.current = resolvedWidth;
      applyWidthToDom(resolvedWidth);
    } catch {
      // ignore storage errors
    }

    const frame = requestAnimationFrame(() => setHydrated(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const setMode = useCallback((next: SidebarMode) => {
    setModeState(next);
    applyModeToDom(next);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const cycleMode = useCallback(() => {
    setModeState((prev) => {
      const next: SidebarMode =
        prev === "expanded"
          ? "compact"
          : prev === "compact"
          ? "hidden"
          : "expanded";
      applyModeToDom(next);
      try {
        localStorage.setItem(MODE_STORAGE_KEY, next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const setWidth = useCallback((next: number) => {
    const clamped = clampWidth(next);
    setWidthState(clamped);
    widthRef.current = clamped;
    applyWidthToDom(clamped);
    try {
      localStorage.setItem(WIDTH_STORAGE_KEY, String(clamped));
    } catch {
      // ignore storage errors
    }
  }, []);

  const resetWidth = useCallback(() => {
    setWidth(SIDEBAR_DEFAULT_WIDTH);
  }, [setWidth]);

  const nudgeWidth = useCallback(
    (delta: number) => {
      setWidth(widthRef.current + delta);
    },
    [setWidth]
  );

  // Drag-to-resize on desktop right hairline
  const startResize = useCallback(
    (e: ReactPointerEvent) => {
      if (mode !== "expanded") return;
      e.preventDefault();
      setIsResizing(true);

      const prevCursor = document.body.style.cursor;
      const prevSelect = document.body.style.userSelect;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const clamped = clampWidth(moveEvent.clientX);
        widthRef.current = clamped;
        applyWidthToDom(clamped);
        setWidthState(clamped);
      };

      const finishResize = () => {
        setIsResizing(false);
        document.body.style.cursor = prevCursor;
        document.body.style.userSelect = prevSelect;
        try {
          localStorage.setItem(WIDTH_STORAGE_KEY, String(widthRef.current));
        } catch {
          // ignore storage errors
        }
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", finishResize);
        window.removeEventListener("pointercancel", finishResize);
      };

      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", finishResize);
      window.addEventListener("pointercancel", finishResize);
    },
    [mode]
  );

  // Global shortcut Ctrl+B / Cmd+B
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "b"
      ) {
        e.preventDefault();
        if (window.innerWidth < 1024) {
          setMobileOpen((prev) => !prev);
        } else {
          cycleMode();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cycleMode]);

  // Close mobile drawer when viewport enters desktop (>= 1024px)
  useEffect(() => {
    function onResize() {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    }
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Escape key & scroll lock for mobile drawer
  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  return {
    mode,
    width,
    mobileOpen,
    isResizing,
    hydrated,
    setMode,
    cycleMode,
    setWidth,
    resetWidth,
    nudgeWidth,
    startResize,
    setMobileOpen,
  };
}
