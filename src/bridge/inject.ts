import { generateThemeCss, getThemeBridgeVariables } from './themeTokens'
import { getUiModalsScript } from './uiModals'
import { getBottomNavCss, getBottomNavHtml, getBottomNavScript, shouldRenderBottomNav } from './bottomNav'
import type { StitchRoute } from './routes'
import { resolveAppearance } from '../lib/appearance'
import { generateMotionCssVariables } from '../motion/tokens'
import { ICON_GROUPS, ICON_REGISTRY } from '../icons/iconRegistry'
import { LEGACY_ICON_TO_SEMANTIC } from '../icons/categoryIcons'
import { TABLER_SVG_PATHS } from '../icons/tablerSvgData'
import type { DynamicColorPayload } from '../types'

const WEB_ICON_SVG_BY_ID: Record<string, string> = Object.fromEntries(
  ICON_REGISTRY.map((entry) => [entry.id, TABLER_SVG_PATHS[entry.tablerName] ?? TABLER_SVG_PATHS.IconCategory]),
)
const WEB_ICON_CATALOG_JSON = JSON.stringify({
  groups: ICON_GROUPS,
  items: ICON_REGISTRY.map((e) => ({
    id: e.id,
    label: e.label,
    group: e.group,
    kind: e.kind,
    keywords: e.keywords.join(' '),
    color: e.defaultColor,
  })),
}).replace(/</g, '\\u003c')
const WEB_ICON_PATHS_JSON = JSON.stringify(WEB_ICON_SVG_BY_ID).replace(/</g, '\\u003c')
const WEB_ICON_LEGACY_JSON = JSON.stringify(LEGACY_ICON_TO_SEMANTIC).replace(/</g, '\\u003c')

function escapeJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}

function parseDynamicPayload(raw?: string): DynamicColorPayload | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as DynamicColorPayload
  } catch {
    return null
  }
}

