import {
  buildThemeTokens,
  normalizeAppearance,
  ResolvedAppearance,
  resolveAppearance,
  ThemeTokenSet,
} from '../lib/appearance'
import { ColorSchemePreference, VisualStyle } from '../types'

export type ThemeBridgeVariables = {
  visualStyle: 'liquid-glass' | 'material-expressive'
  colorScheme: 'light' | 'dark'
  pureBlack: boolean
  colorTheme: string
  effectivePaletteId: string
  reducedMotion: boolean
  htmlClass: string
  tokens: ThemeTokenSet
}

export function getThemeBridgeVariables(
  resolved: ResolvedAppearance,
): ThemeBridgeVariables {
  const tokens = buildThemeTokens(resolved)
  const classes = [
    resolved.resolvedColorScheme,
    `theme-${resolved.style}`,
    // Backward compatibility alias for any CSS checking theme-material
    resolved.style === 'material-expressive' ? 'theme-material' : '',
    `palette-${resolved.colorTheme}`,
    resolved.pureBlackActive ? 'pure-black' : '',
    resolved.reducedMotion ? 'reduced-motion' : '',
  ].filter(Boolean)

  return {
    visualStyle: resolved.style,
    colorScheme: resolved.resolvedColorScheme,
    pureBlack: resolved.pureBlackActive,
    colorTheme: resolved.colorTheme,
    effectivePaletteId: resolved.effectivePaletteId,
    reducedMotion: resolved.reducedMotion,
    htmlClass: classes.join(' '),
    tokens,
  }
}

