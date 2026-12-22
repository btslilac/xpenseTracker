/**
 * Single source of truth for ExpenseTracker motion tokens.
 * Consumed by both native React Native Reanimated primitives (`src/motion/primitives.tsx`)
 * and the WebView bridge (`src/bridge/inject.ts`) so native overlays and all 23 screens
 * share identical durations, spring feel, press scale, and reduced-motion rules.
 */

export const MOTION_DURATIONS = {
  press: 95,
  tabEnter: 170,
  forwardEnter: 195,
  backEnter: 185,
  modalOpen: 210,
  modalClose: 160,
  overlayFade: 175,
  switcherSlide: 220,
  progressFill: 420,
  introAppear: 220,
  introExpand: 520,
  introReveal: 360,
  skeletonCycle: 1350,
} as const

export const MOTION_SPRINGS = {
  snappy: {
    damping: 22,
    stiffness: 380,
    mass: 0.85,
  },
  gentle: {
    damping: 24,
    stiffness: 260,
    mass: 0.9,
  },
  sheet: {
    damping: 26,
    stiffness: 300,
    mass: 0.95,
  },
  switcher: {
    damping: 25,
    stiffness: 340,
    mass: 0.82,
  },
  portal: {
    damping: 26,
    stiffness: 190,
    mass: 0.95,
  },
  progress: {
    damping: 28,
    stiffness: 210,
    mass: 0.9,
  },
} as const

export const MOTION_SCALES = {
  press: 0.97,
  modalEnter: 0.96,
  cardEnter: 0.98,
  logoBreath: 1.06,
} as const

export const MOTION_EASING_CSS = 'cubic-bezier(0.2, 0, 0, 1)'
export const MOTION_SPRING_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)'

export function generateMotionCssVariables(reducedMotion: boolean): string {
  const d = reducedMotion
    ? {
        press: 0,
        tabEnter: 0,
        forwardEnter: 0,
        backEnter: 0,
        modalOpen: 0,
        modalClose: 0,
        switcherSlide: 0,
        progressFill: 0,
      }
    : MOTION_DURATIONS

  return `
    --xp-motion-press: ${d.press}ms;
    --xp-motion-enter-tab: ${d.tabEnter}ms;
    --xp-motion-enter-forward: ${d.forwardEnter}ms;
    --xp-motion-enter-back: ${d.backEnter}ms;
    --xp-motion-modal-open: ${d.modalOpen}ms;
    --xp-motion-modal-close: ${d.modalClose}ms;
    --xp-motion-switcher: ${d.switcherSlide}ms;
    --xp-motion-progress: ${d.progressFill}ms;
    --xp-motion-press-scale: ${reducedMotion ? 1 : MOTION_SCALES.press};
    --xp-motion-curve: ${MOTION_EASING_CSS};
    --xp-motion-spring: ${reducedMotion ? 'linear' : MOTION_SPRING_CSS};
  `
}
