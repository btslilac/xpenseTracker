export const personalInfo = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" name="viewport"/>
<title>XpenseTracker - Personal Information</title>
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
  .pi-field-wrap {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 48px;
    padding: 0 14px;
    border-radius: 14px;
    background-color: var(--input-bg, var(--surface-container-low)) !important;
    border: 1.5px solid var(--input-border, var(--border-subtle)) !important;
    outline: none !important;
    transition: border-color 160ms ease, box-shadow 160ms ease, background-color 160ms ease;
  }
  .pi-field-wrap:focus-within,
  button.pi-field-wrap:focus,
  button.pi-field-wrap:focus-visible {
    background-color: var(--input-bg, var(--surface-container-low)) !important;
    border-color: var(--input-focus-border, var(--action-primary)) !important;
    box-shadow: 0 0 0 3px var(--input-focus-ring, rgba(99, 102, 241, 0.22)) !important;
    outline: none !important;
  }
  .pi-field-wrap.is-readonly {
    background-color: var(--input-readonly-bg, var(--surface-container)) !important;
    border-style: dashed !important;
    opacity: 0.88;
  }
  .pi-field-wrap.is-readonly:focus-within {
    border-color: var(--input-border, var(--border-subtle)) !important;
    box-shadow: none !important;
  }
  .pi-field-wrap.is-error {
    border-color: var(--input-error, #dc2626) !important;
    box-shadow: 0 0 0 3px var(--input-error-bg, rgba(220, 38, 38, 0.14)) !important;
  }
  .pi-field-wrap input,
  .pi-field-wrap input:hover,
  .pi-field-wrap input:focus,
  .pi-field-wrap input:focus-visible,
  .pi-field-wrap input:active {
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
    font-size: 14px;
    font-weight: 600;
    -webkit-appearance: none !important;
    appearance: none !important;
    color: var(--input-fg, var(--text-primary)) !important;
    -webkit-text-fill-color: var(--input-fg, var(--text-primary)) !important;
    caret-color: var(--action-primary) !important;
  }
  .pi-field-wrap input::placeholder {
    color: var(--input-placeholder, var(--text-muted)) !important;
    -webkit-text-fill-color: var(--input-placeholder, var(--text-muted)) !important;
    opacity: 1 !important;
  }
  .pi-field-wrap.is-readonly input,
  .pi-field-wrap.is-readonly input:focus {
    color: var(--text-secondary) !important;
    -webkit-text-fill-color: var(--text-secondary) !important;
  }
  .pi-seg-btn {
    border-radius: 11px;
    font-size: 12px;
    font-weight: 700;
    padding: 8px 10px;
    min-height: 38px;
    transition: background-color 150ms ease, color 150ms ease, transform 120ms ease;
    color: var(--text-secondary);
    background: transparent;
    border: none;
  }
  .pi-seg-btn.active {
    background: var(--action-primary);
    color: var(--action-primary-text);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);
  }
</style>
</head>
<body class="bg-background text-on-surface font-sans min-h-screen pb-24 pt-16">
<header class="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md fixed top-0 left-0 z-50 border-b border-slate-200/60 dark:border-slate-800/60 shadow-sm flex items-center px-4 h-16 w-full">
  <div class="w-full max-w-xl md:max-w-3xl mx-auto flex items-center justify-between gap-2">
    <div class="flex items-center gap-2 min-w-0">
      <button id="btn-pi-back" type="button" aria-label="Go back" class="w-10 h-10 -ml-1 rounded-full flex items-center justify-center text-[var(--text-primary)] hover:bg-[var(--surface-container)] active:scale-95 transition-all shrink-0">
        <span class="material-symbols-outlined text-[22px]">arrow_back</span>
      </button>
      <div class="min-w-0">
        <h1 class="text-base font-bold text-[var(--text-primary)] truncate">Personal Information</h1>
      </div>
    </div>
    <span id="pi-unsaved-pill" class="hidden px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[var(--fin-warning-bg)] text-[var(--fin-warning)] shrink-0">Unsaved</span>
  </div>
</header>

