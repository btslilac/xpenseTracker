export const addCategory = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8"/>
    <meta content="width=device-width, initial-scale=1.0" name="viewport"/>
    <title>XpenseTracker - Add Category</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"/>
    <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
    <script src="https://cdn.tailwindcss.com?plugins=container-queries"></script>
    <script id="tailwind-config">
        tailwind.config = {
            darkMode: "class",
            theme: {
                extend: {
                    "colors": {
                        "tertiary-fixed-dim": "#ffb3b1",
                        "on-secondary": "#ffffff",
                        "on-primary-container": "#8690ee",
                        "tertiary-fixed": "#ffdad8",
                        "on-secondary-fixed-variant": "#005312",
                        "surface": "#f9f9f9",
                        "primary": "#000666",
                        "on-tertiary-fixed": "#410007",
                        "surface-tint": "#4c56af",
                        "outline-variant": "#c6c5d4",
                        "primary-fixed": "#e0e0ff",
                        "on-background": "#1a1c1c",
                        "on-primary": "#ffffff",
                        "tertiary-container": "#610f16",
                        "on-primary-fixed": "#000767",
                        "tertiary": "#400007",
                        "error": "#ba1a1a",
                        "surface-container-high": "#e8e8e8",
                        "outline": "#767683",
                        "on-error-container": "#93000a",
                        "secondary-container": "#a0f399",
                        "surface-container": "#eeeeee",
                        "secondary": "#1b6d24",
                        "on-surface-variant": "#454652",
                        "inverse-surface": "#2f3131",
                        "on-tertiary-fixed-variant": "#80272b",\r
                        "on-surface": "#1a1c1c",
                        "on-tertiary-container": "#e87575",
                        "surface-bright": "#f9f9f9",
                        "on-secondary-fixed": "#002204",
                        "inverse-on-surface": "#f1f1f1",
                        "on-error": "#ffffff",
                        "surface-container-lowest": "#ffffff",
                        "secondary-fixed-dim": "#88d982",
                        "surface-container-low": "#f3f3f3",
                        "primary-fixed-dim": "#bdc2ff",
                        "primary-container": "#1a237e",
                        "inverse-primary": "#bdc2ff",
                        "error-container": "#ffdad6",
                        "on-secondary-container": "#217128",
                        "on-primary-fixed-variant": "#343d96",
                        "surface-dim": "#dadada",
                        "surface-container-highest": "#e2e2e2",
                        "surface-variant": "#e2e2e2",
                        "on-tertiary": "#ffffff",
                        "background": "#f9f9f9",
                        "secondary-fixed": "#a3f69c"
                    },
                    "borderRadius": {
                        "DEFAULT": "0.25rem",
                        "lg": "0.5rem",
                        "xl": "0.75rem",
                        "full": "9999px"
                    },
                    "spacing": {
                        "gutter": "16px",
                        "card-padding": "16px",
                        "touch-target-min": "48px",
                        "base": "8px",
                        "container-margin": "20px"
                    },
                    "fontFamily": {
                        "title-lg": ["Inter"],
                        "label-sm": ["Inter"]
                    },
                }
            }
        }
    </script>
    <style>
        body { min-height: 100dvh; }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        @keyframes shake {
          10%, 90% { transform: translate3d(-1px, 0, 0); }
          20%, 80% { transform: translate3d(2px, 0, 0); }
          30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
          40%, 60% { transform: translate3d(4px, 0, 0); }
        }
    </style>
