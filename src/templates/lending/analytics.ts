export const lendingAnalytics = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" name="viewport"/>
<title>XpenseTracker - Lending &amp; Borrowing Reports</title>
<script src="https://cdn.tailwindcss.com?plugins=container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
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
        "on-surface": "var(--text-primary, #0f172a)",
        "on-surface-variant": "var(--text-secondary, #475569)",
        "outline": "var(--text-muted, #64748b)",
        "outline-variant": "var(--outline-variant, #cbd5e1)",
        "primary": "var(--action-primary, #4f46e5)",
        "on-primary": "var(--action-primary-text, #ffffff)",
        "primary-container": "var(--primary-container, #e0e7ff)",
        "on-primary-container": "var(--on-primary-container, #312e81)"
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"]
      }
    }
  }
}
</script>
<style>
  /* Self-sufficient critical layout rules so Lending Reports never renders blank even before Tailwind JIT or offline */
  html, body {
    margin: 0;
    min-height: 100dvh;
    background-color: var(--bg-canvas, #f8fafc);
    color: var(--text-primary, #0f172a);
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }
  .tabular-nums { font-variant-numeric: tabular-nums; }
  .lr-card {
    background: var(--surface-card, #ffffff);
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.22));
    border-radius: 22px;
    padding: 18px;
    box-shadow: var(--shadow-soft, 0 6px 20px -10px rgba(15, 23, 42, 0.08));
  }
  .lr-subcard {
    background: var(--surface-container-low, rgba(148, 163, 184, 0.08));
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.18));
    border-radius: 16px;
    padding: 13px;
  }
  /* Fixed, stable chart container dimensions prevent layout shift (CLS = 0) */
  .lr-chart-stage {
    position: relative;
    height: 172px;
    min-height: 172px;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    align-items: end;
    gap: 10px;
    padding: 16px 8px 4px;
    border-radius: 16px;
    background: var(--surface-container-low, rgba(148, 163, 184, 0.08));
    border: 1px solid var(--border-subtle, rgba(148, 163, 184, 0.16));
  }
  .lr-bar-col {
    height: 146px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
    cursor: pointer;
  }
  .lr-bar-pair {
    width: 100%;
    height: 118px;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 4px;
  }
  .lr-bar {
    width: 10px;
    min-height: 4px;
    border-radius: 999px 999px 3px 3px;
    transition: height 180ms cubic-bezier(0.2, 0, 0, 1), opacity 140ms ease;
  }
  @media (min-width: 640px) {
    .lr-bar { width: 14px; }
  }
</style>
</head>
<body class="bg-background text-on-surface pb-24 pt-16 antialiased">
<!-- Sticky TopAppBar -->
<header class="fixed top-0 left-0 w-full z-50 px-4 h-16 backdrop-blur-md border-b flex items-center" style="background: var(--header-bg, rgba(255,255,255,0.88)); border-color: var(--border-subtle, rgba(148,163,184,0.22));">
  <div class="w-full max-w-xl md:max-w-4xl mx-auto flex justify-between items-center gap-2">
    <button type="button" data-stitch-route="lendingDashboard" aria-label="Back to Lending Hub" class="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center active:scale-95 transition-transform" style="color: var(--text-primary);">
      <span class="material-symbols-outlined text-[22px]">arrow_back</span>
    </button>
    <h1 class="text-[16px] font-bold tracking-tight truncate flex-1 text-center" style="color: var(--text-primary);">Lending &amp; Borrowing Reports</h1>
    <button type="button" data-stitch-route="lendingAgreements" aria-label="All Records" class="w-10 h-10 -mr-1.5 rounded-full flex items-center justify-center active:scale-95 transition-transform" style="color: var(--action-primary);">
      <span class="material-symbols-outlined text-[21px]">receipt_long</span>
    </button>
  </div>
</header>

