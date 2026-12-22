export const budget = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" name="viewport"/>
<title>XpenseTracker - Budget Settings</title>
<link href="https://fonts.googleapis.com" rel="preconnect"/>
<link crossorigin="" href="https://fonts.gstatic.com" rel="preconnect"/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script src="https://cdn.tailwindcss.com?plugins=container-queries"></script>
<script id="tailwind-config">
  tailwind.config = {
    darkMode: "class",
    theme: {
      extend: {
        colors: {
          "background": "var(--bg-canvas, #f8fafc)",
          "surface": "var(--bg-canvas, #f8fafc)",
          "surface-container-lowest": "var(--surface-card, #ffffff)",
          "surface-container-low": "var(--surface-container-low, #f1f5f9)",
          "surface-container": "var(--surface-container, #e2e8f0)",
          "surface-container-high": "var(--surface-container-high, #cbd5e1)",
          "on-background": "var(--text-primary, #0f172a)",
          "on-surface": "var(--text-primary, #0f172a)",
          "on-surface-variant": "var(--text-secondary, #475569)",
          "outline": "var(--text-muted, #64748b)",
          "outline-variant": "var(--outline-variant, #cbd5e1)",
          "primary": "var(--action-primary, #4f46e5)",
          "on-primary": "var(--action-primary-text, #ffffff)",
          "primary-container": "var(--primary-container, #e0e7ff)",
          "on-primary-container": "var(--on-primary-container, #312e81)",
          "error": "var(--fin-expense, #dc2626)"
        },
        fontFamily: {
          "sans": ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"]
        }
      }
    }
  }