</head>
<body class="bg-background text-on-background font-body-base antialiased min-h-screen pt-16 flex flex-col relative selection:bg-primary-fixed selection:text-on-primary-fixed">
    <header class="backdrop-blur-lg fixed top-0 left-0 w-full z-50 px-5 h-16 flex items-center border-b" style="background: var(--header-bg, rgba(255,255,255,0.88)); border-color: var(--border-subtle, rgba(148,163,184,0.22));">
        <div class="w-full max-w-xl md:max-w-2xl mx-auto flex items-center justify-between">
            <div class="flex items-center gap-3">
                <button type="button" aria-label="Back" class="w-10 h-10 -ml-1.5 rounded-full flex items-center justify-center active:scale-95 transition-transform" style="color: var(--text-primary);">
                    <span class="material-symbols-outlined">arrow_back</span>
                </button>
                <h1 class="text-lg font-bold tracking-tight font-title-lg" style="color: var(--text-primary);">Add New Category</h1>
            </div>
        </div>
    </header>

    <main class="w-full max-w-xl md:max-w-2xl mx-auto flex-1 px-container-margin py-gutter pb-[40px] flex flex-col gap-gutter">
        <section class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm p-card-padding border border-outline-variant/40 flex flex-col gap-4">
            <div class="flex p-1 rounded-xl border" style="background: var(--surface-container); border-color: var(--border-subtle);">
                <button type="button" class="flex-1 py-2.5 px-4 rounded-lg font-label-sm text-xs font-bold transition-all">Expense</button>
                <button type="button" class="flex-1 py-2.5 px-4 rounded-lg font-label-sm text-xs font-bold transition-all">Income</button>
            </div>
            
            <div class="flex flex-col gap-2">
                <label for="name-input" class="font-label-sm text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-0.5">Category Name</label>
                <div class="relative">
                    <div id="name-leading-icon" class="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none" style="color: var(--action-primary);">
                        <span class="material-symbols-outlined text-[19px]">edit_square</span>
                    </div>
                    <input id="name-input" type="text" placeholder="e.g. Groceries, Fuel, Salary, Freelance…" autocomplete="off" class="w-full h-12 bg-surface-container-low border border-outline-variant/60 rounded-xl pl-11 pr-4 text-sm font-semibold text-on-surface focus:border-primary outline-none transition-all"/>
                </div>
            </div>

            <!-- Live Smart Category & Icon Options based on Expense/Income type + typed name -->
            <div id="name-suggestions-section" class="flex flex-col gap-2 pt-1">
                <div class="flex items-center justify-between gap-2">
                    <span id="name-suggestions-heading" class="text-[11px] font-bold uppercase tracking-wider" style="color: var(--text-muted);">Suggested Expense Options</span>
                    <span class="text-[10px] font-medium" style="color: var(--text-muted);">Tap to apply</span>
                </div>
                <div id="name-suggestions-chips" class="flex flex-wrap gap-1.5"></div>
            </div>
        </section>

        <section class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm p-card-padding border border-outline-variant/40 flex flex-col gap-3.5">
            <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    <div id="selected-icon-preview-box" class="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border transition-all" style="background-color: var(--primary-container); color: var(--on-primary-container); border-color: var(--border-subtle);"></div>
                    <div class="min-w-0">
                        <label class="font-label-sm text-xs font-bold uppercase tracking-wider text-on-surface-variant block">Select Icon</label>
                        <p id="selected-icon-preview-label" class="text-sm font-bold text-on-surface truncate">Restaurants &amp; Dining</p>
                    </div>
                </div>
                <span id="icon-count-badge" class="text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0" style="background: var(--surface-container); color: var(--text-secondary);">100+ icons</span>
            </div>

            <div class="relative">
                <span class="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-[18px] text-on-surface-variant pointer-events-none">search</span>
                <input id="icon-search-input" type="search" placeholder="Search icons (e.g. groceries, fuel, salary, rent…)" class="w-full h-11 rounded-xl border border-outline-variant/60 bg-surface-container-low pl-10 pr-9 text-xs font-medium text-on-surface outline-none focus:border-primary" autocomplete="off"/>
                <button id="icon-search-clear" type="button" aria-label="Clear icon search" class="hidden no-min-touch absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container">
                    <span class="material-symbols-outlined text-[16px]">close</span>
                </button>
            </div>

            <div id="icon-group-chips" class="flex items-center gap-1.5 overflow-x-auto pb-1 hide-scrollbar" data-no-page-swipe="true"></div>

            <div id="icon-picker-grid" class="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-2 max-h-[296px] overflow-y-auto pr-0.5"></div>
            <div id="icon-picker-empty" class="hidden py-6 px-4 rounded-xl border border-dashed border-outline-variant text-center">
                <p class="text-xs font-bold text-on-surface">No matching icons found</p>
                <p class="text-[11px] text-on-surface-variant mt-1">Try a broader keyword like food, car, bill, health, or salary.</p>
            </div>
        </section>

        <section class="theme-card bg-surface-container-lowest rounded-2xl shadow-sm p-card-padding border border-outline-variant/40 flex flex-col gap-3">
            <label class="font-label-sm text-xs font-bold uppercase tracking-wider text-on-surface-variant ml-0.5">Accent Color</label>
            <div class="flex gap-4 overflow-x-auto py-2 px-1 snap-x hide-scrollbar">
                <button data-color="#ba1a1a" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#F59E0B" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#10B981" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#3B82F6" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#8B5CF6" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#EC4899" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#14B8A6" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#1A237E" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#2E7D32" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
                <button data-color="#3949AB" class="w-11 h-11 rounded-full shrink-0 snap-center shadow-sm"></button>
            </div>
        </section>

        <div class="w-full max-w-md mx-auto pt-2">
            <button class="w-full h-[56px] bg-primary text-on-primary rounded-full font-bold shadow-lg active:scale-95 transition-all">
                Create Category
            </button>
        </div>
    </main>
</body>
</html>\`;
`