<main class="w-full max-w-xl md:max-w-4xl mx-auto px-4 py-4 flex flex-col gap-4">
  <!-- Accounting Standard Note -->
  <div class="lr-subcard flex items-start gap-3">
    <span class="material-symbols-outlined text-[20px] mt-0.5 shrink-0" style="color: var(--action-primary);">account_balance</span>
    <p class="text-[11px] leading-relaxed m-0" style="color: var(--text-secondary);">
      <strong style="color: var(--text-primary);">Accounting Standard:</strong> Principal lent or borrowed is tracked as receivables and payables so it never distorts your daily spending budget. Interest and fees are itemized below.
    </p>
  </div>

  <!-- 1. Net Position & Exposure Split -->
  <section class="lr-card flex flex-col gap-4" style="min-height: 212px;">
    <div class="flex items-center justify-between gap-2 flex-wrap">
      <div>
        <span class="text-[10px] font-bold uppercase tracking-wider" style="color: var(--text-muted);">Net Lending Position</span>
        <h2 id="stat-net-position" class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums mt-0.5" style="color: var(--text-primary);">KSh 0</h2>
      </div>
      <span id="stat-this-month-pill" class="text-[11px] font-bold px-2.5 py-1 rounded-full tabular-nums" style="background: var(--primary-container); color: var(--on-primary-container);">This Month: +KSh 0 in</span>
    </div>

    <!-- Stable Exposure Split Bar -->
    <div class="space-y-1.5">
      <div class="flex justify-between text-[11px] font-semibold tabular-nums" style="color: var(--text-secondary);">
        <span id="label-receivables-share">Receivables 50%</span>
        <span id="label-payables-share">Payables 50%</span>
      </div>
      <div class="w-full h-2.5 rounded-full overflow-hidden flex" style="background: var(--surface-container);">
        <div id="bar-receivables-share" class="h-full transition-all duration-300" style="width: 50%; background: var(--fin-income, #16a34a);"></div>
        <div id="bar-payables-share" class="h-full transition-all duration-300" style="width: 50%; background: var(--fin-expense, #dc2626);"></div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-3">
      <div class="p-3 rounded-2xl flex flex-col justify-between" style="background: var(--fin-income-bg, rgba(16,185,129,0.12)); border: 1px solid rgba(16,185,129,0.24); min-height: 86px;">
        <span class="text-[10px] font-bold uppercase tracking-wider" style="color: var(--fin-income, #16a34a);">Receivables (Lent)</span>
        <h3 id="stat-report-lent-rem" class="text-base sm:text-lg font-extrabold tabular-nums mt-1" style="color: var(--text-primary);">KSh 0</h3>
        <span id="stat-report-lent-tot" class="text-[10px] font-semibold tabular-nums mt-0.5" style="color: var(--fin-income, #16a34a);">Total Lent: KSh 0</span>
      </div>

      <div class="p-3 rounded-2xl flex flex-col justify-between" style="background: var(--fin-expense-bg, rgba(239,68,68,0.12)); border: 1px solid rgba(239,68,68,0.24); min-height: 86px;">
        <span class="text-[10px] font-bold uppercase tracking-wider" style="color: var(--fin-expense, #dc2626);">Payables (I Owe)</span>
        <h3 id="stat-report-borrow-rem" class="text-base sm:text-lg font-extrabold tabular-nums mt-1" style="color: var(--text-primary);">KSh 0</h3>
        <span id="stat-report-borrow-tot" class="text-[10px] font-semibold tabular-nums mt-0.5" style="color: var(--fin-expense, #dc2626);">Total Borrowed: KSh 0</span>
      </div>
    </div>
  </section>

  <!-- 2. 6-Month Cash-Flow Movement Chart (Fixed Height = Zero Layout Shift) -->
  <section class="lr-card flex flex-col gap-3" style="min-height: 256px;">
    <div class="flex items-start justify-between gap-2 flex-wrap">
      <div>
        <h2 class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-secondary);">6-Month Principal &amp; Repayment Flow</h2>
        <p id="chart-selected-detail" class="text-[11px] mt-0.5 tabular-nums" style="color: var(--text-muted);">Tap any month to inspect principal vs repayments</p>
      </div>
      <div class="flex items-center gap-3 text-[10px] font-bold">
        <span class="inline-flex items-center gap-1" style="color: var(--text-secondary);">
          <span class="w-2.5 h-2.5 rounded-sm inline-block" style="background: var(--action-primary, #6366f1);"></span>Principal
        </span>
        <span class="inline-flex items-center gap-1" style="color: var(--text-secondary);">
          <span class="w-2.5 h-2.5 rounded-sm inline-block" style="background: var(--fin-income, #16a34a);"></span>Repayments
        </span>
      </div>
    </div>

    <div id="lending-chart-stage" class="lr-chart-stage">
      <!-- Stable-dimension initial skeleton columns (replaced in-place with zero height shift) -->
      <div class="lr-bar-col"><div class="lr-bar-pair"><div class="lr-bar xp-skel" style="height:38%"></div><div class="lr-bar xp-skel" style="height:24%"></div></div><span class="text-[10px] font-semibold" style="color:var(--text-muted)">—</span></div>
      <div class="lr-bar-col"><div class="lr-bar-pair"><div class="lr-bar xp-skel" style="height:52%"></div><div class="lr-bar xp-skel" style="height:36%"></div></div><span class="text-[10px] font-semibold" style="color:var(--text-muted)">—</span></div>
      <div class="lr-bar-col"><div class="lr-bar-pair"><div class="lr-bar xp-skel" style="height:44%"></div><div class="lr-bar xp-skel" style="height:30%"></div></div><span class="text-[10px] font-semibold" style="color:var(--text-muted)">—</span></div>
      <div class="lr-bar-col"><div class="lr-bar-pair"><div class="lr-bar xp-skel" style="height:64%"></div><div class="lr-bar xp-skel" style="height:48%"></div></div><span class="text-[10px] font-semibold" style="color:var(--text-muted)">—</span></div>
      <div class="lr-bar-col"><div class="lr-bar-pair"><div class="lr-bar xp-skel" style="height:40%"></div><div class="lr-bar xp-skel" style="height:56%"></div></div><span class="text-[10px] font-semibold" style="color:var(--text-muted)">—</span></div>
      <div class="lr-bar-col"><div class="lr-bar-pair"><div class="lr-bar xp-skel" style="height:70%"></div><div class="lr-bar xp-skel" style="height:50%"></div></div><span class="text-[10px] font-semibold" style="color:var(--text-muted)">—</span></div>
    </div>
  </section>

  <!-- 3. Two-Column Responsive Grid: Collection Rates + Interest/Penalties & Portfolio Health -->
  <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
    <!-- Collection & Repayment Progress + Casual vs Institutional -->
    <section class="lr-card flex flex-col justify-between gap-4">
      <div class="space-y-3">
        <h2 class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-secondary);">Recovery &amp; Repayment Fulfillment</h2>

        <div class="space-y-1.5">
          <div class="flex justify-between text-xs tabular-nums">
            <span class="font-semibold" style="color: var(--text-secondary);">Money Lent Recovered</span>
            <span id="stat-lent-recovery-pct" class="font-bold" style="color: var(--fin-income, #16a34a);">0%</span>
          </div>
          <div class="w-full h-2 rounded-full overflow-hidden" style="background: var(--surface-container);">
            <div id="bar-lent-recovery" class="h-full rounded-full transition-all duration-300" style="width: 0%; background: var(--fin-income, #16a34a);"></div>
          </div>
          <p id="stat-lent-recovery-sub" class="text-[10px] tabular-nums m-0" style="color: var(--text-muted);">KSh 0 collected of KSh 0</p>
        </div>

        <div class="space-y-1.5 pt-1">
          <div class="flex justify-between text-xs tabular-nums">
            <span class="font-semibold" style="color: var(--text-secondary);">Money Borrowed Repaid</span>
            <span id="stat-borrow-repaid-pct" class="font-bold" style="color: var(--action-primary);">0%</span>
          </div>
          <div class="w-full h-2 rounded-full overflow-hidden" style="background: var(--surface-container);">
            <div id="bar-borrow-repaid" class="h-full rounded-full transition-all duration-300" style="width: 0%; background: var(--action-primary);"></div>
          </div>
          <p id="stat-borrow-repaid-sub" class="text-[10px] tabular-nums m-0" style="color: var(--text-muted);">KSh 0 repaid of KSh 0</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2.5 pt-3 border-t" style="border-color: var(--border-subtle);">
        <div class="lr-subcard">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold uppercase" style="color: var(--text-muted);">Casual Peer</span>
            <span id="stat-casual-active" class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums" style="background: var(--surface-container); color: var(--text-primary);">0</span>
          </div>
          <p id="stat-casual-lent" class="text-xs font-bold tabular-nums mt-1.5 mb-0" style="color: var(--fin-income, #16a34a);">Lent: KSh 0</p>
          <p id="stat-casual-borrow" class="text-[11px] font-semibold tabular-nums mt-0.5 mb-0" style="color: var(--fin-expense, #dc2626);">Owe: KSh 0</p>
        </div>

        <div class="lr-subcard">
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-bold uppercase" style="color: var(--text-muted);">Institutional</span>
            <span id="stat-formal-active" class="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums" style="background: var(--primary-container); color: var(--on-primary-container);">0</span>
          </div>
          <p id="stat-formal-lent" class="text-xs font-bold tabular-nums mt-1.5 mb-0" style="color: var(--fin-income, #16a34a);">Lent: KSh 0</p>
          <p id="stat-formal-borrow" class="text-[11px] font-semibold tabular-nums mt-0.5 mb-0" style="color: var(--fin-expense, #dc2626);">Owe: KSh 0</p>
        </div>
      </div>
    </section>

    <div class="flex flex-col gap-4">
      <!-- Interest & Late Penalties Ledger -->
      <section class="lr-card flex flex-col gap-3">
        <h2 class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-secondary);">Interest &amp; Penalty Yield</h2>

        <div class="grid grid-cols-2 gap-2.5">
          <div class="lr-subcard flex flex-col">
            <span class="text-[10px] uppercase font-semibold" style="color: var(--text-muted);">Interest Earned</span>
            <h3 id="stat-interest-received" class="text-sm font-extrabold tabular-nums mt-1" style="color: var(--fin-income, #16a34a);">+KSh 0</h3>
            <span id="stat-penalties-received" class="text-[10px] tabular-nums mt-0.5" style="color: var(--text-muted);">Penalties: +KSh 0</span>
          </div>

          <div class="lr-subcard flex flex-col">
            <span class="text-[10px] uppercase font-semibold" style="color: var(--text-muted);">Interest Paid</span>
            <h3 id="stat-interest-paid" class="text-sm font-extrabold tabular-nums mt-1" style="color: var(--fin-expense, #dc2626);">-KSh 0</h3>
            <span id="stat-penalties-paid" class="text-[10px] tabular-nums mt-0.5" style="color: var(--text-muted);">Penalties: -KSh 0</span>
          </div>
        </div>
      </section>

      <!-- Portfolio Health & Direct Drill-Down -->
      <section class="lr-card flex flex-col gap-2.5 flex-1 justify-between">
        <h2 class="text-xs font-bold uppercase tracking-wider" style="color: var(--text-secondary);">Portfolio Health</h2>

        <div class="divide-y" style="border-color: var(--border-subtle);">
          <button type="button" data-stitch-route="lendingAgreements" class="w-full flex items-center justify-between py-2.5 text-xs active:opacity-75">
            <span style="color: var(--text-secondary);">Active Agreements</span>
            <span id="stat-active-count" class="font-extrabold tabular-nums" style="color: var(--text-primary);">0</span>
          </button>

          <button type="button" data-stitch-route="lendingAgreements" class="w-full flex items-center justify-between py-2.5 text-xs active:opacity-75">
            <span style="color: var(--text-secondary);">Settled Agreements</span>
            <span id="stat-settled-count" class="font-extrabold tabular-nums" style="color: var(--fin-income, #16a34a);">0</span>
          </button>

          <button type="button" data-stitch-route="lendingAgreements" data-filter="overdue" class="w-full flex items-center justify-between py-2.5 text-xs active:opacity-75">
            <span style="color: var(--text-secondary);">Overdue Obligations</span>
            <span id="stat-overdue-count" class="font-extrabold tabular-nums" style="color: var(--fin-expense, #dc2626);">0</span>
          </button>
        </div>
      </section>
    </div>
  </div>
</main>
</body></html>`