</script>
<style>
  body { min-height: 100dvh; }
  .tabular-nums { font-variant-numeric: tabular-nums; }
  input::-webkit-outer-spin-button,
  input::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  input[type=number] {
    -moz-appearance: textfield;
  }
  .bg-card {
    background: var(--surface-card, #ffffff);
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.22));
    border-radius: 24px;
    box-shadow: var(--shadow-soft, 0 8px 24px -10px rgba(15, 23, 42, 0.08));
  }
  .bg-field-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 50px;
    padding: 0 14px;
    border-radius: 14px;
    background-color: var(--input-bg, var(--surface-container-low)) !important;
    border: 1px solid var(--input-border, var(--border-interactive)) !important;
    outline: none !important;
    transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
  }
  .bg-field-wrap:focus-within {
    background-color: var(--input-bg, var(--surface-container-low)) !important;
    border-color: var(--input-focus-border, var(--action-primary)) !important;
    box-shadow: 0 0 0 3px var(--input-focus-ring, rgba(99, 102, 241, 0.22)) !important;
    outline: none !important;
  }
  .bg-field-wrap.is-error {
    border-color: var(--input-error, #dc2626) !important;
    box-shadow: 0 0 0 3px var(--input-error-bg, rgba(220, 38, 38, 0.14)) !important;
  }
  .bg-field-wrap input,
  .bg-field-wrap input:hover,
  .bg-field-wrap input:focus,
  .bg-field-wrap input:focus-visible,
  .bg-field-wrap input:active {
    background: transparent !important;
    background-color: transparent !important;
    border: 0 !important;
    border-color: transparent !important;
    box-shadow: none !important;
    --tw-ring-shadow: 0 0 #0000 !important;
    --tw-ring-offset-shadow: 0 0 #0000 !important;
    outline: none !important;
    padding: 0 !important;
    margin: 0 !important;
    width: 100%;
    min-width: 0;
    color: var(--input-fg, var(--text-primary)) !important;
    caret-color: var(--action-primary, #4f46e5);
    -webkit-appearance: none !important;
    appearance: none !important;
  }
  .bg-field-wrap input::placeholder {
    color: var(--input-placeholder, var(--text-muted)) !important;
    font-weight: 500;
  }

  /* 3D Cylindrical Drum Hero Layout (Phone + Tablet Responsive) */
  .cap-grid {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .cap-dial-col,
  .cap-meta-col {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }
  @media (min-width: 720px) {
    .cap-grid {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      align-items: stretch;
      gap: 22px;
    }
    .cap-meta-col {
      justify-content: space-between;
      border-left: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.2));
      padding-left: 22px;
    }
  }

  .step-btn,
  .sound-btn {
    width: 42px;
    height: 42px;
    border-radius: 14px;
    background: var(--btn-in-card-bg, var(--surface-container, rgba(148, 163, 184, 0.16)));
    border: 1px solid transparent;
    box-shadow: var(--btn-pop-shadow);
    color: var(--text-primary);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 150ms ease, color 150ms ease, transform 120ms ease, box-shadow 150ms ease;
  }
  .step-btn:active,
  .sound-btn:active {
    transform: scale(0.92);
  }
  .sound-btn {
    color: var(--text-secondary);
  }
  .sound-btn.is-active {
    color: var(--action-primary);
    border-color: var(--action-primary);
    background: var(--primary-container, rgba(99, 102, 241, 0.14));
  }

  /* 3D Cylindrical Drum Container (Light + Dark Theme Aware) */
  .drum-shell {
    position: relative;
    width: 100%;
    height: clamp(104px, 16vw, 122px);
    border-radius: 22px;
    background: linear-gradient(180deg, #e2e8f0 0%, #f8fafc 50%, #e2e8f0 100%);
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.35));
    box-shadow:
      inset 0 8px 18px rgba(15, 23, 42, 0.10),
      inset 0 -8px 16px rgba(15, 23, 42, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.7);
    overflow: hidden;
    cursor: grab;
    touch-action: pan-y;
    user-select: none;
    -webkit-user-select: none;
  }
  .dark .drum-shell {
    background: linear-gradient(180deg, #13161c 0%, #1d2129 50%, #12151a 100%);
    border: 1px solid rgba(148, 163, 184, 0.22);
    box-shadow:
      inset 0 10px 22px rgba(0, 0, 0, 0.55),
      inset 0 -10px 20px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }
  .drum-shell:active {
    cursor: grabbing;
  }
  /* Cylindrical Side Shading Vignette */
  .drum-shell::before {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      rgba(226, 232, 240, 0.96) 0%,
      rgba(226, 232, 240, 0.52) 14%,
      rgba(226, 232, 240, 0) 32%,
      rgba(226, 232, 240, 0) 68%,
      rgba(226, 232, 240, 0.52) 86%,
      rgba(226, 232, 240, 0.96) 100%
    );
    pointer-events: none;
    z-index: 2;
  }
  .dark .drum-shell::before {
    background: linear-gradient(
      90deg,
      rgba(17, 19, 23, 0.96) 0%,
      rgba(17, 19, 23, 0.52) 14%,
      rgba(17, 19, 23, 0) 32%,
      rgba(17, 19, 23, 0) 68%,
      rgba(17, 19, 23, 0.52) 86%,
      rgba(17, 19, 23, 0.96) 100%
    );
  }
  /* Center Active Lens Highlight */
  .drum-center-lens {
    position: absolute;
    left: 50%;
    top: 8px;
    bottom: 8px;
    width: 68px;
    transform: translateX(-50%);
    border-radius: 14px;
    background: radial-gradient(circle at 50% 50%, rgba(99, 102, 241, 0.18), transparent 75%);
    pointer-events: none;
    z-index: 1;
  }
  /* Center Indicator Needle */
  .drum-needle {
    position: absolute;
    left: 50%;
    top: 10px;
    bottom: 10px;
    width: 3px;
    border-radius: 999px;
    background: linear-gradient(180deg, var(--action-primary, #6366f1) 0%, #818cf8 100%);
    transform: translateX(-50%);
    box-shadow: 0 0 12px rgba(99, 102, 241, 0.72);
    pointer-events: none;
    z-index: 3;
  }
  .drum-needle::before {
    content: "";
    position: absolute;
    top: -4px;
    left: 50%;
    transform: translateX(-50%);
    border-left: 5px solid transparent;
    border-right: 5px solid transparent;
    border-top: 6px solid var(--action-primary, #6366f1);
  }
  canvas#rulerCanvas {
    display: block;
    width: 100%;
    height: 100%;
  }

  .preset-chip,
  .pill-toggle {
    border: 1px solid transparent;
    background: var(--btn-in-card-bg, var(--surface-container, rgba(148, 163, 184, 0.15)));
    box-shadow: var(--btn-pop-shadow);
    color: var(--text-secondary, #475569);
    transition: all 150ms ease;
    cursor: pointer;
  }
  .preset-chip.is-active,
  .preset-chip.is-selected,
  .pill-toggle.is-active {
    background: var(--action-primary, #4f46e5) !important;
    border-color: var(--action-primary, #4f46e5);
    color: var(--action-primary-text, #ffffff);
    box-shadow: var(--btn-primary-shadow) !important;
  }
  .autofill-btn {
    background: var(--btn-in-card-bg, var(--surface-container));
    border: 1px solid transparent;
    box-shadow: var(--btn-pop-shadow);
    transition: all 150ms ease;
  }
  .autofill-btn.is-applied {
    border-color: var(--selected-border, var(--action-primary));
    background: var(--selected-bg, var(--primary-container)) !important;
  }

  /* Theme-native switch */
  .bg-switch {
    position: relative;
    display: inline-flex;
    align-items: center;
    width: 46px;
    height: 26px;
    border-radius: 9999px;
    background: var(--surface-container-high, #cbd5e1);
    transition: background-color 180ms ease;
    cursor: pointer;
    flex-shrink: 0;
  }
  .bg-switch[aria-checked="true"] {
    background: var(--action-primary, #4f46e5);
  }
  .bg-switch-knob {
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    background: #ffffff;
    box-shadow: 0 1px 4px rgba(15, 23, 42, 0.25);
    transform: translateX(3px);
    transition: transform 180ms ease;
  }
  .bg-switch[aria-checked="true"] .bg-switch-knob {
    transform: translateX(23px);
  }
  .modal-overlay {
    background: rgba(2, 6, 23, 0.56);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
  }
  .modal-sheet {
    background: var(--surface-card-strong, var(--surface-card, #ffffff));
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.24));
    box-shadow: 0 24px 48px -12px rgba(2, 6, 23, 0.45);
  }
</style>
</head>
<body class="bg-background text-on-background font-sans antialiased min-h-screen pt-16 pb-28">
<!-- Sticky TopAppBar -->
<header class="fixed top-0 left-0 right-0 z-50 h-16 px-4 flex items-center border-b backdrop-blur-md" style="background: var(--header-bg, rgba(255,255,255,0.88)); border-color: var(--border-subtle, rgba(148,163,184,0.22));">
  <div class="w-full max-w-2xl md:max-w-3xl mx-auto flex items-center gap-2">
    <button id="budget-back-btn" type="button" aria-label="Go back" class="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center transition-transform active:scale-95" style="color: var(--text-primary);">
      <span class="material-symbols-outlined text-[22px]">arrow_back</span>
    </button>
    <div class="flex-1 min-w-0">
      <h1 class="font-bold text-[17px] tracking-tight truncate" style="color: var(--text-primary);">Budget Settings</h1>
    </div>
    <span id="budget-dirty-pill" class="hidden text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full" style="background: rgba(245, 158, 11, 0.16); color: var(--fin-warning, #d97706);">Unsaved</span>
  </div>
</header>

<!-- Main Content -->
<main class="px-4 sm:px-5 pt-4 pb-10 space-y-5 max-w-2xl md:max-w-3xl mx-auto">

  <!-- 1. Hero 3D Monthly Spending Cap Card -->
  <section class="bg-card p-5 space-y-5" aria-label="Monthly Spending Cap">
    <!-- Header Row -->
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style="background: var(--primary-container); color: var(--action-primary);">
          <span class="material-symbols-outlined text-[20px]">account_balance_wallet</span>
        </div>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-[15px] font-bold tracking-tight truncate" style="color: var(--text-primary);">Monthly Spending Cap</h2>
            <span id="budget-month-badge" class="text-[10px] font-bold px-2 py-0.5 rounded-full" style="background: var(--surface-container-low); color: var(--text-secondary);">This Cycle</span>
          </div>
          <p class="text-[11px] truncate" style="color: var(--text-secondary);">Drag 3D wheel, tap presets, or type exact amount</p>
        </div>
      </div>

      <div class="flex items-center gap-1.5 shrink-0">
        <button id="manual-budget-trigger" type="button" class="xp-pop-btn h-[42px] px-3 rounded-[14px] flex items-center gap-1 text-xs font-bold transition-transform active:scale-95" style="background: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-primary);" aria-label="Enter exact budget amount">
          <span class="material-symbols-outlined text-[16px]">edit</span>
          <span id="manual-trigger-label">Type</span>
        </button>
        <button type="button" id="soundToggleBtn" class="sound-btn is-active" aria-pressed="true" aria-label="Toggle mechanical tick sound" title="Toggle dial sound">
          <span class="material-symbols-outlined" id="soundIcon" style="font-size:19px;">volume_up</span>
        </button>
      </div>
    </div>

    <!-- Responsive 3D Dial + Pacing Grid -->
    <div class="cap-grid">
      <!-- Left / Top: Target Readout + 3D Cylindrical Drum (or Manual Input) -->
      <div class="cap-dial-col">
        <!-- Readout & Fine +/- 500 Steppers -->
        <div class="flex items-center justify-between gap-2">
          <button type="button" id="decBtn" class="step-btn" aria-label="Decrease cap by 500">
            <span class="material-symbols-outlined text-[20px]">remove</span>
          </button>

          <div class="text-center flex-1 min-w-0">
            <div class="text-[10px] font-bold uppercase tracking-[0.14em]" style="color: var(--text-muted);">Target Limit</div>
            <button id="target-readout-btn" type="button" aria-label="Tap to type exact budget amount" class="inline-flex items-baseline justify-center gap-1.5 mt-0.5 max-w-full flex-wrap cursor-pointer rounded-xl px-2 py-0.5 transition-transform active:scale-95">
              <span class="budget-currency-prefix text-[11px] font-extrabold px-2 py-0.5 rounded-md -translate-y-1 shrink-0" style="background: var(--surface-container); color: var(--text-secondary);">KSh</span>
              <span id="budget-value" class="text-[32px] sm:text-[38px] font-extrabold tracking-tight leading-none tabular-nums" style="color: var(--text-primary);">0</span>
            </button>
            <div class="flex items-center justify-center gap-2 mt-1.5 flex-wrap">
              <span id="dailyDisplay" class="text-[11px] font-semibold tabular-nums" style="color: var(--text-secondary);">Safe pace: <strong style="color: var(--action-primary);">KSh 0 / day</strong></span>
              <span id="rollover-bonus-pill" class="hidden text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums" style="background: rgba(22, 163, 74, 0.14); color: var(--fin-income, #16a34a);">+KSh 0 rollover</span>
            </div>
          </div>

          <button type="button" id="incBtn" class="step-btn" aria-label="Increase cap by 500">
            <span class="material-symbols-outlined text-[20px]">add</span>
          </button>
        </div>

        <!-- 3D Cylindrical Drum View -->
        <div id="slider-view">
          <div class="drum-shell" id="drumContainer" role="slider" tabindex="0" aria-label="Monthly spending cap 3D dial" aria-valuemin="0" aria-valuemax="1000000" aria-valuenow="0">
            <div class="drum-center-lens"></div>
            <div class="drum-needle"></div>
            <canvas id="rulerCanvas"></canvas>
          </div>
        </div>

        <!-- Manual Exact Input View -->
        <div id="manual-view" class="hidden space-y-2">
          <div id="manual-field-wrap" class="bg-field-wrap">
            <span class="budget-currency-prefix text-sm font-bold shrink-0" style="color: var(--action-primary);">KSh</span>
            <input type="text" inputmode="decimal" id="manual-budget-input" class="text-base font-bold tabular-nums" placeholder="50,000" autocomplete="off"/>
            <div class="flex items-center gap-1 shrink-0">
              <button id="manual-cancel" type="button" aria-label="Cancel manual input" class="w-9 h-9 rounded-lg flex items-center justify-center transition-transform active:scale-90" style="color: var(--text-muted);">
                <span class="material-symbols-outlined text-[20px]">close</span>
              </button>
              <button id="manual-save" type="button" aria-label="Apply manual amount" class="h-9 px-3 rounded-lg text-xs font-bold flex items-center gap-1 transition-transform active:scale-95" style="background: var(--action-primary); color: var(--action-primary-text);">
                <span class="material-symbols-outlined text-[16px]">check</span>
                Apply
              </button>
            </div>
          </div>
          <p id="manual-budget-hint" class="text-[11px] px-1" style="color: var(--text-muted);">Enter any cycle limit from 0 up to 5,000,000.</p>
        </div>
      </div>

      <!-- Right / Bottom: Quick Presets + Live Spend Pacing & Safe to Spend -->
      <div class="cap-meta-col">
        <!-- Quick Presets -->
        <div id="budget-presets-row" class="grid grid-cols-4 gap-2" role="group" aria-label="Quick cap presets">
          <!-- Rendered by budgetScript -->
        </div>

        <!-- Live Overall Spending Progress + Safe to Spend Today -->
        <div id="overall-spend-box" class="rounded-2xl p-3.5 space-y-3" style="background: var(--surface-container-low);">
          <div class="space-y-2">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-semibold" style="color: var(--text-secondary);">Spent this cycle</span>
              <span id="overall-spend-ratio" class="font-bold tabular-nums" style="color: var(--text-primary);">KSh 0 · 0%</span>
            </div>
            <div class="w-full h-2 rounded-full overflow-hidden" style="background: var(--surface-container);">
              <div id="overall-spend-bar" class="h-full rounded-full transition-all duration-300" style="width: 0%; background: var(--action-primary);"></div>
            </div>
            <div class="flex items-center justify-between gap-2 text-[11px]" style="color: var(--text-muted);">
              <span id="overall-spend-remaining">Drag the wheel to set your monthly cap</span>
              <span id="overall-income-note" class="hidden font-semibold tabular-nums"></span>
            </div>
          </div>

          <!-- Safe to Spend Today Strip -->
          <div id="safe-to-spend-row" class="pt-2.5 border-t flex items-center justify-between gap-3" style="border-color: var(--border-subtle);">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background: rgba(22, 163, 74, 0.14); color: var(--fin-income, #16a34a);">
                <span class="material-symbols-outlined text-[18px]">today</span>
              </div>
              <div class="min-w-0">
                <span class="block text-xs font-bold" style="color: var(--text-primary);">Safe to Spend Today</span>
                <span id="safe-to-spend-sub" class="block text-[11px] truncate" style="color: var(--text-muted);">Flexible balance ÷ days remaining</span>
              </div>
            </div>
            <span id="safe-to-spend-value" class="text-sm font-extrabold tabular-nums shrink-0" style="color: var(--fin-income, #16a34a);">KSh 0 / day</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 2. Smart Auto-Fill Suggestions -->
  <section id="smart-autofill-card" class="bg-card p-4 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background: var(--primary-container); color: var(--action-primary);">
          <span class="material-symbols-outlined text-[18px]">auto_awesome</span>
        </div>
        <div class="min-w-0">
          <h2 class="text-sm font-bold truncate" style="color: var(--text-primary);">Smart Auto-Fill</h2>
          <p id="autofill-status-text" class="text-[11px] truncate" style="color: var(--text-secondary);">Tap a strategy to auto-populate cap &amp; category limits</p>
        </div>
      </div>
      <button id="btn-undo-autofill" type="button" class="xp-pop-btn hidden text-[11px] font-bold px-3 py-1.5 rounded-full shrink-0 active:scale-95" style="background: var(--btn-in-card-bg, var(--surface-container)); color: var(--action-primary);">Undo</button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <button id="btn-suggest-avg" type="button" class="autofill-btn text-left p-3.5 rounded-2xl active:scale-[0.98]">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold" style="color: var(--text-primary);">3-Month Average</span>
          <span class="material-symbols-outlined text-[16px]" style="color: var(--action-primary);">history</span>
        </div>
        <span id="suggest-avg-meta" class="block text-[11px] mt-1 tabular-nums" style="color: var(--text-muted);">Checking past spending...</span>
      </button>

      <button id="btn-suggest-split" type="button" class="autofill-btn text-left p-3.5 rounded-2xl active:scale-[0.98]">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold" style="color: var(--text-primary);">50 / 30 / 20 Split</span>
          <span class="material-symbols-outlined text-[16px]" style="color: var(--action-primary);">donut_small</span>
        </div>
        <span id="suggest-split-meta" class="block text-[11px] mt-1 tabular-nums" style="color: var(--text-muted);">Needs, wants &amp; savings rule</span>
      </button>
    </div>
  </section>

  <!-- 3. Budget Rules & Payday Cycle -->
  <section id="budget-rules-card" class="bg-card p-5 space-y-5">
    <div class="flex items-center gap-2">
      <div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background: var(--primary-container); color: var(--action-primary);">
        <span class="material-symbols-outlined text-[18px]">tune</span>
      </div>
      <div>
        <h2 class="text-sm font-bold" style="color: var(--text-primary);">Cycle, Alerts &amp; Rollover</h2>
        <p class="text-[11px]" style="color: var(--text-secondary);">Align budgeting to your payday and alert preferences</p>
      </div>
    </div>

    <!-- Payday Cycle Start Day -->
    <div class="space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold" style="color: var(--text-primary);">Budget Cycle Start Day</span>
        <span id="cycle-window-preview" class="text-[11px] font-semibold tabular-nums" style="color: var(--action-primary);">Resets on day 1</span>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <button type="button" class="pill-toggle cycle-day-chip h-8 px-3 rounded-full text-xs font-semibold active:scale-95" data-cycle-day="1">1st</button>
        <button type="button" class="pill-toggle cycle-day-chip h-8 px-3 rounded-full text-xs font-semibold active:scale-95" data-cycle-day="15">15th</button>
        <button type="button" class="pill-toggle cycle-day-chip h-8 px-3 rounded-full text-xs font-semibold active:scale-95" data-cycle-day="25">25th</button>
        <button type="button" class="pill-toggle cycle-day-chip h-8 px-3 rounded-full text-xs font-semibold active:scale-95" data-cycle-day="28">28th</button>
        <!-- Interactive Custom Day Stepper (1..28) -->
        <div class="inline-flex items-center gap-1 rounded-full p-0.5 ml-auto" style="background: var(--surface-container-low); border: 1px solid var(--border-subtle);">
          <button id="cycle-day-dec" type="button" aria-label="Previous cycle start day" class="w-7 h-7 rounded-full flex items-center justify-center active:scale-90" style="color: var(--text-primary);">
            <span class="material-symbols-outlined text-[16px]">remove</span>
          </button>
          <span id="cycle-day-value" class="text-xs font-bold tabular-nums px-1.5 min-w-[48px] text-center" style="color: var(--text-primary);">Day 1</span>
          <button id="cycle-day-inc" type="button" aria-label="Next cycle start day" class="w-7 h-7 rounded-full flex items-center justify-center active:scale-90" style="color: var(--text-primary);">
            <span class="material-symbols-outlined text-[16px]">add</span>
          </button>
        </div>
      </div>
    </div>

    <div class="h-px w-full" style="background: var(--border-subtle);"></div>

    <!-- Custom Alert Thresholds -->
    <div class="space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold" style="color: var(--text-primary);">Spending Alert Thresholds</span>
        <span id="alert-thresholds-summary" class="text-[11px] font-semibold tabular-nums" style="color: var(--text-secondary);">75%, 90%, 100%</span>
      </div>
      <div id="alert-thresholds-row" class="grid grid-cols-4 gap-2">
        <button type="button" class="pill-toggle threshold-chip h-9 rounded-xl text-xs font-bold tabular-nums active:scale-95" data-threshold="50">50%</button>
        <button type="button" class="pill-toggle threshold-chip h-9 rounded-xl text-xs font-bold tabular-nums active:scale-95" data-threshold="75">75%</button>
        <button type="button" class="pill-toggle threshold-chip h-9 rounded-xl text-xs font-bold tabular-nums active:scale-95" data-threshold="90">90%</button>
        <button type="button" class="pill-toggle threshold-chip h-9 rounded-xl text-xs font-bold tabular-nums active:scale-95" data-threshold="100">100%</button>
      </div>
      <p class="text-[11px]" style="color: var(--text-muted);">Get notified as soon as your cycle expenses cross any selected milestone.</p>
    </div>

    <div class="h-px w-full" style="background: var(--border-subtle);"></div>

    <!-- Unused Budget Rollover Toggle -->
    <div id="rollover-toggle-row" class="flex items-center justify-between gap-3 cursor-pointer select-none">
      <div class="min-w-0">
        <span class="block text-xs font-bold" style="color: var(--text-primary);">Roll Over Unused Budget</span>
        <span id="rollover-description" class="block text-[11px] mt-0.5" style="color: var(--text-secondary);">Carry unspent balance from the previous cycle into this cycle.</span>
      </div>
      <button id="toggle-budget-rollover" type="button" role="switch" aria-checked="false" aria-label="Toggle unused budget rollover" class="bg-switch">
        <span class="bg-switch-knob"></span>
      </button>
    </div>
  </section>

  <!-- 4. Allocation Summary Card -->
  <section id="allocation-summary-card" class="bg-card p-4 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <div class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background: var(--primary-container); color: var(--action-primary);">
          <span class="material-symbols-outlined text-[18px]">pie_chart</span>
        </div>
        <div class="min-w-0">
          <h2 class="text-sm font-bold truncate" style="color: var(--text-primary);">Category Allocation</h2>
          <p id="allocation-subtitle" class="text-[11px] truncate" style="color: var(--text-secondary);">Split your monthly cap across categories</p>
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button id="btn-match-allocated-cap" type="button" class="hidden text-[11px] font-bold px-2.5 py-1 rounded-full active:scale-95" style="background: var(--primary-container); color: var(--action-primary);">Match Cap</button>
        <span id="allocation-status-pill" class="text-[11px] font-bold px-2.5 py-1 rounded-full tabular-nums" style="background: var(--surface-container-low); color: var(--text-secondary);">0%</span>
      </div>
    </div>

    <div class="w-full h-2 rounded-full overflow-hidden" style="background: var(--surface-container);">
      <div id="allocation-bar" class="h-full rounded-full transition-all duration-300" style="width: 0%; background: var(--action-primary);"></div>
    </div>

    <div class="grid grid-cols-3 gap-2 pt-0.5">
      <div class="rounded-xl p-2.5" style="background: var(--surface-container-low);">
        <span class="block text-[10px] font-bold uppercase tracking-wider" style="color: var(--text-muted);">Fixed Bills</span>
        <span id="allocation-fixed-value" class="block text-xs font-extrabold tabular-nums mt-0.5" style="color: var(--text-primary);">KSh 0</span>
      </div>
      <div class="rounded-xl p-2.5" style="background: var(--surface-container-low);">
        <span class="block text-[10px] font-bold uppercase tracking-wider" style="color: var(--text-muted);">Flexible</span>
        <span id="allocation-total-value" class="block text-xs font-extrabold tabular-nums mt-0.5" style="color: var(--text-primary);">KSh 0</span>
      </div>
      <div class="rounded-xl p-2.5" style="background: var(--surface-container-low);">
        <span id="allocation-unallocated-label" class="block text-[10px] font-bold uppercase tracking-wider" style="color: var(--text-muted);">Buffer</span>
        <span id="allocation-unallocated-value" class="block text-xs font-extrabold tabular-nums mt-0.5" style="color: var(--text-primary);">KSh 0</span>
      </div>
    </div>
  </section>

  <!-- 5. Category Budgets Section -->
  <section id="category-budgets-section" class="space-y-3">
    <div class="flex items-center justify-between gap-2 px-1">
      <div class="flex items-center gap-2">
        <h3 class="text-base font-bold" style="color: var(--text-primary);">Category Limits</h3>
        <span id="category-budget-count" class="text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums" style="background: var(--surface-container-low); color: var(--text-secondary);">0</span>
      </div>
      <button id="add-category-budget-btn" type="button" class="h-9 px-3.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-95" style="background: var(--action-primary); color: var(--action-primary-text);">
        <span class="material-symbols-outlined text-[16px]">add</span>
        Add Limit
      </button>
    </div>

    <div id="category-budgets-list" class="space-y-2.5">
      <!-- Category budgets rendered by budgetScript -->
    </div>
  </section>

  <!-- 6. Save Action -->
  <section class="pt-1 space-y-3">
    <button id="main-save-budget-btn" type="button" class="w-full h-[52px] rounded-2xl font-bold text-[15px] shadow-md flex items-center justify-center gap-2 transition-all active:scale-[0.98]" style="background: var(--action-primary); color: var(--action-primary-text);">
      <span class="material-symbols-outlined text-[20px]">check_circle</span>
      <span id="main-save-label">Save Budget Settings</span>
    </button>
    <p class="text-[11px] text-center px-3" style="color: var(--text-muted);">
      Updated limits, cycle day, rollover, and alert thresholds apply immediately across ExpenseTracker.
    </p>
  </section>
</main>

<!-- Category Budget Modal -->
<div id="category-modal" class="fixed inset-0 z-[100] hidden flex items-end sm:items-center justify-center p-0 sm:p-4">
  <div id="category-modal-backdrop" class="modal-overlay absolute inset-0"></div>
  <div class="modal-sheet relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 z-10 max-h-[90dvh] flex flex-col">
    <div class="w-10 h-1 rounded-full mx-auto mb-4 sm:hidden" style="background: var(--outline-variant);"></div>
    <div class="flex items-center justify-between gap-3 mb-4">
      <div>
        <h3 id="category-modal-title" class="text-lg font-bold" style="color: var(--text-primary);">Set Category Limit</h3>
        <p class="text-xs mt-0.5" style="color: var(--text-secondary);">Choose an expense category, cap, and spending type.</p>
      </div>
      <button id="modal-close-x" type="button" aria-label="Close modal" class="xp-pop-btn w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-90" style="background: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-secondary);">
        <span class="material-symbols-outlined text-[20px]">close</span>
      </button>
    </div>

    <div class="space-y-4 overflow-y-auto pr-0.5">
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider mb-2" style="color: var(--text-muted);">Expense Category</label>
        <div id="category-picker-grid" class="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[210px] overflow-y-auto p-0.5">
          <!-- Categories rendered here -->
        </div>
      </div>

      <div>
        <label for="modal-category-amount" class="block text-xs font-bold uppercase tracking-wider mb-2" style="color: var(--text-muted);">Cycle Limit</label>
        <div id="modal-amount-wrap" class="bg-field-wrap">
          <span class="budget-currency-prefix text-sm font-bold shrink-0" style="color: var(--action-primary);">KSh</span>
          <input type="text" inputmode="decimal" id="modal-category-amount" class="text-base font-bold tabular-nums" placeholder="10,000" autocomplete="off"/>
        </div>
        <div id="modal-quick-amounts" class="flex items-center gap-1.5 flex-wrap mt-2">
          <!-- Rendered by budgetScript -->
        </div>
        <p id="modal-error-msg" class="hidden text-xs font-medium mt-1.5" style="color: var(--fin-expense, #dc2626);"></p>
      </div>

      <!-- Fixed vs Flexible Tag Selector -->
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider mb-2" style="color: var(--text-muted);">Category Type</label>
        <div class="grid grid-cols-2 gap-2">
          <button id="modal-class-flexible" type="button" class="pill-toggle h-11 rounded-xl px-3 flex items-center justify-center gap-1.5 text-xs font-bold active:scale-98" data-class="flexible">
            <span class="material-symbols-outlined text-[16px]">shopping_bag</span>
            Flexible
          </button>
          <button id="modal-class-fixed" type="button" class="pill-toggle h-11 rounded-xl px-3 flex items-center justify-center gap-1.5 text-xs font-bold active:scale-98" data-class="fixed">
            <span class="material-symbols-outlined text-[16px]">lock</span>
            Fixed Bill
          </button>
        </div>
        <p class="text-[11px] mt-1.5" style="color: var(--text-muted);">Fixed bills (like Rent &amp; Utilities) are reserved first when calculating Safe to Spend Today.</p>
      </div>

      <!-- Per-Category Rollover Toggle -->
      <div id="modal-rollover-row" class="flex items-center justify-between gap-3 rounded-2xl p-3 cursor-pointer select-none" style="background: var(--surface-container-low);">
        <div class="min-w-0">
          <span class="block text-xs font-bold" style="color: var(--text-primary);">Roll over unused balance</span>
          <span class="block text-[11px]" style="color: var(--text-muted);">Carry unspent limit into the next cycle</span>
        </div>
        <button id="modal-category-rollover" type="button" role="switch" aria-checked="false" aria-label="Toggle category rollover" class="bg-switch">
          <span class="bg-switch-knob"></span>
        </button>
      </div>
    </div>

    <div class="flex gap-3 pt-5 mt-2 border-t" style="border-color: var(--border-subtle);">
      <button id="modal-cancel-btn" type="button" class="xp-pop-btn flex-1 h-12 rounded-xl text-sm font-bold transition-transform active:scale-98" style="background: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-primary);">Cancel</button>
      <button id="modal-save-btn" type="button" class="flex-1 h-12 rounded-xl text-sm font-bold shadow-sm transition-transform active:scale-98" style="background: var(--action-primary); color: var(--action-primary-text);">Set Limit</button>
    </div>
  </div>
</div>
</body></html>`;