<main class="w-full max-w-xl md:max-w-3xl mx-auto px-4 py-5 flex flex-col gap-5">
  <!-- 1. Identity & Avatar Hero Card -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div class="flex items-center gap-4 min-w-0">
      <button id="btn-pi-avatar" type="button" aria-label="Change profile photo" class="relative w-16 h-16 rounded-2xl overflow-hidden bg-[var(--surface-container-high)] border border-[var(--border-subtle)] shrink-0 active:scale-95 transition-transform group">
        <img id="pi-avatar-img" alt="User profile photo" class="w-full h-full object-cover" src=""/>
        <span class="absolute bottom-0 right-0 w-6 h-6 rounded-tl-xl bg-[var(--action-primary)] text-[var(--action-primary-text)] flex items-center justify-center shadow-sm">
          <span class="material-symbols-outlined text-[14px]">photo_camera</span>
        </span>
      </button>
      <div class="min-w-0">
        <h2 id="pi-hero-name" class="text-base font-extrabold text-[var(--text-primary)] truncate">Account Holder</h2>
        <p id="pi-hero-email" class="text-xs text-[var(--text-secondary)] truncate mt-0.5">-</p>
        <div class="flex items-center gap-2 flex-wrap mt-2">
          <span id="pi-member-since" class="hidden text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface-container)] text-[var(--text-secondary)]">Member</span>
          <span id="pi-completeness-pill" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)]">Profile 50%</span>
        </div>
      </div>
    </div>
    <button id="btn-pi-change-photo" type="button" class="no-min-touch self-start sm:self-center px-3.5 py-2 rounded-xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 active:scale-95 transition-all shrink-0">
      <span class="material-symbols-outlined text-[16px]">edit</span>
      <span>Change Photo</span>
    </button>
  </section>

  <!-- 2. Core Identity & Contact -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col gap-4">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Identity &amp; Contact</h3>
      <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Used on receipts, exports, and personalized dashboard greetings.</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="flex flex-col gap-1.5">
        <label for="full-name-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Full Name *</label>
        <div id="wrap-full-name" class="pi-field-wrap">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">person</span>
          <input id="full-name-input" class="xp-inline-input" type="text" autocomplete="name" placeholder="Enter your full name" value=""/>
        </div>
        <p id="err-full-name" class="hidden text-[11px] font-semibold text-[var(--input-error)] ml-0.5"></p>
      </div>

      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between px-0.5">
          <label for="email-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)]">Account Email</label>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] flex items-center gap-1">
            <span class="material-symbols-outlined text-[11px]">verified</span>
            Auth Linked
          </span>
        </div>
        <div class="pi-field-wrap is-readonly">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">lock</span>
          <input id="email-input" class="xp-inline-input cursor-not-allowed" readonly type="email" value=""/>
        </div>
        <p class="text-[11px] text-[var(--text-muted)] ml-0.5">Managed by your sign-in provider for cloud sync.</p>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="phone-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Mobile Number <span class="font-normal normal-case opacity-75">(optional)</span></label>
        <div id="wrap-phone" class="pi-field-wrap">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">phone_iphone</span>
          <input id="phone-input" class="xp-inline-input" type="tel" autocomplete="tel" placeholder="+254 700 000 000" value=""/>
        </div>
        <p id="err-phone" class="hidden text-[11px] font-semibold text-[var(--input-error)] ml-0.5"></p>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="dob-display" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Date of Birth <span class="font-normal normal-case opacity-75">(optional)</span></label>
        <button id="date-trigger" type="button" class="pi-field-wrap w-full text-left cursor-pointer">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">calendar_month</span>
          <input id="dob-display" tabindex="-1" class="xp-inline-input pointer-events-none" readonly type="text" value="Select Date of Birth"/>
          <span class="material-symbols-outlined text-[18px] text-[var(--text-muted)] shrink-0">expand_more</span>
        </button>
      </div>
    </div>
  </section>

  <!-- 3. Currency & Calendar Preferences -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col gap-4">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Currency &amp; Calendar</h3>
      <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Controls display currency across reports, loans, and weekly analytics boundaries.</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="flex flex-col gap-1.5">
        <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Preferred Currency</span>
        <button id="btn-pi-currency" type="button" class="pi-field-wrap w-full text-left cursor-pointer justify-between">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="material-symbols-outlined text-[19px] text-[var(--fin-income)] shrink-0">payments</span>
            <span id="pi-currency-label" class="text-sm font-semibold text-[var(--text-primary)] truncate">KES — Kenyan Shilling</span>
          </div>
          <span class="material-symbols-outlined text-[18px] text-[var(--text-muted)] shrink-0">expand_more</span>
        </button>
      </div>

      <div class="flex flex-col gap-1.5">
        <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Analytics Week Starts On</span>
        <div class="grid grid-cols-2 p-1 rounded-[14px] bg-[var(--surface-container)] border border-[var(--border-subtle)]" role="group" aria-label="Week start day">
          <button type="button" id="btn-week-monday" data-week-start="monday" class="pi-seg-btn no-min-touch active">Monday</button>
          <button type="button" id="btn-week-sunday" data-week-start="sunday" class="pi-seg-btn no-min-touch">Sunday</button>
        </div>
      </div>
    </div>
  </section>

  <!-- 4. Primary M-PESA & Payment Defaults -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col gap-4">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Payment Defaults</h3>
      <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Automatically prefills Add Expense, Record Repayment, and A4 PDF Statements.</p>
    </div>

    <div class="flex flex-col gap-1.5">
      <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Default Payment Method</span>
      <div class="grid grid-cols-4 gap-1 p-1 rounded-[14px] bg-[var(--surface-container)] border border-[var(--border-subtle)]" role="group" aria-label="Default payment method">
        <button type="button" data-pay-method="MPESA" class="pi-seg-btn no-min-touch active">M-PESA</button>
        <button type="button" data-pay-method="Cash" class="pi-seg-btn no-min-touch">Cash</button>
        <button type="button" data-pay-method="Bank" class="pi-seg-btn no-min-touch">Bank</button>
        <button type="button" data-pay-method="Card" class="pi-seg-btn no-min-touch">Card</button>
      </div>
    </div>

    <div class="flex flex-col gap-1.5">
      <label for="mpesa-number-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Primary M-PESA / Payment Number <span class="font-normal normal-case opacity-75">(optional)</span></label>
      <div id="wrap-mpesa-number" class="pi-field-wrap">
        <span class="material-symbols-outlined text-[19px] text-[var(--fin-income)] shrink-0">smartphone</span>
        <input id="mpesa-number-input" class="xp-inline-input" type="tel" autocomplete="tel" placeholder="+254 712 345 678" value=""/>
      </div>
      <p id="err-mpesa-number" class="hidden text-[11px] font-semibold text-[var(--input-error)] ml-0.5"></p>
    </div>
  </section>

  <!-- 5. Financial Targets (Monthly Income Goal & Savings Target) -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col gap-4">
    <div class="flex items-start justify-between gap-2">
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Financial Targets</h3>
        <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Powers your savings rate &amp; dashboard financial progress indicators.</p>
      </div>
      <span id="pi-savings-rate-pill" class="hidden px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-[var(--fin-income-bg)] text-[var(--fin-income)] shrink-0">0% Rate</span>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="flex flex-col gap-1.5">
        <label for="income-goal-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Monthly Income Goal</label>
        <div class="pi-field-wrap">
          <span class="pi-curr-prefix text-xs font-extrabold text-[var(--text-muted)] shrink-0">KSh</span>
          <input id="income-goal-input" data-numeric="true" class="xp-inline-input tabular-nums" type="text" inputmode="decimal" placeholder="0" value=""/>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="savings-goal-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Monthly Savings Target</label>
        <div class="pi-field-wrap">
          <span class="pi-curr-prefix text-xs font-extrabold text-[var(--text-muted)] shrink-0">KSh</span>
          <input id="savings-goal-input" data-numeric="true" class="xp-inline-input tabular-nums" type="text" inputmode="decimal" placeholder="0" value=""/>
        </div>
      </div>
    </div>
  </section>

  <!-- 6. Emergency / Next-of-Kin Contact (Optional for Lending) -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col gap-4">
    <div>
      <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Emergency / Next-of-Kin Contact <span class="font-normal normal-case opacity-75">(optional)</span></h3>
      <p class="text-[11px] text-[var(--text-muted)] mt-0.5">Optional secondary contact stored with your profile and available for formal lending statements.</p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="flex flex-col gap-1.5">
        <label for="nok-name-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Contact Full Name</label>
        <div class="pi-field-wrap">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">contact_emergency</span>
          <input id="nok-name-input" class="xp-inline-input" type="text" placeholder="e.g. Jane Wanjiku" value=""/>
        </div>
      </div>

      <div class="flex flex-col gap-1.5">
        <label for="nok-phone-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Contact Phone</label>
        <div id="wrap-nok-phone" class="pi-field-wrap">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">call</span>
          <input id="nok-phone-input" class="xp-inline-input" type="tel" placeholder="+254 700 000 000" value=""/>
        </div>
        <p id="err-nok-phone" class="hidden text-[11px] font-semibold text-[var(--input-error)] ml-0.5"></p>
      </div>

      <div class="flex flex-col gap-1.5 md:col-span-2">
        <label for="nok-relationship-input" class="text-[11px] font-bold uppercase tracking-wider text-[var(--input-label)] ml-0.5">Relationship</label>
        <div class="pi-field-wrap">
          <span class="material-symbols-outlined text-[19px] text-[var(--text-muted)] shrink-0">diversity_3</span>
          <input id="nok-relationship-input" class="xp-inline-input" type="text" placeholder="e.g. Spouse, Parent, Sibling, Business Partner" value=""/>
        </div>
      </div>
    </div>
  </section>

  <!-- Primary Save All Changes CTA -->
  <div>
    <button id="btn-save-profile" type="button" class="w-full h-[54px] bg-primary text-on-primary rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 active:scale-[0.98] transition-all">
      <span class="material-symbols-outlined text-[20px]">check_circle</span>
      <span id="btn-save-profile-label">Save Changes</span>
    </button>
  </div>

  <!-- 7. Connected Sign-In Methods & Active Sessions -->
  <section class="theme-card rounded-[24px] p-5 border border-[var(--border-subtle)] flex flex-col gap-3.5">
    <div class="flex items-center justify-between gap-2">
      <div>
        <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">Connected Sign-In &amp; Sessions</h3>
        <p id="pi-last-signin" class="text-[11px] text-[var(--text-muted)] mt-0.5">Active session authenticated</p>
      </div>
      <span class="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[var(--fin-income-bg)] text-[var(--fin-income)] shrink-0">Active</span>
    </div>

    <div id="pi-providers-list" class="flex flex-wrap gap-2">
      <!-- Populated by settings.ts -->
    </div>

    <button id="btn-pi-signout-all" type="button" class="w-full h-[46px] rounded-2xl bg-[var(--surface-container)] hover:bg-[var(--surface-container-high)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-all">
      <span class="material-symbols-outlined text-[18px]">devices_off</span>
      <span>Sign Out of All Devices</span>
    </button>
  </section>

  <!-- 8. Account & Security Shortcuts -->
  <section class="flex flex-col gap-2">
    <h3 class="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] px-1">Account &amp; Security</h3>
    <div class="m3-group-list">
      <button id="btn-pi-lending-profile" type="button" data-stitch-route="lendingProfile" class="m3-group-row">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="m3-icon-tile"><span class="material-symbols-outlined text-[20px]">badge</span></div>
          <div class="min-w-0">
            <div class="text-sm font-bold text-[var(--text-primary)] truncate">Business / Lending Profile</div>
            <div class="text-xs text-[var(--text-secondary)] truncate">Company name, address &amp; tax ID for PDF statements</div>
          </div>
        </div>
        <span class="material-symbols-outlined text-[20px] text-[var(--text-muted)] shrink-0">chevron_right</span>
      </button>

      <button id="btn-pi-reset-password" type="button" class="m3-group-row">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="m3-icon-tile tile-secondary"><span class="material-symbols-outlined text-[20px]">key</span></div>
          <div class="min-w-0">
            <div class="text-sm font-bold text-[var(--text-primary)] truncate">Reset Account Password</div>
            <div class="text-xs text-[var(--text-secondary)] truncate">Send a secure password reset link to your email</div>
          </div>
        </div>
        <span class="material-symbols-outlined text-[20px] text-[var(--text-muted)] shrink-0">chevron_right</span>
      </button>

      <button id="btn-pi-privacy" type="button" data-stitch-route="privacyDataCenter" class="m3-group-row">
        <div class="flex items-center gap-3.5 min-w-0">
          <div class="m3-icon-tile tile-neutral"><span class="material-symbols-outlined text-[20px]">shield_lock</span></div>
          <div class="min-w-0">
            <div class="text-sm font-bold text-[var(--text-primary)] truncate">Privacy &amp; Data Export</div>
            <div class="text-xs text-[var(--text-secondary)] truncate">Download your data (JSON/CSV) or manage consents</div>
          </div>
        </div>
        <span class="material-symbols-outlined text-[20px] text-[var(--text-muted)] shrink-0">chevron_right</span>
      </button>
    </div>
  </section>

  <!-- 9. Danger Zone (Visually Separated per Fitts's Law) -->
  <section class="theme-card rounded-[24px] p-4 border border-rose-500/25 flex flex-col gap-3">
    <div class="flex items-start gap-3">
      <div class="w-9 h-9 rounded-xl bg-[var(--fin-expense-bg)] text-[var(--fin-expense)] flex items-center justify-center shrink-0">
        <span class="material-symbols-outlined text-[19px]">warning</span>
      </div>
      <div class="min-w-0">
        <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--fin-expense)]">Danger Zone</h3>
        <p class="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">Permanently delete your account, transactions, budgets, and loan agreements. This action cannot be undone.</p>
      </div>
    </div>
    <button data-stitch-event="deleteAccount" type="button" class="w-full h-[48px] bg-[var(--fin-expense-bg)] border border-rose-500/40 text-[var(--fin-expense)] rounded-2xl font-bold text-xs flex items-center justify-center gap-2 active:scale-[0.98] transition-all">
      <span class="material-symbols-outlined text-[18px]">delete_forever</span>
      <span>Delete Account Permanently</span>
    </button>
  </section>
</main>
</body></html>`;
