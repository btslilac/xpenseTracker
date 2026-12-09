export const addExpense = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>XpenseTracker - Add Expense</title>
<script src="https://cdn.tailwindcss.com?plugins=container-queries"></script>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet"/>
<link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&amp;display=swap" rel="stylesheet"/>
<script id="tailwind-config">
        tailwind.config = {
          darkMode: "class",
          theme: {
            extend: {
              "colors": {
                      "tertiary-container": "var(--tertiary-container, #610f16)",
                      "on-tertiary-fixed": "var(--on-tertiary-fixed, #410007)",
                      "on-primary-fixed-variant": "var(--on-primary-fixed-variant, #343d96)",
                      "surface-container-highest": "var(--surface-container-highest, #e2e2e2)",
                      "secondary-fixed": "var(--secondary-fixed, #a3f69c)",
                      "primary-fixed-dim": "var(--primary-fixed-dim, #bdc2ff)",
                      "primary-fixed": "var(--primary-fixed, #e0e0ff)",
                      "surface": "var(--surface, #f9f9f9)",
                      "secondary-container": "var(--secondary-container, #a0f399)",
                      "primary": "var(--primary, #000666)",
                      "tertiary-fixed-dim": "var(--tertiary-fixed-dim, #ffb3b1)",
                      "on-background": "var(--on-background, #1a1c1c)",
                      "error-container": "var(--error-container, #ffdad6)",
                      "surface-container": "var(--surface-container, #eeeeee)",
                      "on-error": "var(--on-error, #ffffff)",
                      "on-primary-container": "var(--on-primary-container, #8690ee)",
                      "surface-dim": "var(--surface-dim, #dadada)",
                      "surface-bright": "var(--surface-bright, #f9f9f9)",
                      "on-secondary": "var(--on-secondary, #ffffff)",
                      "error": "var(--error, #ba1a1a)",
                      "primary-container": "var(--primary-container, #1a237e)",
                      "on-surface": "var(--on-surface, #1a1c1c)",
                      "surface-container-low": "var(--surface-container-low, #f3f3f3)",
                      "background": "var(--background, #f9f9f9)",
                      "surface-container-high": "var(--surface-container-high, #e8e8e8)",
                      "on-secondary-container": "var(--on-secondary-container, #217128)",
                      "inverse-primary": "var(--inverse-primary, #bdc2ff)",
                      "on-error-container": "var(--on-error-container, #93000a)",
                      "surface-variant": "var(--surface-variant, #e2e2e2)",
                      "on-primary-fixed": "var(--on-primary-fixed, #000767)",
                      "tertiary": "var(--tertiary, #400007)",
                      "secondary-fixed-dim": "var(--secondary-fixed-dim, #88d982)",
                      "outline-variant": "var(--outline-variant, #c6c5d4)",
                      "inverse-surface": "var(--inverse-surface, #2f3131)",
                      "tertiary-fixed": "var(--tertiary-fixed, #ffdad8)",
                      "on-secondary-fixed": "var(--on-secondary-fixed, #002204)",
                      "outline": "var(--outline, #767683)",
                      "surface-container-lowest": "var(--surface-container-lowest, #ffffff)",
                      "on-tertiary-container": "var(--on-tertiary-container, #e87575)",
                      "on-primary": "var(--on-primary, #ffffff)",
                      "on-secondary-fixed-variant": "var(--on-secondary-fixed-variant, #005312)",
                      "inverse-on-surface": "var(--inverse-on-surface, #f1f1f1)",
                      "secondary": "var(--secondary, #1b6d24)",
                      "on-tertiary-fixed-variant": "var(--on-tertiary-fixed-variant, #80272b)",
                      "on-tertiary": "var(--on-tertiary, #ffffff)",
                      "on-surface-variant": "var(--on-surface-variant, #454652)",
                      "surface-tint": "var(--surface-tint, #4c56af)"
              },
              "borderRadius": {
                      "DEFAULT": "0.25rem",
                      "lg": "0.5rem",
                      "xl": "0.75rem",
                      "full": "9999px"
              },
              "spacing": {
                      "touch-target-min": "48px",
                      "card-padding": "16px",
                      "gutter": "16px",
                      "container-margin": "20px",
                      "base": "8px"
              },
              "fontFamily": {
                      "label-sm": [
                              "Inter"
                      ],
                      "title-lg": [
                              "Inter"
                      ],
                      "headline-md": [
                              "Inter"
                      ],
                      "display-lg": [
                              "Inter"
                      ],
                      "body-base": [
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
                      "title-lg": [
                              "20px",
                              {
                                      "lineHeight": "28px",
                                      "fontWeight": "600"
                              }
                      ],
                      "headline-md": [
                              "24px",
                              {
                                      "lineHeight": "32px",
                                      "fontWeight": "700"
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
                      "body-base": [
                              "16px",
                              {
                                      "lineHeight": "24px",
                                      "fontWeight": "400"
                              }
                      ]
              }
      },
          },
        }
      </script>
<style>
    :root {
      color-scheme: light;
      --background: #f9f9f9;
      --surface: #f9f9f9;
      --surface-container-lowest: #ffffff;
      --surface-container-low: #f3f3f3;
      --surface-container: #eeeeee;
      --surface-container-high: #e8e8e8;
      --surface-container-highest: #e2e2e2;
      --surface-variant: #e2e2e2;
      --on-background: #1a1c1c;
      --on-surface: #1a1c1c;
      --on-surface-variant: #454652;
      --text-primary: #1a1c1c;
      --text-secondary: #454652;
      --primary: #000666;
      --on-primary: #ffffff;
      --primary-container: #1a237e;
      --on-primary-container: #8690ee;
      --outline: #767683;
      --outline-variant: #c6c5d4;
      --border-subtle: rgba(198, 197, 212, 0.55);
    }

    html.dark,
    [data-theme="dark"] {
      color-scheme: dark;
      --background: #10131a;
      --surface: #10131a;
      --surface-container-lowest: #171b24;
      --surface-container-low: #141821;
      --surface-container: #1f2430;
      --surface-container-high: #262c3a;
      --surface-container-highest: #2e3546;
      --surface-variant: #232936;
      --on-background: #f1f5f9;
      --on-surface: #f1f5f9;
      --on-surface-variant: #94a3b8;
      --text-primary: #f1f5f9;
      --text-secondary: #94a3b8;
      --primary: #8fb8ff;
      --on-primary: #0b162c;
      --primary-container: #1a237e;
      --on-primary-container: #8690ee;
      --outline: #64748b;
      --outline-variant: #2a3140;
      --border-subtle: #2a3140;
    }

    body {
      min-height: 100dvh;
    }
    .tabular-nums { font-variant-numeric: tabular-nums; }
    .no-scrollbar::-webkit-scrollbar { display: none; }
    .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

    input.xp-inline-input,
    input.xp-inline-input:focus,
    #amount-input,
    #amount-input:focus,
    #note-input,
    #note-input:focus {
      background-color: transparent !important;
      border: none !important;
      outline: none !important;
      box-shadow: none !important;
      -webkit-appearance: none;
      appearance: none;
      color: var(--on-surface);
    }

    input.xp-inline-input::placeholder {
      color: var(--outline);
      opacity: 0.65;
    }
  </style>
</head>
<body class="bg-background text-on-background min-h-screen pb-24 pt-16">
<!-- TopAppBar -->
<header class="fixed top-0 left-0 w-full z-50 px-5 h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 shadow-sm transition-all duration-200 flex items-center">
<div class="w-full max-w-xl md:max-w-3xl mx-auto flex justify-between items-center">
<div class="flex items-center gap-2.5">
<h1 id="add-page-title" class="text-xl font-bold text-[var(--text-primary)] font-['Inter'] tracking-tight">Add Expense</h1>
<span id="add-type-pill" class="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--primary-container)] text-[var(--on-primary-container)]">Expense</span>
</div>

<div role="button" tabindex="0" onclick="window.__stitchPost && window.__stitchPost({type:'navigate',route:'profile'})" aria-label="Open profile" class="w-9 h-9 rounded-full overflow-hidden bg-surface-variant flex items-center justify-center cursor-pointer active:scale-95 transition-transform border border-outline-variant/40">
<img alt="User profile photo" class="w-full h-full object-cover" src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&amp;accessories=shades&amp;top=shortHair"/>
</div>
</div>
</header>

<!-- Main Canvas -->
<main class="w-full max-w-xl md:max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-6 space-y-5">
<!-- Hero Amount & Type Card -->
<section class="theme-card bg-surface-container-lowest rounded-[24px] p-5 sm:p-6 border border-outline-variant/70 shadow-sm space-y-5">
<!-- Transaction Type Segmented Control -->
<div class="grid grid-cols-2 p-1 bg-surface-container rounded-full border border-outline-variant/50" role="tablist" aria-label="Transaction type">
<button type="button" role="tab" aria-selected="true" data-tx-type="expense" class="tx-type-btn flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-bold transition-all active:scale-[0.98] bg-surface-container-lowest text-on-surface shadow-sm">
<span class="material-symbols-outlined text-[16px]">north_east</span>
<span>Expense</span>
</button>
<button type="button" role="tab" aria-selected="false" data-tx-type="income" class="tx-type-btn flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-bold transition-all active:scale-[0.98] text-on-surface-variant">
<span class="material-symbols-outlined text-[16px]">south_west</span>
<span>Income</span>
</button>
</div>

<!-- Amount Input Block -->
<div class="text-center pt-1 pb-1">
<label for="amount-input" class="block text-[11px] font-bold uppercase tracking-[0.14em] text-on-surface-variant mb-3">Enter Amount</label>
<div class="inline-flex items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-surface-container-low border border-outline-variant focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all max-w-full">
<span class="px-2.5 py-1 rounded-lg bg-surface-container text-on-surface-variant text-xs font-extrabold tracking-wide shrink-0">KSh</span>
<input autofocus="" class="xp-inline-input tabular-nums font-extrabold tracking-tight text-on-surface bg-transparent border-none p-0 text-center focus:ring-0 w-full max-w-[min(54vw,240px)] placeholder:text-outline/50" style="font-size:clamp(30px,8.5vw,42px);line-height:1.15" id="amount-input" placeholder="0" type="text" inputmode="decimal" autocomplete="off" aria-label="Amount in Kenya shillings"/>
<button type="button" id="clear-amount-btn" aria-label="Clear amount" class="hidden w-7 h-7 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0 active:scale-90 transition-transform">
<span class="material-symbols-outlined text-[16px]">close</span>
</button>
</div>
</div>

<!-- Quick Amount Chips -->
<div class="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar pt-1" data-no-page-swipe="true">
<button type="button" data-quick-amount="100" class="no-min-touch whitespace-nowrap px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-xs font-bold text-on-surface-variant active:scale-95 transition-transform">+100</button>
<button type="button" data-quick-amount="500" class="no-min-touch whitespace-nowrap px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-xs font-bold text-on-surface-variant active:scale-95 transition-transform">+500</button>
<button type="button" data-quick-amount="1000" class="no-min-touch whitespace-nowrap px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-xs font-bold text-on-surface-variant active:scale-95 transition-transform">+1,000</button>
<button type="button" data-quick-amount="5000" class="no-min-touch whitespace-nowrap px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline-variant/50 text-xs font-bold text-on-surface-variant active:scale-95 transition-transform">+5,000</button>
</div>
</section>

<!-- Category Selection Card -->
<section class="theme-card bg-surface-container-lowest rounded-[24px] p-5 border border-outline-variant/70 shadow-sm space-y-3.5">
<div class="flex items-center justify-between gap-2">
<h2 class="text-sm font-bold text-on-surface tracking-tight">Category</h2>
<span id="selected-category-badge" class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant truncate max-w-[55%]">Food &amp; Dining</span>
</div>
<div id="recent-categories" class="hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5" data-no-page-swipe="true"></div>
<div class="hidden relative">
<span class="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-outline text-[19px]">search</span>
<input id="category-search" type="text" autocomplete="off" placeholder="Search categories..." aria-label="Search categories" class="w-full h-11 pl-10 pr-4 bg-surface-container-low border border-outline-variant/70 rounded-2xl text-sm text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all"/>
</div>
<div id="expense-category-grid" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5 auto-rows-fr">
<!-- Populated dynamically by actionScreens.ts -->
</div>
</section>

<!-- Details Grouped Card -->
<section class="theme-card bg-surface-container-lowest rounded-[24px] border border-outline-variant shadow-sm overflow-hidden">
<!-- Date Row -->
<button type="button" id="date-trigger" class="w-full flex items-center justify-between gap-3 px-5 py-4 text-left hover:bg-surface-container-low active:bg-surface-container-low transition-colors border-b border-[var(--border-subtle)]">
<div class="flex items-center gap-3.5 min-w-0">
<div class="w-10 h-10 rounded-xl bg-[var(--primary-container)] text-[var(--on-primary-container)] flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-[20px]">calendar_today</span>
</div>
<div class="min-w-0">
<p class="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Date</p>
<p id="date-display" class="text-sm font-semibold text-on-surface truncate mt-0.5">Wed, 9 Dec 2026</p>
</div>
</div>
<span class="material-symbols-outlined text-outline text-[20px] shrink-0">chevron_right</span>
</button>

<!-- Note Row -->
<div class="flex items-center gap-3.5 px-5 py-4 focus-within:bg-surface-container-low transition-colors">
<div class="w-10 h-10 rounded-xl bg-[var(--surface-container)] text-[var(--text-secondary)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
<span class="material-symbols-outlined text-[20px]">edit_note</span>
</div>
<div class="flex-1 min-w-0">
<label for="note-input" class="block text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">Note <span class="font-normal normal-case opacity-75">(optional)</span></label>
<input class="xp-inline-input w-full p-0 mt-1 text-sm font-medium text-on-surface" id="note-input" placeholder="What was this for?" type="text" autocomplete="off"/>
</div>
</div>
</section>

<!-- Primary Save Action -->
<section class="pt-1">
<button type="button" id="save-transaction-btn" class="w-full h-14 bg-primary text-on-primary rounded-2xl text-[15px] font-bold flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-all">
<span class="material-symbols-outlined text-[20px]">check_circle</span>
<span id="save-transaction-label">Save Expense</span>
</button>
</section>
</main>
<!-- BottomNavBar -->
<nav class="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-2 pb-5 pt-3 bg-white/80 dark:bg-slate-900/80 backdrop-blur-lg rounded-t-2xl shadow-[0_-4px_12px_rgba(0,0,0,0.04)]">
<a data-stitch-route="dashboard" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="home">home</span>
<span class="font-['Inter'] text-[10px] font-medium">Home</span>
</a>
<a data-stitch-route="analytics" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="analytics">analytics</span>
<span class="font-['Inter'] text-[10px] font-medium">Analytics</span>
</a>
<a data-stitch-route="addExpense" class="flex flex-col items-center justify-center bg-indigo-50 dark:bg-indigo-900/30 text-indigo-900 dark:text-indigo-100 rounded-2xl px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="add" style="font-variation-settings: 'FILL' 1;">add</span>
<span class="font-['Inter'] text-[10px] font-medium">Add</span>
</a>
<a data-stitch-route="transactions" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="history">history</span>
<span class="font-['Inter'] text-[10px] font-medium">History</span>
</a>
<a data-stitch-route="profile" class="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 px-4 py-1 hover:text-indigo-600 dark:hover:text-indigo-300 transition-transform duration-200 active:scale-90" href="#">
<span class="material-symbols-outlined" data-icon="person">person</span>
<span class="font-['Inter'] text-[10px] font-medium">Profile</span>
</a>
</nav>

<script>
  document.addEventListener('DOMContentLoaded', () => {
    const amountInput = document.getElementById('amount-input');
    const clearBtn = document.getElementById('clear-amount-btn');
    const categoryGrid = document.getElementById('expense-category-grid');
    const categoryBadge = document.getElementById('selected-category-badge');
    const themeToggle = document.getElementById('preview-theme-toggle');
    const themeIcon = document.getElementById('preview-theme-icon');
    const themeLabel = document.getElementById('preview-theme-label');

    // Sync clear button visibility & decimal formatting
    const syncClearButton = () => {
      clearBtn.classList.toggle('hidden', amountInput.value.trim().length === 0);
    };

    const formatThousands = (raw) => {
      let s = String(raw || '').replace(/[^0-9.]/g, '');
      const firstDot = s.indexOf('.');
      if (firstDot !== -1) {
        s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\\./g, '').slice(0, 2);
      }
      let intPart = firstDot === -1 ? s : s.slice(0, firstDot);
      const decPart = firstDot === -1 ? '' : s.slice(firstDot);
      intPart = intPart.replace(/^0+(?=\\d)/, '').slice(0, 12);
      return intPart.replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',') + decPart;
    };

    amountInput.addEventListener('input', () => {
      const prev = amountInput.value;
      const caret = amountInput.selectionStart;
      const next = formatThousands(prev);
      if (next !== prev) {
        const digitsBefore = caret != null ? prev.slice(0, caret).replace(/[^0-9.]/g, '').length : null;
        amountInput.value = next;
        if (digitsBefore != null && amountInput.setSelectionRange) {
          let pos = 0, seen = 0;
          while (pos < next.length && seen < digitsBefore) {
            if (/[0-9.]/.test(next[pos])) seen++;
            pos++;
          }
          try { amountInput.setSelectionRange(pos, pos); } catch (e) {}
        }
      }
      syncClearButton();
    });

    clearBtn.addEventListener('click', () => {
      amountInput.value = '';
      syncClearButton();
      amountInput.focus();
    });

    // Quick amount chips
    document.querySelectorAll('[data-quick-amount]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const addVal = Number(btn.getAttribute('data-quick-amount')) || 0;
        const current = Number(String(amountInput.value || '0').replace(/,/g, '')) || 0;
        amountInput.value = formatThousands(String(current + addVal));
        syncClearButton();
      });
    });

    // Sample category tiles matching your screenshot
    const categories = [
      { name: 'Food & Dining', icon: 'restaurant', bg: 'bg-amber-500/20', fg: 'text-amber-300', selected: true },
      { name: 'Transport', icon: 'directions_car', bg: 'bg-sky-500/20', fg: 'text-sky-300', selected: false },
      { name: 'Shopping', icon: 'shopping_bag', bg: 'bg-purple-500/20', fg: 'text-purple-300', selected: false },
      { name: 'Utilities', icon: 'receipt_long', bg: 'bg-teal-500/20', fg: 'text-teal-300', selected: false },
      { name: 'Health', icon: 'medical_services', bg: 'bg-rose-500/20', fg: 'text-rose-300', selected: false },
      { name: 'Entertainment', icon: 'movie', bg: 'bg-indigo-500/20', fg: 'text-indigo-300', selected: false },
    ];

    const renderCategories = () => {
      categoryGrid.innerHTML = categories.map((cat, idx) =>
        '<button type="button" data-cat-idx="' + idx + '" class="flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border transition-all active:scale-95 ' +
        (cat.selected
          ? 'bg-amber-500/10 border-amber-400/70'
          : 'bg-surface-container-low border-outline-variant/70 hover:border-outline') +
        '">' +
          '<div class="w-10 h-10 rounded-xl ' + cat.bg + ' ' + cat.fg + ' flex items-center justify-center">' +
            '<span class="material-symbols-outlined text-[20px]">' + cat.icon + '</span>' +
          '</div>' +
          '<span class="text-[11px] font-semibold text-on-surface text-center leading-tight">' + cat.name + '</span>' +
        '</button>'
      ).join('');

      categoryGrid.querySelectorAll('[data-cat-idx]').forEach((el) => {
        el.addEventListener('click', () => {
          const idx = Number(el.getAttribute('data-cat-idx'));
          categories.forEach((c, i) => (c.selected = i === idx));
          categoryBadge.textContent = categories[idx].name;
          renderCategories();
        });
      });
    };

    renderCategories();

    // Theme toggle for previewing dark & light modes
    themeToggle.addEventListener('click', () => {
      const isDark = document.documentElement.classList.toggle('dark');
      themeIcon.textContent = isDark ? 'light_mode' : 'dark_mode';
      themeLabel.textContent = isDark ? 'Light' : 'Dark';
    });
  });
</script>
</body>
</html>`;
