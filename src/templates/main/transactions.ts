export const transactions = `<!DOCTYPE html>

<html class="light" lang="en"><head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>XpenseTracker - Transactions</title>
<script src="https://cdn.tailwindcss.com?plugins=forms,container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
          darkMode: "class",
          theme: {
            extend: {
              "colors": {
                      "outline": "#767683",
                      "surface-container-high": "#e8e8e8",
                      "on-tertiary": "#ffffff",
                      "tertiary-fixed-dim": "#ffb3b1",
                      "tertiary-container": "#610f16",
                      "on-secondary-fixed": "#002204",
                      "secondary": "#1b6d24",
                      "tertiary": "#400007",
                      "outline-variant": "#c6c5d4",
                      "on-error-container": "#93000a",
                      "on-tertiary-container": "#e87575",
                      "on-background": "#1a1c1c",
                      "on-secondary-fixed-variant": "#005312",
                      "primary": "#000666",
                      "error-container": "#ffdad6",
                      "surface-dim": "#dadada",
                      "secondary-fixed-dim": "#88d982",
                      "on-error": "#ffffff",
                      "surface-container-highest": "#e2e2e2",
                      "primary-fixed": "#e0e0ff",
                      "surface-variant": "#e2e2e2",
                      "surface": "#f9f9f9",
                      "primary-fixed-dim": "#bdc2ff",
                      "inverse-on-surface": "#f1f1f1",
                      "error": "#ba1a1a",
                      "on-primary-fixed": "#000767",
                      "on-primary-container": "#8690ee",
                      "background": "#f9f9f9",
                      "on-secondary-container": "#217128",
                      "surface-container-lowest": "#ffffff",
                      "primary-container": "#1a237e",
                      "surface-container": "#eeeeee",
                      "on-tertiary-fixed-variant": "#80272b",
                      "on-surface": "#1a1c1c",
                      "tertiary-fixed": "#ffdad8",
                      "inverse-surface": "#2f3131",
                      "on-surface-variant": "#454652",
                      "surface-tint": "#4c56af",
                      "secondary-container": "#a0f399",
                      "on-tertiary-fixed": "#410007",
                      "surface-bright": "#f9f9f9",
                      "on-primary": "#ffffff",
                      "surface-container-low": "#f3f3f3",
                      "inverse-primary": "#bdc2ff",
                      "on-secondary": "#ffffff",
                      "secondary-fixed": "#a3f69c",
                      "on-primary-fixed-variant": "#343d96"
              },
              "borderRadius": {
                      "DEFAULT": "0.25rem",
                      "lg": "0.5rem",
                      "xl": "0.75rem",
                      "full": "9999px"
              },
              "spacing": {
                      "card-padding": "16px",
                      "container-margin": "20px",
                      "base": "8px",
                      "touch-target-min": "48px",
                      "gutter": "16px"
              },
              "fontFamily": {
                      "label-sm": [
                              "Inter"
                      ],
                      "body-base": [
                              "Inter"
                      ],
                      "display-lg": [
                              "Inter"
                      ],
                      "headline-md": [
                              "Inter"
                      ],
                      "title-lg": [
                              "Inter"
                      ]
              },
              "fontSize": {
                      "label-sm": [
                              "12px",
                              {
                                      "lineHeight": "16px",
                                      "letterSpacing": "0.05em",
                                      "fontWeight": "500"
                              }
                      ],
                      "body-base": [
                              "16px",
                              {
                                      "lineHeight": "24px",
                                      "fontWeight": "400"
                              }
                      ],
                      "display-lg": [
                              "40px",
                              {
                                      "lineHeight": "48px",
                                      "letterSpacing": "-0.02em",
                                      "fontWeight": "800"
                              }
                      ],
                      "headline-md": [
                              "24px",
                              {
                                      "lineHeight": "32px",
                                      "fontWeight": "700"
                              }
                      ],
                      "title-lg": [
                              "20px",
                              {
                                      "lineHeight": "28px",
                                      "fontWeight": "600"
                              }
                      ]
              }
      },
          },
        }
      </script>
<style>
    body {
      min-height: 100dvh;
    }
    .tabular-nums { font-variant-numeric: tabular-nums; }
  </style>
</head>
<body class="bg-background text-on-background pb-24 pt-16">
<!-- TopAppBar -->
<header class="fixed top-0 left-0 w-full z-50 px-5 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 shadow-sm transition-all duration-200 flex items-center">
<div class="w-full max-w-xl md:max-w-4xl lg:max-w-5xl mx-auto flex justify-between items-center">
<div class="flex items-center gap-2.5">
<h1 class="text-xl font-bold text-[var(--text-primary)] font-['Inter'] tracking-tight">Transactions</h1>
<span id="tx-count-pill" class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)] tabular-nums">0</span>
</div>
<div role="button" tabindex="0" onclick="window.__stitchPost({type:'navigate',route:'profile'})" aria-label="Open profile" class="w-9 h-9 rounded-full overflow-hidden bg-surface-variant flex items-center justify-center cursor-pointer active:scale-95 transition-transform border border-outline-variant/40">
<img alt="User profile photo" class="w-full h-full object-cover" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"/>
</div>
</div>
</header>

<main class="w-full max-w-xl md:max-w-4xl lg:max-w-5xl mx-auto px-4 sm:px-5 pt-4 pb-6 flex flex-col gap-4">
<!-- Compact Filtered Summary Strip -->
<section id="tx-summary-strip" class="theme-card bg-surface-container-lowest rounded-[22px] p-3.5 border border-outline-variant shadow-sm grid grid-cols-3 gap-2 text-center">
<div class="rounded-xl bg-surface-container-low px-2 py-2">
<p class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Inflow</p>
<p id="tx-sum-income" class="mt-0.5 text-xs sm:text-sm font-extrabold tabular-nums truncate" style="color:var(--fin-income)">KSh 0</p>
</div>
<div class="rounded-xl bg-surface-container-low px-2 py-2">
<p class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Outflow</p>
<p id="tx-sum-expense" class="mt-0.5 text-xs sm:text-sm font-extrabold text-on-surface tabular-nums truncate">KSh 0</p>
</div>
<div class="rounded-xl bg-surface-container-low px-2 py-2">
<p class="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Net</p>
<p id="tx-sum-net" class="mt-0.5 text-xs sm:text-sm font-extrabold text-on-surface tabular-nums truncate">KSh 0</p>
</div>
</section>

<!-- Search + Filter Controls Card -->
<section class="theme-card bg-surface-container-lowest rounded-[22px] p-3.5 border border-outline-variant/70 shadow-sm space-y-3">
<!-- Search & Date Filter Row -->
<div class="flex items-center gap-2">
<div class="relative flex-1 min-w-0">
<span class="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px] pointer-events-none" data-icon="search">search</span>
<input id="tx-search-input" class="w-full h-11 pl-10 pr-9 bg-surface-container-low border border-outline-variant/70 rounded-2xl text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all" placeholder="Search notes or categories..." type="text" autocomplete="off"/>
<button type="button" id="clear-search-btn" aria-label="Clear search" class="hidden no-min-touch absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center active:scale-90 transition-transform">
<span class="material-symbols-outlined text-[16px]">close</span>
</button>
</div>
<button type="button" id="date-filter-btn" aria-label="Filter by date" class="h-11 px-3 rounded-2xl bg-surface-container hover:bg-surface-container-high text-on-surface border border-outline-variant/60 flex items-center justify-center gap-1.5 shrink-0 active:scale-95 transition-all">
<span class="material-symbols-outlined text-[20px] text-primary">calendar_month</span>
<span id="date-filter-label" class="hidden text-xs font-bold whitespace-nowrap"></span>
</button>
<button type="button" id="clear-date-btn" aria-label="Clear date filter" class="hidden w-10 h-11 rounded-2xl bg-surface-container text-on-surface-variant border border-outline-variant/60 flex items-center justify-center shrink-0 active:scale-90 transition-transform">
<span class="material-symbols-outlined text-[18px]">close</span>
</button>
</div>

<!-- Type Segmented Control -->
<div class="grid grid-cols-3 p-1 bg-surface-container rounded-full" role="tablist" aria-label="Filter by transaction type">
<button type="button" role="tab" aria-selected="true" data-type-filter="All" class="tx-type-tab no-min-touch py-2 rounded-full text-xs font-bold transition-all bg-primary text-on-primary shadow-sm">All</button>
<button type="button" role="tab" aria-selected="false" data-type-filter="Expenses" class="tx-type-tab no-min-touch py-2 rounded-full text-xs font-bold transition-all text-on-surface-variant">Expenses</button>
<button type="button" role="tab" aria-selected="false" data-type-filter="Income" class="tx-type-tab no-min-touch py-2 rounded-full text-xs font-bold transition-all text-on-surface-variant">Income</button>
</div>

<!-- Category Filter Chips -->
<div class="flex items-center overflow-x-auto gap-2 no-scrollbar scroll-smooth" id="filter-chips-container" data-no-page-swipe="true"></div>
</section>

<!-- Transactions List -->
<div class="space-y-5" id="transactions-list-container">
  <div class="space-y-2.5">
    <div class="xp-skel xp-skel-row" style="height: 64px;"></div>
    <div class="xp-skel xp-skel-row" style="height: 64px;"></div>
    <div class="xp-skel xp-skel-row" style="height: 64px;"></div>
  </div>
</div>
</main>
<!-- BottomNavBar from JSON -->
<nav class="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 pb-5 pt-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg rounded-t-2xl shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
<a data-stitch-route="dashboard" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="home">home</span>
<span class="font-['Inter'] text-[10px] font-medium">Home</span>
</a>
<a data-stitch-route="analytics" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="analytics">analytics</span>
<span class="font-['Inter'] text-[10px] font-medium">Analytics</span>
</a>
<a data-stitch-route="addExpense" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="add">add</span>
<span class="font-['Inter'] text-[10px] font-medium">Add</span>
</a>
<a data-stitch-route="transactions" class="flex flex-col items-center justify-center bg-indigo-50 dark:bg-indigo-900/30 text-indigo-900 dark:text-indigo-100 rounded-2xl px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="history" style="font-variation-settings: 'FILL' 1;">history</span>
<span class="font-['Inter'] text-[10px] font-medium">History</span>
</a>
<a data-stitch-route="profile" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="person">person</span>
<span class="font-['Inter'] text-[10px] font-medium">Profile</span>
</a>
</nav>
<style>
        /* Utility to hide scrollbar but keep functionality for chips */
        .no-scrollbar::-webkit-scrollbar {
            display: none;
        }
        .no-scrollbar {
            -ms-overflow-style: none;
            scrollbar-width: none;
        }
    </style>
</body></html>`;