export function generateThemeCss(
  styleOrResolved: VisualStyle | ResolvedAppearance = 'liquid-glass',
  colorScheme: ColorSchemePreference = 'light',
  reducedMotion = false,
): string {
  const resolved: ResolvedAppearance =
    typeof styleOrResolved === 'string'
      ? resolveAppearance(
          normalizeAppearance({
            style: styleOrResolved,
            colorScheme,
            reducedMotion,
          }),
          colorScheme === 'dark' ? 'dark' : 'light',
        )
      : styleOrResolved

  const t = buildThemeTokens(resolved)
  const isDark = t.scheme === 'dark'
  const isGlass = t.visualStyle === 'liquid-glass'
  const isPureBlack = t.pureBlack
  const rm = resolved.reducedMotion

  const blurStandard = isGlass ? 'blur(20px) saturate(165%)' : 'none'
  const blurHeavy = isGlass ? 'blur(28px) saturate(180%)' : 'none'
  const cardRadius = isGlass ? '22px' : '24px'
  const modalRadius = isGlass ? '26px' : '28px'
  const motionDuration = rm ? '0.01ms' : '0.16s'
  const expressCurve = rm ? 'linear' : 'cubic-bezier(0.2, 0.9, 0.3, 1.15)'

  const cardShadow = t.elevationLow
  const elevatedShadow = t.elevationHigh

  const bgAmbient = isGlass
    ? isPureBlack
      ? 'radial-gradient(circle at 12% 8%, rgba(255, 255, 255, 0.035), transparent 45%), ' + t.bgCanvas
      : isDark
        ? `radial-gradient(circle at 15% 6%, color-mix(in srgb, ${t.primary} 12%, transparent), transparent 48%), radial-gradient(circle at 88% 18%, color-mix(in srgb, ${t.tertiary} 10%, transparent), transparent 44%), ${t.bgCanvas}`
        : `radial-gradient(circle at 14% 6%, color-mix(in srgb, ${t.primary} 9%, transparent), transparent 50%), radial-gradient(circle at 86% 14%, color-mix(in srgb, ${t.secondary} 8%, transparent), transparent 46%), ${t.bgCanvas}`
    : t.bgCanvas

  return `
:root {
  color-scheme: ${t.scheme};
  --bg-canvas: ${t.bgCanvas};
  --surface-primary: ${t.surfacePrimary};
  --surface-container-lowest: ${t.surfaceContainerLowest};
  --surface-container-low: ${t.surfaceContainerLow};
  --surface-container: ${t.surfaceContainer};
  --surface-container-high: ${t.surfaceContainerHigh};
  --surface-container-highest: ${t.surfaceContainerHighest};
  --surface-card: ${t.surfaceCard};
  --surface-card-strong: ${t.surfaceCardStrong};
  --surface-elevated: ${t.surfaceElevated};
  --header-bg: ${t.headerBg};
  --nav-bg: ${t.navBg};
  --nav-border: ${t.navBorder};
  --nav-shadow: ${t.navShadow};
  --text-primary: ${t.textPrimary};
  --text-secondary: ${t.textSecondary};
  --text-muted: ${t.textMuted};
  --outline: ${t.outline};
  --outline-variant: ${t.outlineVariant};
  --border-subtle: ${t.borderSubtle};
  --border-highlight: ${t.borderHighlight};
  --border-interactive: ${t.borderInteractive};
  --focus-outline: ${t.focusOutline};
  --error-outline: ${t.errorOutline};
  --error-ring: ${t.errorRing};
  --selected-border: ${t.selectedBorder};
  --selected-bg: ${t.selectedBg};
  --surface-divider: ${t.surfaceDivider};
  --elevation-low: ${t.elevationLow};
  --elevation-high: ${t.elevationHigh};
  --btn-surface: ${t.btnSurface};
  --btn-in-card-bg: ${t.btnInCardBg};
  --btn-pop-shadow: ${t.btnPopShadow};
  --btn-primary-shadow: ${t.btnPrimaryShadow};
  --btn-pressed-shadow: ${t.btnPressedShadow};
  --action-primary: ${t.primary};
  --action-primary-text: ${t.onPrimary};
  --action-primary-hover: ${t.primaryHover};
  --primary-container: ${t.primaryContainer};
  --on-primary-container: ${t.onPrimaryContainer};
  --secondary: ${t.secondary};
  --on-secondary: ${t.onSecondary};
  --secondary-container: ${t.secondaryContainer};
  --on-secondary-container: ${t.onSecondaryContainer};
  --tertiary: ${t.tertiary};
  --on-tertiary: ${t.onTertiary};
  --tertiary-container: ${t.tertiaryContainer};
  --on-tertiary-container: ${t.onTertiaryContainer};
  --hero-gradient: ${t.heroGradient};
  --hero-text: ${t.heroText};
  --hero-subtext: ${t.heroSubtext};
  --fab-gradient: ${t.fabGradient};
  --fab-text: ${t.fabText};
  --nav-active-bg: ${t.navActiveBg};
  --nav-active-text: ${t.navActiveText};
  --focus-ring: ${t.focusRing};
  --selection-bg: ${t.selectionBg};
  --disabled-bg: ${t.disabledBg};
  --disabled-text: ${t.disabledText};
  --switch-track-off: ${t.switchTrackOff};
  --switch-track-on: ${t.switchTrackOn};
  --switch-thumb-off: ${t.switchThumbOff};
  --switch-thumb-on: ${t.switchThumbOn};
  --scrim-bg: ${t.scrim};
  --fin-income: ${t.finIncome};
  --fin-income-bg: ${t.finIncomeBg};
  --fin-expense: ${t.finExpense};
  --fin-expense-bg: ${t.finExpenseBg};
  --fin-warning: ${t.finWarning};
  --fin-warning-bg: ${t.finWarningBg};
  --fin-info: ${t.finInfo};
  --fin-info-bg: ${t.finInfoBg};
  --glass-blur: ${blurStandard};
  --glass-blur-heavy: ${blurHeavy};
  --card-radius: ${cardRadius};
  --modal-radius: ${modalRadius};
  --card-shadow: ${cardShadow};
  --elevated-shadow: ${elevatedShadow};
  --motion-duration: ${motionDuration};
  --motion-curve: ${expressCurve};
  /* Centralized Semantic Form & Input Tokens */
  color-scheme: ${isDark ? 'dark' : 'light'};
  --input-bg: ${isDark ? (resolved.pureBlackActive ? '#121218' : (isGlass ? 'rgba(30, 41, 59, 0.72)' : t.surfaceContainerHigh)) : (isGlass ? 'rgba(255, 255, 255, 0.84)' : t.surfaceContainerLow)};
  --input-fg: ${t.textPrimary};
  --input-placeholder: ${t.textMuted};
  --input-label: ${t.textSecondary};
  --input-border: ${t.borderInteractive};
  --input-focus-border: ${t.focusOutline};
  --input-focus-ring: ${t.focusRing};
  --input-error: ${t.errorOutline};
  --input-error-bg: ${t.errorRing};
  --input-disabled-bg: ${t.disabledBg};
  --input-disabled-fg: ${t.disabledText};
  --input-readonly-bg: ${isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(148, 163, 184, 0.14)'};
  --input-selected-bg: ${t.primaryContainer};
}

html, body {
  background: ${bgAmbient} !important;
  background-color: var(--bg-canvas) !important;
  color: var(--text-primary) !important;
  -webkit-tap-highlight-color: transparent;
  overflow-x: clip;
  transition: background-color var(--motion-duration) ease, color var(--motion-duration) ease;
}

/* Suppress all color/surface transitions while switching themes so colors never flicker mid-frame */
html.xp-theme-switching *,
html.xp-theme-switching *::before,
html.xp-theme-switching *::after {
  transition: none !important;
}

::selection {
  background-color: var(--selection-bg);
  color: var(--text-primary);
}

/* =========================================================
   SEMANTIC SURFACE & TYPOGRAPHY OVERRIDES FOR TEMPLATES
   Overrides static hex tokens from per-template tailwind-config
   while preserving financial semantic colors.
   ========================================================= */
.bg-background,
.bg-surface,
.bg-surface-bright {
  background-color: var(--bg-canvas) !important;
  color: var(--text-primary);
}

.bg-surface-dim {
  background-color: var(--surface-container-high) !important;
}

.bg-surface-container-lowest {
  background-color: var(--surface-card) !important;
  border-color: var(--border-subtle) !important;
  color: var(--text-primary);
}

.bg-surface-container-low {
  background-color: var(--surface-container-low) !important;
  color: var(--text-primary);
}

.bg-surface-container {
  background-color: var(--surface-container) !important;
  color: var(--text-primary);
}

.bg-surface-container-high {
  background-color: var(--surface-container-high) !important;
  color: var(--text-primary);
}

.bg-surface-container-highest,
.bg-surface-variant {
  background-color: var(--surface-container-highest) !important;
  color: var(--text-primary);
}

.text-on-background,
.text-on-surface {
  color: var(--text-primary) !important;
}

.text-on-surface-variant,
.text-outline {
  color: var(--text-secondary) !important;
}

/* Neutralize static light-hex Tailwind outline/slate borders across all themes & opacities */
.border-outline-variant,
[class*="border-outline-variant/"],
.border-surface-container,
.border-slate-100,
.border-slate-200,
[class*="border-slate-200/"],
.border-gray-200,
.dark .border-slate-700,
.dark [class*="border-slate-700/"],
.dark .border-slate-800,
.dark [class*="border-slate-800/"],
.dark .border-gray-800 {
  border-color: var(--border-subtle) !important;
}

.divide-y > :not([hidden]) ~ :not([hidden]) {
  border-color: var(--surface-divider) !important;
}

.border-dashed {
  border-color: var(--border-interactive) !important;
}

.bg-primary {
  background-color: var(--action-primary) !important;
  color: var(--action-primary-text) !important;
}
.bg-primary.text-white,
.bg-primary .text-white,
.bg-primary .text-on-primary {
  color: var(--action-primary-text) !important;
}

.text-primary {
  color: var(--action-primary) !important;
}

.border-primary {
  border-color: var(--action-primary) !important;
}

.bg-primary-container,
.bg-primary-fixed {
  background-color: var(--primary-container) !important;
  color: var(--on-primary-container) !important;
}

.text-on-primary-container,
.text-on-primary-fixed,
.text-on-primary-fixed-variant {
  color: var(--on-primary-container) !important;
}

/* Indigo accent migration to active palette primary */
.bg-indigo-600,
.bg-indigo-700 {
  background-color: var(--action-primary) !important;
  color: var(--action-primary-text) !important;
}
.bg-indigo-600.text-white,
.bg-indigo-700.text-white {
  color: var(--action-primary-text) !important;
}
.text-indigo-600,
.text-indigo-700,
.dark .text-indigo-400,
.dark .text-indigo-300 {
  color: var(--action-primary) !important;
}
.bg-indigo-50,
.dark .bg-indigo-900\\/30,
.dark .bg-indigo-950\\/40 {
  background-color: var(--primary-container) !important;
}
.text-indigo-900,
.dark .text-indigo-100 {
  color: var(--on-primary-container) !important;
}
.border-indigo-200,
.border-indigo-500,
.border-indigo-600,
.dark .border-indigo-800\\/60 {
  border-color: ${isDark ? 'color-mix(in srgb, var(--action-primary) 42%, transparent)' : 'color-mix(in srgb, var(--action-primary) 30%, transparent)'} !important;
}

/* White card fallback harmonization in Dark / Pure Black / Material modes */
${isDark || !isGlass ? `
.theme-card,
.surface-card,
section.bg-white,
div.bg-white.rounded-2xl,
div.bg-white.rounded-3xl,
div.bg-white.rounded-xl,
a.bg-white.rounded-2xl,
button.bg-white.rounded-2xl,
.dark .bg-slate-800\\/80,
.dark .bg-slate-800\\/90,
.dark .bg-slate-800 {
  background-color: var(--surface-card) !important;
  border-color: var(--border-subtle) !important;
  color: var(--text-primary);
}
.dark .bg-slate-900,
.dark .bg-slate-950 {
  background-color: var(--bg-canvas) !important;
}
.dark .bg-slate-900\\/80,
.dark .bg-slate-900\\/90 {
  background-color: var(--surface-card-strong) !important;
}
.dark .border-slate-700,
.dark .border-slate-800,
.dark .border-slate-200 {
  border-color: var(--outline-variant) !important;
}
` : `
.theme-card {
  background-color: var(--surface-card) !important;
  border-color: var(--border-subtle) !important;
}
`}

${isDark ? `
.text-slate-900,
.text-gray-900,
.text-slate-800 {
  color: var(--text-primary) !important;
}
.text-slate-500,
.text-gray-500,
.text-slate-600 {
  color: var(--text-secondary) !important;
}
.text-slate-400 {
  color: var(--text-muted) !important;
}
` : ''}

/* Card & Glass Surface Treatments */
.theme-card,
.glass-surface,
.glass-card {
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
  transition: background-color var(--motion-duration) ease, border-color var(--motion-duration) ease, transform var(--motion-duration) var(--motion-curve), box-shadow var(--motion-duration) ease;
}

${isGlass ? `
.theme-card,
.glass-surface,
.glass-card,
.bg-card,
.bg-surface-container-lowest.rounded-2xl,
.bg-surface-container-lowest.rounded-3xl,
.bg-surface-container-lowest.rounded-xl {
  background-color: var(--surface-card) !important;
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border-subtle) !important;
}
` : `
.theme-card,
.glass-surface,
.glass-card,
.bg-card,
.bg-surface-container-lowest.rounded-2xl:not(.border-dashed),
.bg-surface-container-lowest.rounded-3xl:not(.border-dashed),
.bg-surface-container-lowest.rounded-xl:not(.border-dashed) {
  background-color: var(--surface-card) !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  border: ${isPureBlack ? '1px solid var(--border-subtle)' : '1px solid transparent'} !important;
}
`}

/* Prevent stacked borders on tonal inner sub-containers inside cards while preserving functional interactive/selected states */
.theme-card :is(.bg-surface-container-low, .bg-surface-container, .bg-surface-container-high):not(input):not(select):not(textarea):not(.border-dashed):not(.is-selected):not(.selected):not(.is-active):not(.is-error):not([aria-pressed="true"]):not([aria-checked="true"]):not(.pi-field-wrap):not(.bg-field-wrap):not(:focus-within),
.bg-card :is(.bg-surface-container-low, .bg-surface-container, .bg-surface-container-high):not(input):not(select):not(textarea):not(.border-dashed):not(.is-selected):not(.selected):not(.is-active):not(.is-error):not([aria-pressed="true"]):not([aria-checked="true"]):not(.pi-field-wrap):not(.bg-field-wrap):not(:focus-within) {
  border-color: transparent !important;
}

/* Workspace Switcher Pill */
.workspace-switcher {
  display: inline-flex;
  align-items: center;
  padding: 3px;
  gap: 2px;
  background-color: ${isGlass ? (isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.045)') : 'var(--surface-container-high)'};
  border: 1px solid ${isGlass ? 'var(--border-subtle)' : 'transparent'};
  border-radius: 9999px;
  backdrop-filter: ${isGlass ? 'blur(12px)' : 'none'};
  -webkit-backdrop-filter: ${isGlass ? 'blur(12px)' : 'none'};
}
.workspace-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 6px 12px;
  border-radius: 9999px;
  font-size: 12px;
  line-height: 1.2;
  font-weight: 600;
  white-space: nowrap;
  color: var(--text-secondary);
  background: transparent;
  border: none;
  transition: background-color var(--motion-duration) ease, color var(--motion-duration) ease, transform var(--motion-duration) var(--motion-curve);
}
.workspace-tab:active { transform: scale(0.96); }
.workspace-tab.active,
.workspace-tab-active {
  background-color: ${isGlass ? (isDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(255, 255, 255, 0.94)') : 'var(--primary-container)'};
  color: ${isGlass ? 'var(--action-primary)' : 'var(--on-primary-container)'};
  font-weight: 700;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
}
.workspace-tab-inactive {
  color: var(--text-secondary);
}

/* =========================================================
   MATERIAL 3 EXPRESSIVE GROUPED LISTS & ICON CONTAINERS
   Adapts authentically between Liquid Glass & M3 Expressive
   ========================================================= */
.m3-group-list {
  display: flex;
  flex-direction: column;
  gap: ${isGlass ? '0px' : '3px'};
  ${isGlass ? `
  background-color: var(--surface-card);
  backdrop-filter: var(--glass-blur);
  -webkit-backdrop-filter: var(--glass-blur);
  border: 1px solid var(--border-subtle);
  border-radius: 24px;
  box-shadow: var(--card-shadow);
  overflow: hidden;
  ` : `
  background: transparent;
  `}
}

.m3-group-row {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  width: 100%;
  padding: 15px 16px;
  min-height: 60px;
  text-align: left;
  transition: background-color var(--motion-duration) ease, transform var(--motion-duration) var(--motion-curve), border-color var(--motion-duration) ease;
  ${isGlass ? `
  background-color: transparent;
  border-bottom: 1px solid var(--surface-divider);
  ` : `
  background-color: var(--surface-container-low);
  border: ${isPureBlack ? '1px solid var(--border-subtle)' : '1px solid transparent'};
  border-radius: 8px;
  `}
}

${isGlass ? `
.m3-group-row:last-child {
  border-bottom: none;
}
` : `
.m3-group-row:first-child {
  border-top-left-radius: 24px;
  border-top-right-radius: 24px;
}
.m3-group-row:last-child {
  border-bottom-left-radius: 24px;
  border-bottom-right-radius: 24px;
}
.m3-group-row:only-child {
  border-radius: 24px;
}
`}

button.m3-group-row:active,
a.m3-group-row:active,
[role="button"].m3-group-row:active {
  transform: ${rm ? 'none' : 'scale(0.985)'};
  background-color: ${isGlass ? (isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(15, 23, 42, 0.04)') : 'var(--surface-container-high)'};
}

.m3-group-row.is-disabled {
  opacity: 0.52;
}

.m3-icon-tile {
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  border: none;
  transition: transform var(--motion-duration) var(--motion-curve), background-color var(--motion-duration) ease;
  ${isGlass ? `
  background-color: color-mix(in srgb, var(--action-primary) ${isDark ? '20%' : '12%'}, transparent);
  color: var(--action-primary);
  ` : `
  background-color: var(--primary-container);
  color: var(--on-primary-container);
  `}
}
.m3-icon-tile.tile-secondary {
  ${isGlass ? `
  background-color: color-mix(in srgb, var(--secondary) ${isDark ? '20%' : '12%'}, transparent);
  color: var(--secondary);
  ` : `
  background-color: var(--secondary-container);
  color: var(--on-secondary-container);
  `}
}
.m3-icon-tile.tile-tertiary {
  ${isGlass ? `
  background-color: color-mix(in srgb, var(--tertiary) ${isDark ? '20%' : '12%'}, transparent);
  color: var(--tertiary);
  ` : `
  background-color: var(--tertiary-container);
  color: var(--on-tertiary-container);
  `}
}
.m3-icon-tile.tile-income {
  background-color: var(--fin-income-bg);
  color: var(--fin-income);
}
.m3-icon-tile.tile-expense {
  background-color: var(--fin-expense-bg);
  color: var(--fin-expense);
}
.m3-icon-tile.tile-warning {
  background-color: var(--fin-warning-bg);
  color: var(--fin-warning);
}
.m3-icon-tile.tile-neutral {
  background-color: var(--surface-container-high);
  color: var(--text-secondary);
}

/* Expressive Pill Switch */
.xp-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  width: 52px;
  height: 32px;
  border-radius: 9999px;
  padding: 0;
  flex-shrink: 0;
  cursor: pointer;
  transition: background-color var(--motion-duration) ease, border-color var(--motion-duration) ease, opacity var(--motion-duration) ease;
  background-color: var(--switch-track-off);
  border: 1px solid var(--border-interactive);
}
.xp-switch:focus-visible {
  outline: 2px solid var(--focus-outline);
  outline-offset: 2px;
}
.xp-switch[aria-checked="true"] {
  background-color: var(--switch-track-on);
  border-color: var(--switch-track-on);
}
.xp-switch[aria-disabled="true"] {
  opacity: 0.45;
  cursor: not-allowed;
}
.xp-switch-thumb {
  position: relative;
  width: 18px;
  height: 18px;
  margin-left: 5px;
  border-radius: 9999px;
  background-color: var(--switch-thumb-off);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--switch-track-on);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  transition: transform var(--motion-duration) var(--motion-curve), width var(--motion-duration) var(--motion-curve), height var(--motion-duration) var(--motion-curve), background-color var(--motion-duration) ease;
}
.xp-switch[aria-checked="true"] .xp-switch-thumb {
  width: 24px;
  height: 24px;
  background-color: var(--switch-thumb-on);
  transform: translateX(18px);
}

/* =========================================================
   TACTILE BUTTON POP & SURFACE CONTRAST SYSTEM
   Guarantees buttons visibly lift off both canvas & cards
   and never blend flat into their parent background.
   ========================================================= */
/* 1. Primary & Colored CTA Buttons: rich 3D elevation + subtle top specular gleam */
button.bg-primary,
button.bg-indigo-600,
button.bg-indigo-700,
button.bg-emerald-600,
button.bg-rose-600,
button.bg-rose-500,
button.bg-amber-500,
button.bg-amber-600,
button.bg-purple-600,
.stitch-btn-primary,
.stitch-btn-danger,
#save-transaction-btn,
#btn-save-profile,
#main-save-budget-btn,
#add-category-budget-btn,
#modal-save-btn,
#sticky-quick-add-btn,
button[style*="var(--action-primary)"]:not([role="tab"]):not(.xp-switch):not(.bg-switch) {
  box-shadow: var(--btn-primary-shadow) !important;
}

/* 2. Secondary, Tonal & Neutral Push-Buttons (on canvas or inside cards) */
button:is(
  .xp-pop-btn,
  .stitch-btn-secondary,
  .stitch-btn-icon,
  .step-btn,
  .sound-btn,
  .preset-chip,
  .pill-toggle,
  .autofill-btn,
  .xp-danger-btn,
  .xp-sheet-item,
  .bg-surface-container-lowest,
  .bg-surface-container-low,
  .bg-surface-container,
  .bg-surface-container-high,
  .bg-surface-variant,
  .bg-white,
  .bg-slate-50,
  .bg-slate-100,
  [class*="bg-[var(--surface-container"],
  [class*="bg-[var(--primary-container)"],
  [class*="bg-primary/"],
  [class*="bg-emerald-500/"],
  [class*="bg-amber-500/"],
  [class*="bg-indigo-500/"],
  [class*="bg-rose-500/"],
  [data-quick-amount],
  [data-suggest-id],
  [data-icon-group],
  [data-recent]
):not(.m3-group-row):not(.pi-field-wrap):not(.xp-select-trigger):not(.xp-switch):not(.bg-switch):not(#date-trigger):not([data-help-toggle]):not([data-trend-idx]):not(.xp-nav-tab):not([role="tab"]:not([aria-selected="true"]):not(.active)) {
  box-shadow: var(--btn-pop-shadow) !important;
}

/* Neutral buttons directly on canvas step clearly off --bg-canvas */
main > :not(.theme-card):not(.bg-card) button:is(.bg-surface-container-low, .bg-surface-container, .bg-\[var\(--surface-container\)\], .bg-\[var\(--surface-container-low\)\]):not(.m3-group-row):not(.pi-field-wrap):not(.xp-select-trigger):not([role="tab"]),
main > button:is(.bg-surface-container-low, .bg-surface-container, .bg-\[var\(--surface-container\)\], .bg-\[var\(--surface-container-low\)\]) {
  background-color: var(--btn-surface) !important;
}

/* Neutral buttons inside cards or modals ALWAYS step to --btn-in-card-bg so they never match --surface-card */
:is(.theme-card, .bg-card, .stitch-modal-card, .modal-sheet, #modal-content, #phone-nav-menu) button:is(
  .xp-pop-btn-neutral,
  .bg-surface-container-low,
  .bg-surface-container,
  .bg-slate-50,
  .bg-slate-100,
  .bg-white,
  .bg-\[var\(--surface-container-low\)\],
  .bg-\[var\(--surface-container\)\],
  .step-btn,
  .sound-btn:not(.is-active),
  .preset-chip:not(.is-active):not(.is-selected),
  .pill-toggle:not(.is-active),
  .autofill-btn:not(.is-applied),
  .stitch-btn-secondary,
  .xp-sheet-item:not(.selected)
):not(.m3-group-row):not(.pi-field-wrap):not(.xp-select-trigger):not(.xp-switch):not(.bg-switch):not(#date-trigger):not([data-help-toggle]):not([data-trend-idx]):not([role="tab"]):not(.bg-primary):not([aria-pressed="true"]) {
  background-color: var(--btn-in-card-bg) !important;
}

/* 3. Recessed Segmented Tracks & Pop-Up Active Segment Pills */
[role="tablist"]:not(#workspace-dropdown-btn),
[role="radiogroup"],
.workspace-switcher {
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, ${isDark ? '0.30' : '0.06'});
}
[role="tab"][aria-selected="true"],
[role="radiogroup"] [aria-checked="true"],
.workspace-tab.active,
.workspace-tab-active,
.pi-seg-btn.active,
.scheme-pill-btn.is-selected,
.mode-pill.active,
.cat-pill.active,
.type-tab.active,
.direction-btn.active,
.mode-btn.active-casual,
.mode-btn.active-formal {
  box-shadow: 0 2px 8px -1px rgba(0, 0, 0, ${isDark ? '0.44' : '0.14'}), 0 1px 2px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, ${isDark ? '0.14' : '0.28'}) !important;
}

/* Primary Action / Hero Surfaces */
.xp-hero-surface {
  background: var(--hero-gradient) !important;
  color: var(--hero-text) !important;
}
.xp-fab-gradient {
  background: var(--fab-gradient) !important;
  color: var(--fab-text) !important;
}

/* =========================================================
   CENTRALIZED THEMED FORM & INPUT SYSTEM (All 19 Screens)
   Guarantees visible typed text, placeholders, autofill,
   selects, dates, focus rings, disabled & readonly states
   across Light, Dark, Pure Black, Liquid Glass & M3 themes.
   ========================================================= */
input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="hidden"]),
select,
textarea {
  color-scheme: ${isDark ? 'dark' : 'light'};
  color: var(--input-fg) !important;
  -webkit-text-fill-color: var(--input-fg) !important;
  caret-color: var(--action-primary) !important;
  background-color: var(--input-bg) !important;
  border-width: 1px;
  border-color: var(--input-border) !important;
  transition: border-color var(--motion-duration) ease, box-shadow var(--motion-duration) ease, background-color var(--motion-duration) ease;
}

button:focus-visible:not(.no-focus-ring),
a:focus-visible,
[role="button"]:focus-visible,
[role="tab"]:focus-visible,
[role="radio"]:focus-visible {
  outline: 2px solid var(--focus-outline);
  outline-offset: 2px;
}

input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"])::placeholder,
textarea::placeholder {
  color: var(--input-placeholder) !important;
  -webkit-text-fill-color: var(--input-placeholder) !important;
  opacity: 1 !important;
}

select option,
select optgroup {
  background-color: var(--surface-card-strong) !important;
  color: var(--input-fg) !important;
}

/* Native date/time picker indicator visibility in dark mode */
input[type="date"]::-webkit-calendar-picker-indicator,
input[type="time"]::-webkit-calendar-picker-indicator,
input[type="datetime-local"]::-webkit-calendar-picker-indicator {
  filter: ${isDark ? 'invert(0.92) brightness(1.1)' : 'none'};
  opacity: 0.78;
  cursor: pointer;
}

/* Prevent browser autofill from painting bright yellow/white boxes with invisible text */
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus,
textarea:-webkit-autofill,
select:-webkit-autofill {
  -webkit-text-fill-color: var(--input-fg) !important;
  caret-color: var(--action-primary) !important;
  -webkit-box-shadow: 0 0 0 1000px var(--input-bg) inset !important;
  box-shadow: 0 0 0 1000px var(--input-bg) inset !important;
  transition: background-color 9999s ease-out 0s;
}

input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):focus,
select:focus,
textarea:focus {
  outline: none !important;
  border-color: var(--input-focus-border) !important;
  box-shadow: 0 0 0 3px var(--input-focus-ring) !important;
}

/* Disabled & Read-only states remain clearly legible */
input:disabled,
select:disabled,
textarea:disabled {
  background-color: var(--input-disabled-bg) !important;
  color: var(--input-disabled-fg) !important;
  -webkit-text-fill-color: var(--input-disabled-fg) !important;
  opacity: 0.78;
  cursor: not-allowed;
}

input[readonly]:not(.xp-inline-input):not(.bg-transparent),
textarea[readonly]:not(.xp-inline-input):not(.bg-transparent) {
  background-color: var(--input-readonly-bg) !important;
  color: var(--text-secondary) !important;
  -webkit-text-fill-color: var(--text-secondary) !important;
  border-style: dashed !important;
}

/* Invalid / Error states */
input.xp-input-error,
select.xp-input-error,
textarea.xp-input-error,
[aria-invalid="true"] {
  border-color: var(--input-error) !important;
  box-shadow: 0 0 0 3px var(--input-error-bg) !important;
}

/* Seamless inline inputs inside pill/card wrappers (Amount, Notes, Personal Info, etc.) */
input.xp-inline-input,
textarea.xp-inline-input,
input.bg-transparent,
textarea.bg-transparent {
  background-color: transparent !important;
  border-color: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  color: var(--input-fg) !important;
  -webkit-text-fill-color: var(--input-fg) !important;
}
input.xp-inline-input::placeholder,
textarea.xp-inline-input::placeholder,
input.bg-transparent::placeholder,
textarea.bg-transparent::placeholder {
  color: var(--input-placeholder) !important;
  -webkit-text-fill-color: var(--input-placeholder) !important;
}
input.xp-inline-input:focus,
textarea.xp-inline-input:focus,
input.bg-transparent:focus,
textarea.bg-transparent:focus {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
  --tw-ring-shadow: 0 0 #0000 !important;
  --tw-ring-offset-shadow: 0 0 #0000 !important;
  outline: none !important;
  border-color: transparent !important;
}

/* Checkboxes, Radios & Range sliders */
input[type="checkbox"],
input[type="radio"],
input[type="range"] {
  accent-color: var(--action-primary);
}
input[type="radio"]:not(.sr-only),
input[type="checkbox"]:not(.sr-only) {
  border-color: var(--input-border);
  background-color: var(--input-bg);
}
input[type="radio"]:checked:not(.sr-only),
input[type="checkbox"]:checked:not(.sr-only) {
  background-color: var(--action-primary);
  border-color: var(--action-primary);
}

/* Selection readability */
::selection {
  background-color: var(--selection-bg);
  color: var(--text-primary);
}

/* Semantic Financial Helpers */
.fin-income-text { color: var(--fin-income) !important; }
.fin-expense-text { color: var(--fin-expense) !important; }
.fin-warning-text { color: var(--fin-warning) !important; }
.fin-info-text { color: var(--fin-info) !important; }

/* Navigation Bar & Header Chrome — pinned to visual viewport top even while soft keyboard is open */
#xpense-top-header {
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  z-index: 60 !important;
  transform: translate3d(0, var(--xp-vv-top, 0px), 0);
  will-change: transform;
  background-color: var(--header-bg) !important;
  backdrop-filter: ${isGlass ? 'var(--glass-blur)' : 'none'} !important;
  -webkit-backdrop-filter: ${isGlass ? 'var(--glass-blur)' : 'none'} !important;
  border-bottom: 1px solid var(--surface-divider) !important;
  transition: background-color var(--motion-duration) ease, border-color var(--motion-duration) ease !important;
}

html {
  scroll-padding-top: calc(4.75rem + var(--safe-area-top, 0px));
}

input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]),
textarea,
select,
[contenteditable="true"] {
  scroll-margin-top: calc(5rem + var(--safe-area-top, 0px));
  scroll-margin-bottom: 24px;
}

#xpense-bottom-nav-wrap {
  display: flex !important;
  justify-content: center !important;
  align-items: center !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  margin-left: auto !important;
  margin-right: auto !important;
  transition: transform var(--motion-duration, 160ms) var(--motion-curve, ease-out), opacity var(--motion-duration, 160ms) ease;
}

/* Hide bottom navigation & floating scroll button whenever the soft keyboard is open */
html.xp-keyboard-open #xpense-bottom-nav-wrap,
html.xp-keyboard-open #xpense-bottom-nav,
html.xp-keyboard-open nav.fixed.bottom-0,
html.xp-keyboard-open #xp-scroll-top {
  opacity: 0 !important;
  transform: translateY(130%) !important;
  pointer-events: none !important;
}

#xpense-bottom-nav {
  margin-left: auto !important;
  margin-right: auto !important;
  left: 0 !important;
  right: 0 !important;
  justify-content: center !important;
  justify-items: center !important;
  border-radius: ${isGlass ? '28px' : '0px'} !important;
  transition: background-color var(--motion-duration) ease, border-color var(--motion-duration) ease, border-radius var(--motion-duration) ease;
}

${!isGlass ? `
@media (min-width: 768px) {
  #xpense-bottom-nav {
    border-top: 1px solid var(--outline-variant) !important;
    margin-left: auto !important;
    margin-right: auto !important;
  }
}
` : `
@media (min-width: 768px) {
  #xpense-bottom-nav {
    max-width: 560px;
    margin-left: auto;
    margin-right: auto;
  }
}
`}

#xpense-bottom-nav .nav-item,
#xpense-bottom-nav > a:not([class*="rounded-full"]):not([class*="bg-gradient"]) {
  border-radius: 9999px !important;
  padding: 6px 14px;
  color: var(--text-muted);
  transition: background-color var(--motion-duration) ease, color var(--motion-duration) ease, transform var(--motion-duration) var(--motion-curve);
}
#xpense-bottom-nav .nav-item.nav-item-active,
#xpense-bottom-nav > a[class*="bg-indigo-50"],
#xpense-bottom-nav > a[class*="text-primary"],
#xpense-bottom-nav > a.nav-item-active {
  background-color: var(--nav-active-bg) !important;
  color: var(--nav-active-text) !important;
  font-weight: 700;
}
#xpense-bottom-nav .nav-item.nav-item-active .material-symbols-outlined,
#xpense-bottom-nav > a[class*="bg-indigo-50"] .material-symbols-outlined,
#xpense-bottom-nav > a.nav-item-active .material-symbols-outlined {
  font-variation-settings: 'FILL' 1;
}

/* Tablet & Desktop Responsive Enhancements */
@media (min-width: 600px) {
  main {
    max-width: 920px !important;
    margin-left: auto !important;
    margin-right: auto !important;
    padding-left: 24px !important;
    padding-right: 24px !important;
  }
  header {
    padding-left: 24px !important;
    padding-right: 24px !important;
  }
  .responsive-grid-2 {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 16px !important;
  }
  .responsive-grid-3 {
    display: grid !important;
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    gap: 16px !important;
  }
}

@media (min-width: 960px) {
  main {
    max-width: 1120px !important;
    padding-left: 32px !important;
    padding-right: 32px !important;
  }
  .settings-responsive-grid {
    display: grid !important;
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr) !important;
    gap: 24px !important;
    align-items: start !important;
  }
}

/* Minimum Accessible Touch Targets (44-48dp logical target sizing) */
button, a, [role="button"], input[type="submit"], input[type="button"], select {
  touch-action: manipulation;
}
a[href], button:not(.no-min-touch):not(.xp-switch), [role="button"]:not(.xp-switch) {
  min-height: 44px;
  min-width: 44px;
}

/* Phase 2/3 Motion Engineering System — transform & opacity only, unified squash-and-stretch (0.97) */
@keyframes xpPasswordShake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  16% { transform: translate3d(-7px, 0, 0); }
  34% { transform: translate3d(7px, 0, 0); }
  52% { transform: translate3d(-5px, 0, 0); }
  70% { transform: translate3d(4px, 0, 0); }
  86% { transform: translate3d(-2px, 0, 0); }
}

@keyframes xpStepEnterNext {
  from { opacity: 0.01; transform: translate3d(18px, 0, 0) scale(0.985); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

@keyframes xpStepEnterPrev {
  from { opacity: 0.01; transform: translate3d(-18px, 0, 0) scale(0.985); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

@keyframes xpSurfacePop {
  from { opacity: 0.01; transform: translate3d(0, 6px, 0) scale(0.97); }
  to { opacity: 1; transform: translate3d(0, 0, 0) scale(1); }
}

.xp-shake {
  animation: ${rm ? 'none' : 'xpPasswordShake 340ms cubic-bezier(0.36, 0.07, 0.19, 0.97) both'};
  will-change: transform;
}

.xp-input-error {
  border-color: var(--fin-expense, #ef4444) !important;
  box-shadow: 0 0 0 3px var(--fin-expense-bg, rgba(239, 68, 68, 0.16)) !important;
}

.xp-step-enter-next {
  animation: ${rm ? 'none' : 'xpStepEnterNext 200ms var(--motion-curve) both'};
}

.xp-step-enter-prev {
  animation: ${rm ? 'none' : 'xpStepEnterPrev 200ms var(--motion-curve) both'};
}

.xp-surface-enter {
  animation: ${rm ? 'none' : 'xpSurfacePop 180ms var(--motion-curve) both'};
}

/* Smooth CSS-Grid Accordion (pose-to-pose transition without abrupt snap) */
.xp-accordion-body {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition: ${rm ? 'none' : 'grid-template-rows 200ms var(--motion-curve), opacity 180ms ease'};
}
.xp-accordion-body > .xp-accordion-inner {
  overflow: hidden;
  min-height: 0;
}
.xp-accordion-item[data-open="true"] > .xp-accordion-body {
  grid-template-rows: 1fr;
  opacity: 1;
}

/* Elastic Horizontal Carousel */
.xp-carousel {
  display: flex;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  gap: 12px;
}
.xp-carousel::-webkit-scrollbar { display: none; }
.xp-carousel > * { scroll-snap-align: start; flex-shrink: 0; }

/* Hide persistent scrollbars; scrolling and accessibility stay intact */
html, body, * { scrollbar-width: none; -ms-overflow-style: none; }
html::-webkit-scrollbar, body::-webkit-scrollbar, *::-webkit-scrollbar { display: none; width: 0; height: 0; }
html { scroll-behavior: auto; -webkit-overflow-scrolling: touch; }

/* Responsive guards: 320px phones through 1280px tablets never scroll sideways */
html, body { max-width: 100vw; overflow-x: clip; }
img, svg, video, canvas { max-width: 100%; height: auto; }
@media (max-width: 360px) {
  .font-display-lg, .text-display-lg { font-size: clamp(28px, 9vw, 40px) !important; }
  main { padding-left: 14px !important; padding-right: 14px !important; }
}
@media (min-width: 900px) and (orientation: landscape) {
  #xp-scroll-top { right: 24px; }
}

/* Scroll-to-top floating button (transform/opacity only) */
#xp-scroll-top {
  position: fixed;
  right: 16px;
  bottom: calc(var(--xp-bottom-nav, 96px) + 16px + env(safe-area-inset-bottom, 0px));
  width: 44px;
  height: 44px;
  border-radius: 9999px;
  border: 1px solid var(--border-subtle);
  background: var(--action-primary);
  color: var(--action-primary-text);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(0,0,0,0.22);
  z-index: 9000;
  opacity: 0;
  transform: translateY(12px) scale(0.9);
  pointer-events: none;
  transition: opacity var(--motion-duration, 140ms) var(--motion-curve, ease-out), transform var(--motion-duration, 140ms) var(--motion-curve, ease-out);
}
#xp-scroll-top.xp-visible { opacity: 1; transform: none; pointer-events: auto; }
#xp-scroll-top:active { transform: scale(0.94); }

/* Adaptive Tooltip */
.xp-tooltip-bubble {
  position: fixed;
  z-index: 100030;
  max-width: 240px;
  padding: 8px 11px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  background: var(--surface-card-strong, #0f172a);
  color: var(--text-primary, #f8fafc);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--elevated-shadow);
  backdrop-filter: var(--glass-blur);
  pointer-events: none;
  opacity: 0;
  transform: translate3d(0, 4px, 0) scale(0.97);
  transition: ${rm ? 'none' : 'opacity 140ms ease, transform 160ms var(--motion-curve)'};
}
.xp-tooltip-bubble.visible {
  opacity: 1;
  transform: translate3d(0, 0, 0) scale(1);
}

/* Reduced Motion Accessibility Override */
${rm ? `
*, *::before, *::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
  scroll-behavior: auto !important;
}
` : `
button:not(.xp-switch):not(.bg-switch):not(.no-press-scale),
a[href],
[role="button"]:not(.xp-switch):not(.bg-switch),
.active\\:scale-95,
.active\\:scale-98,
.active\\:scale-\\[0\\.98\\] {
  transition: transform 140ms var(--motion-curve), opacity 140ms ease, background-color 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}
button:not(.xp-switch):not(.bg-switch):not(.no-press-scale):not(:disabled):active,
a[href]:active,
[role="button"]:not(.xp-switch):not(.bg-switch):active,
.active\\:scale-95:active,
.active\\:scale-98:active,
.active\\:scale-\\[0\\.98\\]:active {
  transform: translateY(1px) scale(0.97) !important;
}
button:not(.xp-switch):not(.bg-switch):not(.no-press-scale):not(.m3-group-row):not(.pi-field-wrap):not(.xp-select-trigger):not(#date-trigger):not([data-help-toggle]):not([data-trend-idx]):not(.xp-nav-tab):not(:disabled):active {
  box-shadow: var(--btn-pressed-shadow) !important;
}
`}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
`
}
