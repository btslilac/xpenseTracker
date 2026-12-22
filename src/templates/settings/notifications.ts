export const notifications = `<!DOCTYPE html>
<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>XpenseTracker - Notification Settings</title>
<script src="https://cdn.tailwindcss.com?plugins=container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
  tailwind.config = {
    darkMode: "class",
    theme: {
      extend: {
        "colors": {
          "surface-container-lowest": "#ffffff",
          "outline-variant": "#c6c5d4",
          "background": "#f9f9f9",
          "on-error-container": "#93000a",
          "primary-fixed": "#e0e0ff",
          "surface-bright": "#f9f9f9",
          "on-surface": "#1a1c1c",
          "on-error": "#ffffff",
          "tertiary": "#400007",
          "on-secondary": "#ffffff",
          "on-primary-fixed": "#000767",
          "on-secondary-fixed-variant": "#005312",
          "on-primary-fixed-variant": "#343d96",
          "on-secondary-container": "#217128",
          "error": "#ba1a1a",
          "outline": "#767683",
          "on-tertiary-fixed-variant": "#80272b",
          "surface-tint": "#4c56af",
          "secondary-container": "#a0f399",
          "on-secondary-fixed": "#002204",
          "tertiary-fixed-dim": "#ffb3b1",
          "surface-container": "#eeeeee",
          "surface-container-low": "#f3f3f3",
          "on-primary-container": "#8690ee",
          "inverse-primary": "#bdc2ff",
          "surface-variant": "#e2e2e2",
          "secondary-fixed": "#a3f69c",
          "secondary": "#1b6d24",
          "on-tertiary": "#ffffff",
          "tertiary-container": "#610f16",
          "primary-container": "#1a237e",
          "inverse-surface": "#2f3131",
          "on-background": "#1a1c1c",
          "on-primary": "#ffffff",
          "primary": "#000666",
          "on-tertiary-container": "#e87575",
          "surface-dim": "#dadada",
          "surface": "#f9f9f9",
          "secondary-fixed-dim": "#88d982",
          "error-container": "#ffdad6",
          "surface-container-high": "#e8e8e8",
          "surface-container-highest": "#e2e2e2",
          "on-surface-variant": "#454652",
          "inverse-on-surface": "#f1f1f1",
          "primary-fixed-dim": "#bdc2ff",
          "on-tertiary-fixed": "#410007",
          "tertiary-fixed": "#ffdad8"
        },
        "spacing": {
          "touch-target-min": "48px",
          "container-margin": "20px",
          "base": "8px",
          "gutter": "16px",
          "card-padding": "16px"
        },
        "fontFamily": {
          "headline-md": ["Inter"],
          "body-base": ["Inter"],
          "label-sm": ["Inter"],
          "display-lg": ["Inter"],
          "title-lg": ["Inter"]
        }
      }
    }
  }
</script>
<style>
  body {
    min-height: 100dvh;
    -webkit-tap-highlight-color: transparent;
  }
  .xp-section-heading {
    padding: 0 4px;
    font-size: 11px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-secondary);
  }
  .xp-icon-tile {
    width: 38px;
    height: 38px;
    min-width: 38px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--primary-container);
    color: var(--on-primary-container);
    border: none;
    flex-shrink: 0;
  }
  .xp-icon-tile.tile-income {
    background: var(--fin-income-bg);
    color: var(--fin-income);
  }
  .xp-icon-tile.tile-neutral {
    background: var(--surface-container-high);
    color: var(--text-secondary);
  }
  .xp-icon-tile.tile-info {
    background: var(--fin-info-bg);
    color: var(--fin-info);
  }
  .xp-toggle {
    position: relative;
    display: inline-flex;
    align-items: center;
    width: 50px;
    height: 30px;
    flex-shrink: 0;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .xp-toggle input[type="checkbox"] {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    cursor: pointer;
    z-index: 2;
  }
  .xp-toggle .xp-toggle-track {
    position: absolute;
    inset: 0;
    border-radius: 999px;
    background: var(--switch-track-off, var(--surface-container-high, #cbd5e1));
    border: 1px solid var(--border-interactive, rgba(148, 163, 184, 0.25));
    transition: background-color 180ms cubic-bezier(0.2, 0, 0, 1), border-color 180ms ease;
    pointer-events: none;
  }
  .xp-toggle .xp-toggle-thumb {
    position: absolute;
    left: 3px;
    top: 50%;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    background: var(--switch-thumb-off, #ffffff);
    box-shadow: 0 2px 5px rgba(15, 23, 42, 0.24);
    transform: translate3d(0, -50%, 0);
    transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), background-color 180ms ease;
    pointer-events: none;
  }
  .xp-toggle input[type="checkbox"]:checked + .xp-toggle-track {
    background: var(--switch-track-on, var(--action-primary, #4f46e5)) !important;
    border-color: var(--switch-track-on, var(--action-primary, #4f46e5)) !important;
  }
  .xp-toggle input[type="checkbox"]:checked ~ .xp-toggle-thumb {
    background: var(--switch-thumb-on, #ffffff);
    transform: translate3d(20px, -50%, 0) !important;
  }
  .xp-toggle input[type="checkbox"]:focus-visible + .xp-toggle-track {
    outline: 2px solid var(--action-primary, #4f46e5);
    outline-offset: 2px;
  }
</style>
</head>
<body class="bg-background text-on-background min-h-screen pt-16 pb-24">
<header class="bg-[var(--header-bg)] backdrop-blur-md fixed top-0 left-0 w-full z-50 border-b border-[var(--border-subtle)] shadow-sm flex items-center px-4 h-16">
  <div class="w-full max-w-xl md:max-w-2xl mx-auto flex items-center justify-between gap-2">
    <div class="flex items-center min-w-0">
      <button type="button" aria-label="Go back" class="text-[var(--text-primary)] hover:bg-[var(--surface-container)] transition-colors active:scale-95 p-2 -ml-2 rounded-full mr-2 flex items-center justify-center shrink-0" onclick="window.__stitchPost({type:'back'})">
        <span class="material-symbols-outlined">arrow_back</span>
      </button>
      <h1 class="font-sans antialiased text-base font-extrabold tracking-tight text-[var(--text-primary)] truncate">Notification &amp; Alert Settings</h1>
    </div>
  </div>
</header>

<main class="w-full max-w-xl md:max-w-2xl mx-auto px-container-margin pt-5 pb-8 flex flex-col gap-5">
  <p class="text-xs sm:text-sm leading-relaxed text-on-surface-variant px-0.5">Control budget warnings, lending reminders, quiet hours, and local M-PESA / bank SMS transaction detection.</p>

  <!-- Live Device & OS Permission Diagnostics Card -->
  <section class="theme-card bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-4 shadow-sm flex flex-col gap-3">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <span class="material-symbols-outlined text-primary text-[20px] shrink-0">verified_user</span>
        <h2 class="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant truncate">Device Permission Status</h2>
      </div>
      <button id="btn-refresh-perms" type="button" class="no-min-touch text-[11px] font-bold px-3 py-1.5 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] active:scale-95 transition-transform shrink-0">Refresh</button>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
      <div class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40">
        <span class="font-semibold text-on-surface truncate">OS Notifications</span>
        <span id="perm-notif-status" class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-surface-container-high text-on-surface-variant shrink-0">Checking...</span>
      </div>
      <div class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40">
        <span class="font-semibold text-on-surface truncate">SMS Read Access</span>
        <span id="perm-sms-status" class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-surface-container-high text-on-surface-variant shrink-0">Optional</span>
      </div>
    </div>
    <button id="btn-manage-os-perms" type="button" class="hidden w-full py-2.5 px-3.5 rounded-xl bg-[var(--fin-warning-bg)] border border-[var(--fin-warning)]/35 text-[var(--fin-warning)] text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-transform">
      <span class="material-symbols-outlined text-[16px]">settings</span>
      <span id="btn-manage-os-label">Grant Notification or SMS Permission</span>
    </button>
  </section>

  <!-- Group 1: Expenses & Budgets -->
  <section class="flex flex-col gap-2">
    <h2 class="xp-section-heading">Expenses &amp; Budgets</h2>
    <div class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/50 overflow-hidden divide-y divide-[var(--border-subtle)]">
      <div class="flex items-center justify-between gap-3.5 p-4" data-notification-row>
        <div class="flex min-w-0 flex-1 items-start gap-3">
          <div class="xp-icon-tile mt-0.5">
            <span class="material-symbols-outlined text-[20px]">account_balance_wallet</span>
          </div>
          <div class="min-w-0">
            <h3 class="text-[14.5px] font-bold text-on-surface leading-snug">Budget Threshold Alerts</h3>
            <p class="text-xs leading-relaxed text-on-surface-variant mt-0.5">Notify when monthly or category expenses exceed 80% or 100% of limit.</p>
          </div>
        </div>
        <label class="xp-toggle" for="toggle1" aria-label="Budget Threshold Alerts">
          <input id="toggle1" type="checkbox"/>
          <span class="xp-toggle-track"></span>
          <span class="xp-toggle-thumb"></span>
        </label>
      </div>

      <div class="flex items-center justify-between gap-3.5 p-4" data-notification-row>
        <div class="flex min-w-0 flex-1 items-start gap-3">
          <div class="xp-icon-tile mt-0.5">
            <span class="material-symbols-outlined text-[20px]">summarize</span>
          </div>
          <div class="min-w-0">
            <h3 class="text-[14.5px] font-bold text-on-surface leading-snug">Weekly Spending Digest</h3>
            <p class="text-xs leading-relaxed text-on-surface-variant mt-0.5">Optional weekly summary of your cashflow and top spending categories.</p>
          </div>
        </div>
        <label class="xp-toggle" for="toggle2" aria-label="Weekly Spending Digest">
          <input id="toggle2" type="checkbox"/>
          <span class="xp-toggle-track"></span>
          <span class="xp-toggle-thumb"></span>
        </label>
      </div>

      <div class="flex items-center justify-between gap-3.5 p-4" data-notification-row>
        <div class="flex min-w-0 flex-1 items-start gap-3">
          <div class="xp-icon-tile mt-0.5">
            <span class="material-symbols-outlined text-[20px]">calendar_month</span>
          </div>
          <div class="min-w-0">
            <h3 class="text-[14.5px] font-bold text-on-surface leading-snug">Monthly Financial Summary</h3>
            <p class="text-xs leading-relaxed text-on-surface-variant mt-0.5">Optional end-of-month recap comparing income, expenses, and savings progress.</p>
          </div>
        </div>
        <label class="xp-toggle" for="toggle-monthly-summary" aria-label="Monthly Financial Summary">
          <input id="toggle-monthly-summary" type="checkbox"/>
          <span class="xp-toggle-track"></span>
          <span class="xp-toggle-thumb"></span>
        </label>
      </div>
    </div>
  </section>

  <!-- Group 2: Lending & Borrowing -->
  <section class="flex flex-col gap-2">
    <h2 class="xp-section-heading">Lending &amp; Borrowing</h2>
    <div class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/50 p-4 flex items-center justify-between gap-3.5" data-notification-row>
      <div class="flex min-w-0 flex-1 items-start gap-3">
        <div class="xp-icon-tile tile-income mt-0.5">
          <span class="material-symbols-outlined text-[20px]">event_upcoming</span>
        </div>
        <div class="min-w-0">
          <h3 class="text-[14.5px] font-bold text-on-surface leading-snug">Loan Due &amp; Overdue Reminders</h3>
          <p class="text-xs leading-relaxed text-on-surface-variant mt-0.5">Remind before Casual &amp; Formal due dates and flag overdue repayments.</p>
        </div>
      </div>
      <label class="xp-toggle" for="toggle3" aria-label="Loan Due and Overdue Reminders">
        <input id="toggle3" type="checkbox"/>
        <span class="xp-toggle-track"></span>
        <span class="xp-toggle-thumb"></span>
      </label>
    </div>
  </section>

  <!-- Group 2b: Quiet Hours, Frequency & Snooze -->
  <section class="flex flex-col gap-2">
    <h2 class="xp-section-heading">Reminder Schedule &amp; Quiet Hours</h2>
    <div class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/50 overflow-hidden divide-y divide-[var(--border-subtle)]">
      <div class="p-4 flex flex-col gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-bold text-on-surface">Reminder Frequency</span>
          <span class="text-[11px] text-on-surface-variant">Optional summaries &amp; tips</span>
        </div>
        <div class="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-surface-container" role="radiogroup" aria-label="Reminder frequency">
          <button type="button" data-freq-opt="important_only" class="freq-opt-btn no-min-touch py-2 rounded-lg text-[11px] font-bold transition-all">Important Only</button>
          <button type="button" data-freq-opt="weekly" class="freq-opt-btn no-min-touch py-2 rounded-lg text-[11px] font-bold transition-all">Weekly</button>
          <button type="button" data-freq-opt="daily" class="freq-opt-btn no-min-touch py-2 rounded-lg text-[11px] font-bold transition-all">Daily</button>
        </div>
      </div>

      <div class="p-4 flex flex-col gap-3">
        <div class="flex items-center justify-between gap-3.5">
          <div class="flex min-w-0 flex-1 items-start gap-3">
            <div class="xp-icon-tile tile-neutral mt-0.5">
              <span class="material-symbols-outlined text-[20px]">bedtime</span>
            </div>
            <div class="min-w-0">
              <h3 class="text-[14.5px] font-bold text-on-surface leading-snug">Quiet Hours</h3>
              <p class="text-xs leading-relaxed text-on-surface-variant mt-0.5">Pause optional alerts during rest hours so reminders never disturb you.</p>
            </div>
          </div>
          <label class="xp-toggle" for="toggle-quiet-hours" aria-label="Quiet Hours">
            <input id="toggle-quiet-hours" type="checkbox"/>
            <span class="xp-toggle-track"></span>
            <span class="xp-toggle-thumb"></span>
          </label>
        </div>
        <div id="quiet-hours-range" class="hidden grid grid-cols-2 gap-3 pt-1">
          <div>
            <label for="quiet-start-time" class="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">Start</label>
            <input id="quiet-start-time" type="time" value="22:00" class="w-full h-11 px-3 rounded-xl border border-outline-variant bg-surface-container-low text-xs font-bold text-on-surface"/>
          </div>
          <div>
            <label for="quiet-end-time" class="block text-[10px] font-bold uppercase tracking-wider text-on-surface-variant mb-1">End</label>
            <input id="quiet-end-time" type="time" value="07:00" class="w-full h-11 px-3 rounded-xl border border-outline-variant bg-surface-container-low text-xs font-bold text-on-surface"/>
          </div>
        </div>
      </div>

      <div class="p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-bold text-on-surface">Snooze Optional Reminders</p>
          <p id="snooze-status-label" class="text-[11px] leading-snug text-on-surface-variant mt-0.5">Pause optional reminders for 24 hours without disabling them permanently.</p>
        </div>
        <button id="btn-snooze-reminders" type="button" class="no-min-touch shrink-0 px-3.5 py-2.5 rounded-xl bg-surface-container text-on-surface text-xs font-bold border border-outline-variant/60 active:scale-95 transition-transform">
          Snooze 24h
        </button>
      </div>
    </div>
  </section>

  <!-- Group 3: Automatic Transaction Capture -->
  <section class="flex flex-col gap-2">
    <h2 class="xp-section-heading">SMS Transaction Detection</h2>
    <div class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm border border-outline-variant/50 overflow-hidden divide-y divide-[var(--border-subtle)]">
      <div class="flex items-center justify-between gap-3.5 p-4" data-notification-row>
        <div class="flex min-w-0 flex-1 items-start gap-3">
          <div class="xp-icon-tile tile-info mt-0.5">
            <span class="material-symbols-outlined text-[20px]">sms</span>
          </div>
          <div class="min-w-0">
            <h3 class="text-[14.5px] font-bold text-on-surface leading-snug">Detect M-PESA &amp; Bank SMS</h3>
            <p class="text-xs leading-relaxed text-on-surface-variant mt-0.5">Parse incoming &amp; outgoing mobile-money/bank SMS locally on your device. Raw SMS inbox text is never uploaded or shared with third parties.</p>
          </div>
        </div>
        <label class="xp-toggle" for="toggle-sms-detection" aria-label="Detect M-PESA and Bank SMS">
          <input id="toggle-sms-detection" type="checkbox"/>
          <span class="xp-toggle-track"></span>
          <span class="xp-toggle-thumb"></span>
        </label>
      </div>
      <div class="p-4 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-xs font-bold text-on-surface">Manual SMS Paste / Import</p>
          <p class="text-[11px] leading-snug text-on-surface-variant mt-0.5">Import M-PESA or Fuliza messages manually without granting SMS permissions.</p>
        </div>
        <button id="btn-manual-sms-import" type="button" class="no-min-touch shrink-0 px-3.5 py-2.5 rounded-xl bg-[var(--primary-container)] text-[var(--on-primary-container)] text-xs font-bold active:scale-95 transition-transform">
          Paste SMS
        </button>
      </div>
    </div>
  </section>

  <div class="pt-2 flex justify-center max-w-md mx-auto w-full">
    <button id="btn-save-notifications" type="button" class="bg-primary text-on-primary font-bold text-sm w-full h-[52px] rounded-2xl shadow-md active:scale-[0.98] transition-all duration-150">
      Save Preferences
    </button>
  </div>
</main>
</body></html>`;
