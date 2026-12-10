import type { Transition } from "framer-motion";

/**
 * Apple HIG-calibrated motion physics (60fps GPU-composited transforms).
 * Crisp deceleration without overshoot or sluggishness.
 */
export const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const APPLE_SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 36,
  mass: 0.85,
};

export const APPLE_SHEET_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 38,
  mass: 0.9,
};

export const APPLE_FAST: Transition = {
  duration: 0.16,
  ease: APPLE_EASE,
};

export const APPLE_MODAL: Transition = {
  duration: 0.2,
  ease: APPLE_EASE,
};