export function inject(baseHtml: string, script: string, payload?: any, route?: StitchRoute) {
  const safeAreaTop = payload?.routeParams?._safeAreaTop || '0'
  const safeAreaBottom = payload?.routeParams?._safeAreaBottom || '0'
  const systemColorScheme: 'light' | 'dark' =
    payload?.routeParams?._systemColorScheme === 'dark'
      ? 'dark'
      : payload?.routeParams?._colorScheme === 'dark'
        ? 'dark'
        : 'light'

  const dynamicPayload = parseDynamicPayload(payload?.routeParams?._dynamicPaletteJson)

  const resolved = resolveAppearance(
    {
      style: payload?.routeParams?._visualStyle,
      colorScheme:
        payload?.routeParams?._colorSchemePref || payload?.routeParams?._colorScheme || 'system',
      pureBlack: payload?.routeParams?._pureBlack === 'true',
      colorTheme: payload?.routeParams?._colorTheme,
      reducedMotion: payload?.routeParams?._reducedMotion === 'true',
    },
    systemColorScheme,
    dynamicPayload,
  )

  const vars = getThemeBridgeVariables(resolved)
  const themeCss = generateThemeCss(resolved)
  const uiModalsScript = getUiModalsScript()

  const enrichedPayload =
    payload === undefined
      ? undefined
      : {
          ...payload,
          resolvedAppearance: resolved,
          themeTokens: vars.tokens,
        }

  const dataScript =
    enrichedPayload === undefined
      ? ''
      : `window.__STITCH_DATA__=${escapeJson(enrichedPayload)};`

  const navDirection: 'tab' | 'forward' | 'back' =
    payload?.routeParams?._navDirection === 'back'
      ? 'back'
      : payload?.routeParams?._navDirection === 'forward'
        ? 'forward'
        : 'tab'

  const isAuthOrOnboardingRoute =
    route === 'signin' ||
    route === 'signup' ||
    route === 'forgotPassword'

  let finalHtml = baseHtml.replace(/<html([^>]*)>/i, (_full, attrs) => {
    const cleaned = String(attrs || '')
      .replace(/\s*class="[^"]*"/i, '')
      .replace(/\s*data-nav-dir="[^"]*"/i, '')
      .replace(/\s*data-reduced-motion="[^"]*"/i, '')
    return `<html${cleaned} class="${vars.htmlClass}" data-nav-dir="${navDirection}" data-reduced-motion="${resolved.reducedMotion ? 'true' : 'false'}" style="--safe-area-top: ${safeAreaTop}px; --safe-area-bottom: ${safeAreaBottom}px; --safe-top: ${safeAreaTop}px; --safe-bottom: ${safeAreaBottom}px;">`
  })

  const motionCssVars = generateMotionCssVariables(resolved.reducedMotion)

  // Inject pre-Tailwind critical shell CSS immediately after <head> so background,
  // hidden states, and theme-aware skeletons paint on frame 0 (even offline or before Tailwind JIT).
  const criticalShellCss = `<style id="xpense-critical-shell-css">
    :root {
      --safe-area-top: ${safeAreaTop}px;
      --safe-area-bottom: ${safeAreaBottom}px;
      --safe-top: ${safeAreaTop}px;
      --safe-bottom: ${safeAreaBottom}px;
      ${motionCssVars}
    }
    html, body {
      background-color: var(--bg-canvas, ${vars.tokens.bgCanvas});
      color: var(--text-primary, ${vars.tokens.textPrimary});
      margin: 0;
    }
    .hidden { display: none !important; }
    /* Standardized Theme-Aware Skeleton System (GPU transform shimmer, zero layout shift) */
    @keyframes xpSkelShimmer {
      0% { transform: translate3d(-100%, 0, 0); }
      100% { transform: translate3d(100%, 0, 0); }
    }
    .xp-skel {
      position: relative;
      overflow: hidden;
      background-color: var(--surface-container, ${vars.tokens.surfaceContainer});
      border: 1px solid var(--border-subtle, ${vars.tokens.borderSubtle});
    }
    html.theme-liquid-glass .xp-skel {
      background-color: color-mix(in srgb, var(--surface-card, ${vars.tokens.surfaceCard}) 76%, transparent);
    }
    .xp-skel::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(
        90deg,
        transparent 0%,
        color-mix(in srgb, var(--text-primary, ${vars.tokens.textPrimary}) 9%, transparent) 50%,
        transparent 100%
      );
      will-change: transform;
      animation: xpSkelShimmer 1.35s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }
    .xp-skel-card { border-radius: 20px; min-height: 120px; }
    .xp-skel-summary { border-radius: 18px; min-height: 88px; }
    .xp-skel-row { border-radius: 16px; height: 66px; }
    .xp-skel-lending { border-radius: 16px; height: 78px; }
    .xp-skel-chart { border-radius: 18px; height: 180px; }
    .xp-skel-profile { border-radius: 20px; height: 96px; }
    .xp-skel-report { border-radius: 20px; height: 148px; }
    /* Lightweight GPU-only page transitions (160-200ms) & stationary navigation chrome */
    @keyframes xpEnterForward {
      from { opacity: 0.01; transform: translate3d(12px, 0, 0); }
      to { opacity: 1; transform: translate3d(0, 0, 0); }
    }
    @keyframes xpEnterBack {
      from { opacity: 0.01; transform: translate3d(-12px, 0, 0); }
      to { opacity: 1; transform: translate3d(0, 0, 0); }
    }
    @keyframes xpEnterTab {
      from { opacity: 0.01; transform: translate3d(0, 5px, 0); }
      to { opacity: 1; transform: translate3d(0, 0, 0); }
    }
    html:not(.reduced-motion):not([data-reduced-motion="true"]) main {
      animation: xpEnterTab var(--xp-motion-enter-tab, 170ms) var(--xp-motion-curve, cubic-bezier(0.2, 0, 0, 1)) both;
    }
    html[data-nav-dir="forward"]:not(.reduced-motion):not([data-reduced-motion="true"]) main {
      animation: xpEnterForward var(--xp-motion-enter-forward, 195ms) var(--xp-motion-curve, cubic-bezier(0.2, 0, 0, 1)) both;
    }
    html[data-nav-dir="back"]:not(.reduced-motion):not([data-reduced-motion="true"]) main {
      animation: xpEnterBack var(--xp-motion-enter-back, 185ms) var(--xp-motion-curve, cubic-bezier(0.2, 0, 0, 1)) both;
    }
    #xpense-bottom-nav-wrap, #xpense-top-header, #top-navbar {
      animation: none !important;
    }
    button:not(:disabled), [role="button"]:not([aria-disabled="true"]), a[data-stitch-route] {
      transition: transform var(--xp-motion-press, 95ms) var(--xp-motion-curve, cubic-bezier(0.2, 0, 0, 1)), opacity var(--xp-motion-press, 95ms) ease;
    }
    html.reduced-motion main,
    html[data-reduced-motion="true"] main,
    html.reduced-motion .xp-skel::after,
    html[data-reduced-motion="true"] .xp-skel::after {
      animation: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      main, .xp-skel::after {
        animation: none !important;
      }
    }
    /* Non-blocking Data Freshness & Offline/Error Recovery Indicator */
    @keyframes xpSyncSpin {
      to { transform: rotate(360deg); }
    }
    #xp-sync-freshness-pill {
      position: fixed;
      top: calc(var(--safe-area-top, 0px) + ${route === 'dashboard' ? '0.6rem' : '4.25rem'});
      left: 50%;
      transform: translate3d(-50%, -6px, 0);
      opacity: 0;
      z-index: 65;
      display: none;
      align-items: center;
      gap: 6px;
      max-width: calc(100vw - 28px);
      padding: 5px 12px;
      border-radius: 999px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 11px;
      font-weight: 700;
      line-height: 1.25;
      white-space: nowrap;
      background: var(--surface-elevated, ${vars.tokens.surfaceElevated});
      color: var(--text-primary, ${vars.tokens.textPrimary});
      border: 1px solid var(--border-subtle, ${vars.tokens.borderSubtle});
      box-shadow: 0 8px 20px -8px rgba(0, 0, 0, 0.32);
      pointer-events: auto;
      cursor: pointer;
      transition: opacity 160ms ease, transform 160ms ease;
    }
    #xp-sync-freshness-pill.is-visible {
      display: inline-flex;
      opacity: 1;
      transform: translate3d(-50%, 0, 0);
    }
    #xp-sync-freshness-pill.is-actionable {
      pointer-events: auto;
      cursor: pointer;
      border-color: rgba(245, 158, 11, 0.45);
    }
    #xp-sync-freshness-pill .xp-sync-dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      flex-shrink: 0;
    }
    #xp-sync-freshness-pill .xp-sync-spinner {
      width: 11px;
      height: 11px;
      border-radius: 999px;
      border: 2px solid rgba(99, 102, 241, 0.25);
      border-top-color: var(--action-primary, ${vars.tokens.primary});
      flex-shrink: 0;
      animation: xpSyncSpin 0.8s linear infinite;
    }
    html.reduced-motion #xp-sync-freshness-pill .xp-sync-spinner,
    html[data-reduced-motion="true"] #xp-sync-freshness-pill .xp-sync-spinner {
      animation: none !important;
    }
  </style>`

  finalHtml = finalHtml.replace(/<head([^>]*)>/i, (headOpen) => `${headOpen}${criticalShellCss}`)

  finalHtml = finalHtml.replace(
    '</head>',
    () => `<style id="xpense-theme-css">${themeCss}</style></head>`,
  )

  const themeLiveScript = `
    window.__applyXpenseTheme = function(update) {
      try {
        if (!update) return;
        var rootEl = document.documentElement;
        rootEl.classList.add('xp-theme-switching');
        if (typeof update.htmlClass === 'string') {
          rootEl.className = update.htmlClass + ' xp-theme-switching';
        }
        if (update.resolvedAppearance && typeof update.resolvedAppearance.reducedMotion === 'boolean') {
          rootEl.setAttribute('data-reduced-motion', update.resolvedAppearance.reducedMotion ? 'true' : 'false');
        }
        if (typeof update.themeCss === 'string') {
          var styleEl = document.getElementById('xpense-theme-css');
          if (styleEl) styleEl.textContent = update.themeCss;
        }
        if (window.__STITCH_MODALS_UPDATE__) {
          window.__STITCH_MODALS_UPDATE__(update);
        }
        if (window.__STITCH_DATA__) {
          if (update.resolvedAppearance) {
            window.__STITCH_DATA__.resolvedAppearance = update.resolvedAppearance;
          }
          if (update.tokens) {
            window.__STITCH_DATA__.themeTokens = update.tokens;
          }
        }
        if (typeof window.__onXpenseThemeApplied === 'function') {
          window.__onXpenseThemeApplied(update);
        }
        document.dispatchEvent(new CustomEvent('xpense:theme-changed', { detail: update }));
        requestAnimationFrame(function() {
          requestAnimationFrame(function() {
            rootEl.classList.remove('xp-theme-switching');
          });
        });
      } catch (e) {}
    };

    // Adaptive Tooltip Timing + Disableable Help Hints
    (function() {
      var bubble = null;
      var showTimer = null;
      var hideTimer = null;
      var lastDismissTs = 0;

      function tooltipsDisabled() {
        try {
          if (window.__STITCH_DATA__ && window.__STITCH_DATA__.helpTooltipsDisabled === true) return true;
          return localStorage.getItem('xpense_tooltips_disabled') === 'true';
        } catch (e) { return false; }
      }

      window.__stitchSetTooltipsDisabled = function(disabled) {
        try { localStorage.setItem('xpense_tooltips_disabled', disabled ? 'true' : 'false'); } catch (e) {}
        if (disabled && bubble) {
          bubble.classList.remove('visible');
        }
      };

      function ensureBubble() {
        if (!bubble) {
          bubble = document.createElement('div');
          bubble.className = 'xp-tooltip-bubble';
          bubble.setAttribute('role', 'tooltip');
          document.body && document.body.appendChild(bubble);
        }
        return bubble;
      }

      function hideTooltip() {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        if (bubble && bubble.classList.contains('visible')) {
          bubble.classList.remove('visible');
          lastDismissTs = Date.now();
        }
      }

      function showTooltipFor(el) {
        if (tooltipsDisabled()) return;
        var text = el && el.getAttribute('data-xp-tooltip');
        if (!text) return;
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        var warmSession = Date.now() - lastDismissTs < 1200;
        var delay = warmSession ? 75 : 360;
        showTimer = setTimeout(function() {
          if (tooltipsDisabled()) return;
          var b = ensureBubble();
          b.textContent = text;
          b.style.left = '-9999px';
          b.style.top = '0px';
          b.classList.add('visible');
          var rect = el.getBoundingClientRect();
          var bRect = b.getBoundingClientRect();
          var left = Math.max(12, Math.min(window.innerWidth - bRect.width - 12, rect.left + (rect.width - bRect.width) / 2));
          var top = rect.top - bRect.height - 8;
          if (top < 12) top = rect.bottom + 8;
          b.style.left = left + 'px';
          b.style.top = top + 'px';
          hideTimer = setTimeout(hideTooltip, 4500);
        }, delay);
      }

      document.addEventListener('pointerenter', function(e) {
        var el = e.target && e.target.closest ? e.target.closest('[data-xp-tooltip]') : null;
        if (el) showTooltipFor(el);
      }, true);
      document.addEventListener('pointerleave', function(e) {
        if (e.target && e.target.closest && e.target.closest('[data-xp-tooltip]')) hideTooltip();
      }, true);
      document.addEventListener('focusin', function(e) {
        var el = e.target && e.target.closest ? e.target.closest('[data-xp-tooltip]') : null;
        if (el) showTooltipFor(el);
      });
      document.addEventListener('focusout', hideTooltip);
      document.addEventListener('scroll', hideTooltip, { passive: true });
    })();

    // Centralized Tabler SVG Icon Renderer for all WebView screens (100% offline, theme-aware currentColor)
    (function() {
      var pathsById = ${WEB_ICON_PATHS_JSON};
      var legacyMap = ${WEB_ICON_LEGACY_JSON};
      window.__xpIconCatalog = ${WEB_ICON_CATALOG_JSON};
      window.__xpResolveIconId = function(raw) {
        var key = String(raw || '').trim();
        if (pathsById[key]) return key;
        var mapped = legacyMap[key.toLowerCase()];
        if (mapped && pathsById[mapped]) return mapped;
        return 'expense.other.misc';
      };
      window.__xpRenderIcon = function(raw, sizePx, extraClass) {
        var id = window.__xpResolveIconId(raw);
        var inner = pathsById[id] || pathsById['expense.other.misc'] || '';
        var s = Number(sizePx) || 20;
        var cls = extraClass ? ('xp-tabler-icon ' + extraClass) : 'xp-tabler-icon';
        return '<svg class="' + cls + '" xmlns="http://www.w3.org/2000/svg" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
      };
    })();

    // Standardized Reusable Skeleton Helper & Honest Data Freshness Indicator
    window.__xpSkeleton = function(kind, count) {
      var n = Math.max(1, Number(count) || 1);
      var cls = 'xp-skel-card';
      if (kind === 'summary') cls = 'xp-skel-summary';
      else if (kind === 'row') cls = 'xp-skel-row';
      else if (kind === 'lending') cls = 'xp-skel-lending';
      else if (kind === 'chart') cls = 'xp-skel-chart';
      else if (kind === 'profile') cls = 'xp-skel-profile';
      else if (kind === 'report') cls = 'xp-skel-report';
      var out = '';
      for (var i = 0; i < n; i++) {
        out += '<div class="xp-skel ' + cls + '" aria-hidden="true"></div>';
      }
      return out;
    };

    (function() {
      var suppressFreshness = ${isAuthOrOnboardingRoute ? 'true' : 'false'};
      var pillEl = null;
      var autoHideTimer = null;
      var wasActivelySyncing = false;

      function hideFreshnessPill() {
        clearTimeout(autoHideTimer);
        autoHideTimer = null;
        if (pillEl) {
          pillEl.classList.remove('is-visible', 'is-actionable');
        }
      }

      function scheduleAutoHide(ms) {
        clearTimeout(autoHideTimer);
        autoHideTimer = setTimeout(hideFreshnessPill, ms);
      }

      function ensureFreshnessPill() {
        if (suppressFreshness || !document.body) return null;
        if (!pillEl) {
          pillEl = document.getElementById('xp-sync-freshness-pill');
        }
        if (!pillEl) {
          pillEl = document.createElement('div');
          pillEl.id = 'xp-sync-freshness-pill';
          pillEl.setAttribute('role', 'status');
          pillEl.setAttribute('aria-live', 'polite');
          pillEl.addEventListener('click', function() {
            if (pillEl.classList.contains('is-actionable')) {
              if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
                window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'sync.retry' }));
              } else if (window.__stitchPost) {
                window.__stitchPost({ type: 'sync.retry' });
              }
            }
            hideFreshnessPill();
          });
          document.body.appendChild(pillEl);
        }
        return pillEl;
      }

      window.__applyXpenseSyncStatus = function(meta) {
        try {
          if (suppressFreshness || !meta) return;
          var el = ensureFreshnessPill();
          if (!el) return;

          var isOnline = meta.isOnline !== false;
          var activeSync = Boolean(meta.isRefreshing || meta.isSyncing);
          var pending = Math.max(0, Number(meta.pendingCount) || 0);
          var hasError = Boolean(meta.lastRefreshError);

          clearTimeout(autoHideTimer);
          el.classList.remove('is-actionable');
          el.setAttribute('role', 'status');

          if (!isOnline) {
            wasActivelySyncing = false;
            var offlineText = pending > 0
              ? 'Offline · Saved locally (' + pending + ' queued)'
              : 'Offline · Showing cached data';
            el.innerHTML = '<span class="xp-sync-dot" style="background:#f59e0b;"></span><span>' + offlineText + '</span>';
            el.classList.add('is-visible');
            scheduleAutoHide(4000);
            return;
          }

          if (activeSync) {
            wasActivelySyncing = true;
            var syncLabel = pending > 0
              ? ('Syncing ' + pending + ' ' + (pending === 1 ? 'change' : 'changes') + '…')
              : 'Syncing latest data…';
            el.innerHTML = '<span class="xp-sync-spinner"></span><span>' + syncLabel + '</span>';
            el.classList.add('is-visible');
            scheduleAutoHide(5000);
            return;
          }

          if (hasError) {
            wasActivelySyncing = false;
            el.innerHTML = '<span class="xp-sync-dot" style="background:#ef4444;"></span><span>Sync paused · Tap to retry</span>';
            el.setAttribute('role', 'button');
            el.classList.add('is-visible', 'is-actionable');
            scheduleAutoHide(6000);
            return;
          }

          if (wasActivelySyncing && el.classList.contains('is-visible')) {
            wasActivelySyncing = false;
            el.innerHTML = '<span class="xp-sync-dot" style="background:#10b981;"></span><span>Synced</span>';
            el.classList.add('is-visible');
            scheduleAutoHide(1100);
            return;
          }

          wasActivelySyncing = false;
          hideFreshnessPill();
        } catch (e) {}
      };
    })();
  `

  const hapticScript = `
    (function() {
      var lastHapticTs = 0;
      document.addEventListener('click', function(e) {
        try {
          if (document.documentElement.getAttribute('data-reduced-motion') === 'true') return;
          var now = Date.now();
          if (now - lastHapticTs < 95) return;
          var target = e.target;
          if (!target || !target.closest) return;
          // Bottom nav manages its own single selection tick
          if (target.closest('#xpense-bottom-nav-wrap')) return;
          // Trigger subtle haptics ONLY on confirmed taps of switches or primary commit buttons — never on touchstart or scroll
          var checkbox = target.closest('input[type="checkbox"], .xp-switch');
          if (checkbox) {
            lastHapticTs = now;
            if (window.__stitchPost) window.__stitchPost({ type: 'haptic', style: 'selection' });
            return;
          }
          var primaryBtn = target.closest('button[type="submit"], [data-xp-haptic], button.bg-primary');
          if (primaryBtn && !primaryBtn.disabled) {
            lastHapticTs = now;
            if (window.__stitchPost) window.__stitchPost({ type: 'haptic', style: 'light' });
          }
        } catch (_) {}
      }, { passive: true });
    })();
  `

  // Transform top app bars (preserving custom collapsing #top-navbar on home dashboard)
  finalHtml = finalHtml.replace(
    /<header[^>]*backdrop-blur-(?:md|lg)[^>]*>/,
    (match) => {
      let updated = match
        .replace(/\bh-16\b/, '')
        .replace(/\bbg-white\/80\b/g, '')
        .replace(/\bdark:bg-slate-900\/80\b/g, '')
      if (!/\bid="/i.test(updated)) {
        updated = updated.replace('<header', '<header id="xpense-top-header"')
      }
      return updated.replace(
        'class="',
        'class="!pt-[var(--safe-area-top)] !h-[calc(4rem+var(--safe-area-top))] ',
      )
    },
  )

  const useBottomNav = route ? shouldRenderBottomNav(route) : /<nav\b/i.test(finalHtml)
  const bottomPad = useBottomNav ? '7.5rem' : '1.5rem'

  // Transform body safe-area spacing
  let bodyHasHeaderTopPad = false
  finalHtml = finalHtml.replace(/<body[^>]*>/, (match) => {
    let updated = match
    if (updated.includes('pt-16')) {
      bodyHasHeaderTopPad = true
      updated = updated.replace(/\bpt-16\b/, '')
      updated = updated.replace('class="', 'class="!pt-[calc(4rem+var(--safe-area-top))] ')
    }
    if (updated.includes('pt-20')) {
      bodyHasHeaderTopPad = true
      updated = updated.replace(/\bpt-20\b/, '')
      updated = updated.replace('class="', 'class="!pt-[calc(5rem+var(--safe-area-top))] ')
    }
    if (updated.includes('pt-[88px]')) {
      bodyHasHeaderTopPad = true
      updated = updated.replace(/pt-\[88px\]/, '')
      updated = updated.replace('class="', 'class="!pt-[calc(5.5rem+var(--safe-area-top))] ')
    }
    if (updated.includes('pb-24')) {
      updated = updated.replace(/\bpb-24\b/, '')
      updated = updated.replace('class="', `class="!pb-[calc(${bottomPad}+var(--safe-area-bottom))] `)
    }
    if (updated.includes('pb-28')) {
      updated = updated.replace(/\bpb-28\b/, '')
      updated = updated.replace('class="', `class="!pb-[calc(${bottomPad}+var(--safe-area-bottom))] `)
    }
    if (updated.includes('pb-[80px]')) {
      updated = updated.replace(/pb-\[80px\]/, '')
      updated = updated.replace('class="', `class="!pb-[calc(${bottomPad}+var(--safe-area-bottom))] `)
    }
    return updated
  })

  if (!bodyHasHeaderTopPad && finalHtml.includes('id="xpense-top-header"')) {
    finalHtml = finalHtml.replace(/<main([^>]*)class="([^"]*)\bpt-20\b([^"]*)"/, '<main$1class="$2!pt-[calc(5rem+var(--safe-area-top))]$3"')
  }

  const navCssBlock = useBottomNav ? `<style id="xpense-nav-css">${getBottomNavCss()}</style>` : ''
  if (navCssBlock) {
    finalHtml = finalHtml.replace('</head>', () => `${navCssBlock}</head>`)
  }

  // Strip template-hardcoded bottom <nav> elements and inject our unified curved-cradle interactive dock
  finalHtml = finalHtml.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, '')

  const navHtml = useBottomNav ? getBottomNavHtml(route || 'dashboard') : ''
  const navScript = useBottomNav ? getBottomNavScript() : ''

  return finalHtml.replace(
    '</body>',
    () => `${navHtml}<script>${uiModalsScript}\n${themeLiveScript}\n(function(){${dataScript}${script}${hapticScript}${navScript}try{window.__stitchEnhanceSelects&&window.__stitchEnhanceSelects();}catch(e){}})();</script></body>`,
  )
}
