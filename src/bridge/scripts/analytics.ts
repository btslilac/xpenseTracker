import { sharedScript } from './shared'

export function analyticsScript() {
  return `
${sharedScript()}
const data = window.__STITCH_DATA__ || {};
const escape = window.__stitchEscape || ((v) => String(v == null ? '' : v));
const views = data.views || {};

const headerRangePill = document.getElementById('header-range-pill');
const expenseNode = document.getElementById('total-expense');
const comparisonNode = document.getElementById('comparison-text');
const summaryCaptionNode = document.getElementById('summary-caption');
const periodChip = document.getElementById('period-chip');
const periodRangeLabel = document.getElementById('period-range-label');
const heroNetNode = document.getElementById('hero-net');
const heroBudgetLabel = document.getElementById('hero-budget-label');
const heroBudgetNode = document.getElementById('hero-budget');

const metricIncomeNode = document.getElementById('metric-income');
const metricIncomeCaptionNode = document.getElementById('metric-income-caption');
const metricNetNode = document.getElementById('metric-net');
const metricNetCaptionNode = document.getElementById('metric-net-caption');
const metricBudgetNode = document.getElementById('metric-budget');
const metricBudgetCaptionNode = document.getElementById('metric-budget-caption');
const metricAverageLabelNode = document.getElementById('metric-average-label');
const metricAverageNode = document.getElementById('metric-average');
const metricAverageCaptionNode = document.getElementById('metric-average-caption');

const trendTitleNode = document.getElementById('trend-section-title');
const trendSubtitleNode = document.getElementById('trend-section-subtitle');
const monthlyTrendModeWrap = document.getElementById('monthly-trend-mode-wrap');
const trendSelectedLabel = document.getElementById('trend-selected-label');
const trendSelectedExpense = document.getElementById('trend-selected-expense');
const trendSelectedIncome = document.getElementById('trend-selected-income');
const trendBarsContainer = document.getElementById('trend-bars-container');
const trendModeButtons = [...document.querySelectorAll('.trend-mode-btn')];

const analyticsCategoryList = document.getElementById('analytics-category-list');
const analyticsCategorySubtitle = document.getElementById('analytics-category-subtitle');
const analyticsCategoryScope = document.getElementById('analytics-category-scope');

const budgetScopeBadge = document.getElementById('budget-scope-badge');
const categoryBudgetStatusSection = document.getElementById('category-budget-status-section');
const categoryBudgetStatusList = document.getElementById('category-budget-status-list');

const signalTopNameNode = document.getElementById('signal-top-name');
const signalTopAmountNode = document.getElementById('signal-top-amount');
const signalTopCaptionNode = document.getElementById('signal-top-caption');
const signalLargestNameNode = document.getElementById('signal-largest-name');
const signalLargestAmountNode = document.getElementById('signal-largest-amount');
const signalLargestCaptionNode = document.getElementById('signal-largest-caption');
const insightList = document.getElementById('insight-list');
const analyticsEmptyCard = document.getElementById('analytics-empty-period-card');
const analyticsEmptyTitle = document.getElementById('analytics-empty-title');
const analyticsEmptyCurrentBtn = document.getElementById('analytics-empty-current-btn');
const analyticsTrendSection = document.getElementById('analytics-trend-section');
const analyticsDetailsGrid = document.getElementById('analytics-details-grid');
const analyticsLeadersSection = document.getElementById('analytics-leaders-section');
const toggleButtons = [...document.querySelectorAll('.analytics-toggle')];

let savedAnalyticsView = null;
let savedTrendMode = null;
try {
  savedAnalyticsView = sessionStorage.getItem('xpense:analyticsView');
  savedTrendMode = sessionStorage.getItem('xpense:analyticsTrendMode');
} catch (e) {}

const requestedRouteView = data.routeParams && (data.routeParams.view === 'weekly' || data.routeParams.view === 'monthly' || data.routeParams.view === 'yearly')
  ? data.routeParams.view
  : null;

let currentViewName = requestedRouteView
  || ((savedAnalyticsView === 'weekly' || savedAnalyticsView === 'monthly' || savedAnalyticsView === 'yearly') ? savedAnalyticsView : null)
  || data.defaultView
  || 'monthly';
let currentMonthlyTrendMode = (savedTrendMode === 'daily' || savedTrendMode === 'weekly') ? savedTrendMode : 'weekly';
let selectedTrendIdx = null;

function getAdaptiveColors(hexColor, fallbackBg, fallbackFg) {
  const isDark = document.documentElement.classList.contains('dark');
  const clean = String(hexColor || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    if (!isDark) return { bg: fallbackBg || '#f1f5f9', fg: fallbackFg || '#1e293b', bar: fallbackFg || '#4c56af' };
    return { bg: 'rgba(148, 163, 184, 0.2)', fg: '#cbd5e1', bar: 'var(--action-primary, #93c5fd)' };
  }
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b = parseInt(clean.slice(4, 6), 16);
  if (!isDark) {
    return {
      bg: \`rgba(\${r}, \${g}, \${b}, 0.14)\`,
      fg: \`#\${clean}\`,
      bar: \`#\${clean}\`
    };
  }
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum < 0.56) {
    const lift = Math.min(0.74, Math.max(0.42, 0.72 - lum));
    r = Math.round(r + (255 - r) * lift);
    g = Math.round(g + (255 - g) * lift);
    b = Math.round(b + (255 - b) * lift);
  }
  const brightHex = '#' + [r, g, b].map((v) => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0')).join('');
  return {
    bg: \`rgba(\${r}, \${g}, \${b}, 0.22)\`,
    fg: brightHex,
    bar: brightHex
  };
}

const setActiveToggle = (viewName) => {
  toggleButtons.forEach((button) => {
    const active = button.getAttribute('data-view') === viewName;
    button.className = 'analytics-toggle flex-1 text-center py-2 rounded-full font-label-sm text-label-sm font-bold transition-all';
    if (active) {
      button.classList.add('bg-primary', 'text-on-primary', 'shadow-sm');
    } else {
      button.classList.add('text-on-surface-variant');
    }
  });
};

const syncTrendModeButtons = () => {
  trendModeButtons.forEach((btn) => {
    const active = btn.getAttribute('data-mode') === currentMonthlyTrendMode;
    btn.className = 'trend-mode-btn no-min-touch px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors ' +
      (active ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant');
  });
};

const findPeakItem = (items) => {
  return (items || []).reduce((best, current) => {
    if (!best) return current;
    return Number(current.rawAmount || 0) > Number(best.rawAmount || 0) ? current : best;
  }, null);
};

const findLatestActiveItem = (items) => {
  const activeItems = (items || []).filter((item) => Number(item.rawAmount || 0) > 0);
  return activeItems[activeItems.length - 1] || null;
};

const updateSelectedBanner = (item) => {
  if (!item) {
    if (trendSelectedLabel) trendSelectedLabel.textContent = 'No transactions in this period yet';
    if (trendSelectedExpense) trendSelectedExpense.textContent = '';
    if (trendSelectedIncome) trendSelectedIncome.textContent = '';
    return;
  }
  if (trendSelectedLabel) trendSelectedLabel.textContent = item.detailLabel || item.label || '';
  if (trendSelectedExpense) trendSelectedExpense.textContent = '-' + (item.amount || 'KSh 0');
  if (trendSelectedIncome) trendSelectedIncome.textContent = '+' + (item.incomeAmount || 'KSh 0');
};

const renderTrendChart = (view, viewName) => {
  if (!trendBarsContainer) return;
  const hasModes = viewName === 'monthly' && view.trendModes;
  if (monthlyTrendModeWrap) {
    monthlyTrendModeWrap.classList.toggle('hidden', !hasModes);
    if (hasModes) {
      monthlyTrendModeWrap.classList.add('inline-flex');
      syncTrendModeButtons();
    }
  }

  if (view.isEmpty) {
    trendBarsContainer.innerHTML = '<div class="w-full h-full flex flex-col items-center justify-center gap-1 text-center"><span class="material-symbols-outlined text-2xl text-outline opacity-75">bar_chart</span><p class="text-sm font-semibold text-on-surface">No transactions in this period</p><p class="text-[11px] text-on-surface-variant">Pick another period to see activity.</p></div>';
    updateSelectedBanner(null);
    return;
  }
  const items = hasModes
    ? (view.trendModes[currentMonthlyTrendMode] || view.trend || [])
    : (view.trend || []);

  if (items.length === 0) {
    trendBarsContainer.innerHTML = '<div class="w-full h-full flex items-center justify-center text-xs text-on-surface-variant">No trend periods available.</div>';
    updateSelectedBanner(null);
    return;
  }

  if (selectedTrendIdx === null || selectedTrendIdx >= items.length) {
    let bestIdx = 0;
    let bestVal = -1;
    items.forEach((it, idx) => {
      const score = Number(it.rawAmount || 0) + Number(it.rawIncome || 0);
      if (score > bestVal) {
        bestVal = score;
        bestIdx = idx;
      }
    });
    selectedTrendIdx = bestIdx;
  }

  const isCompact = items.length > 14;
  const colWidthClass = isCompact
    ? 'min-w-[28px] flex-1'
    : items.length > 8
      ? 'min-w-[34px] flex-1'
      : 'flex-1 min-w-[44px]';

  trendBarsContainer.innerHTML = items.map((item, idx) => {
    const isSelected = idx === selectedTrendIdx;
    const hasExpense = Number(item.rawAmount || 0) > 0;
    const hasIncome = Number(item.rawIncome || 0) > 0;
    const selectedStyle = isSelected
      ? 'background-color: var(--surface-card); box-shadow: inset 0 0 0 1.5px var(--selected-border, var(--action-primary));'
      : 'background-color: transparent;';
    return \`
      <button type="button" data-trend-idx="\${idx}" class="no-min-touch \${colWidthClass} h-full flex flex-col items-center justify-end gap-1.5 py-2 px-1.5 rounded-xl transition-colors" style="\${selectedStyle}">
        <div class="w-full flex-1 flex items-end justify-center gap-1 px-0.5 pt-1">
          <div class="w-2.5 sm:w-3 rounded-t-md transition-all duration-300" style="height:\${escape(item.height)}; background-color:\${hasExpense ? 'var(--action-primary)' : 'var(--surface-container-high)'}; opacity:\${hasExpense ? (isSelected ? '1' : '0.85') : '0.45'};"></div>
          \${hasIncome ? \`<div class="w-2 sm:w-2.5 rounded-t-md transition-all duration-300" style="height:\${escape(item.incomeHeight)}; background-color:var(--fin-income); opacity:\${isSelected ? '1' : '0.8'};"></div>\` : ''}
        </div>
        <span class="text-[9px] sm:text-[10px] font-bold truncate max-w-full \${isSelected ? 'text-[var(--action-primary)]' : 'text-on-surface-variant'}">\${escape(item.label)}</span>
      </button>
    \`;
  }).join('');

  updateSelectedBanner(items[selectedTrendIdx]);

  trendBarsContainer.querySelectorAll('[data-trend-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-trend-idx'));
      if (!isNaN(idx)) {
        selectedTrendIdx = idx;
        renderTrendChart(view, viewName);
      }
    });
  });
};

const renderAnalyticsCategories = (view, viewName) => {
  if (!analyticsCategoryList) return;
  const items = view.categories || [];
  const scopeWord = viewName === 'weekly' ? 'Weekly' : viewName === 'yearly' ? 'Yearly' : 'Monthly';
  if (analyticsCategoryScope) analyticsCategoryScope.textContent = scopeWord;
  if (analyticsCategorySubtitle) {
    analyticsCategorySubtitle.textContent = items.length > 0
      ? \`\${items.length} active spending categor\${items.length === 1 ? 'y' : 'ies'} in this report\`
      : \`Spending breakdown for \${view.periodTitle || scopeWord}\`;
  }

  if (items.length === 0) {
    analyticsCategoryList.innerHTML = \`
      <div class="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-5 text-center">
        <span class="material-symbols-outlined text-2xl text-outline mb-1 opacity-75">pie_chart</span>
        <p class="text-sm font-semibold text-on-surface">No category spending yet</p>
        <p class="mt-1 text-[11px] leading-4 text-on-surface-variant">Expenses logged during \${escape((view.periodTitle || 'this period').toLowerCase())} will break down here.</p>
      </div>\`;
    return;
  }

  analyticsCategoryList.innerHTML = items.map((item) => {
    const palette = getAdaptiveColors(item.color || item.foreground, item.background, item.foreground);
    const txMeta = item.txCount
      ? \`\${item.txCount} \${item.txCount === 1 ? 'txn' : 'txns'} · avg \${escape(item.avgAmount || '')}\`
      : \`\${item.percent}% of period spend\`;
    return \`
      <div class="rounded-2xl bg-surface-container-low p-3.5">
        <div class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style="background-color:\${palette.bg}; color:\${palette.fg};">
              \${window.__xpRenderIcon ? window.__xpRenderIcon(item.icon, 18) : ('<span class="material-symbols-outlined text-[18px]">' + escape(item.icon) + '</span>')}
            </div>
            <div class="min-w-0">
              <p class="text-xs sm:text-sm font-bold text-on-surface truncate">\${escape(item.name)}</p>
              <p class="text-[10px] sm:text-[11px] text-on-surface-variant truncate">\${txMeta}</p>
            </div>
          </div>
          <div class="text-right shrink-0">
            <p class="text-xs sm:text-sm font-extrabold text-on-surface">\${escape(item.amount)}</p>
            <span class="text-[10px] font-bold" style="color:\${palette.fg};">\${item.percent}%</span>
          </div>
        </div>
        <div class="w-full h-1.5 rounded-full overflow-hidden mt-2.5" style="background-color: var(--surface-container-high, #e2e8e2);">
          <div class="h-full rounded-full transition-all duration-500" style="width:\${Math.max(item.percent, 3)}%; background-color:\${palette.bar};"></div>
        </div>
      </div>\`;
  }).join('');
};

const renderCategoryBudgetStatuses = (view, viewName) => {
  if (!categoryBudgetStatusSection || !categoryBudgetStatusList) return;
  categoryBudgetStatusSection.classList.remove('hidden');
  if (budgetScopeBadge) {
    budgetScopeBadge.textContent = viewName === 'weekly' ? 'Weekly Pace' : viewName === 'yearly' ? 'Annualized' : 'Monthly';
  }

  const items = view.categoryBudgetStatuses || [];
  if (items.length === 0) {
    categoryBudgetStatusList.innerHTML = '<div class="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-4 text-center"><p class="text-sm font-semibold text-on-surface">No category budgets yet</p><p class="mt-1 text-[11px] leading-4 text-on-surface-variant">Set category budgets from Budget Settings to track limits across periods.</p></div>';
    return;
  }

  const toneStyles = {
    good: 'background-color: var(--fin-income-bg); color: var(--fin-income);',
    warning: 'background-color: var(--fin-warning-bg); color: var(--fin-warning);',
    over: 'background-color: var(--fin-expense-bg); color: var(--fin-expense);',
  };

  categoryBudgetStatusList.innerHTML = items.map((item) => {
    const palette = getAdaptiveColors(item.color || item.foreground, item.background, item.foreground);
    const barBg = item.statusKey === 'over' ? 'var(--fin-expense)' : palette.bar;
    return \`
      <div class="rounded-2xl bg-surface-container-low p-3.5">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style="background-color:\${palette.bg};color:\${palette.fg};">
              \${window.__xpRenderIcon ? window.__xpRenderIcon(item.icon, 18) : ('<span class="material-symbols-outlined text-[18px]">' + escape(item.icon) + '</span>')}
            </div>
            <div class="min-w-0">
              <p class="text-xs sm:text-sm font-semibold text-on-surface truncate">\${escape(item.categoryName)}</p>
              <p class="text-[11px] leading-4 text-on-surface-variant truncate">\${escape(item.spent)} of \${escape(item.budget)}</p>
            </div>
          </div>
          <span class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]" style="\${toneStyles[item.statusKey] || toneStyles.good}">\${escape(item.statusLabel)}</span>
        </div>
        <div class="mt-3 flex items-center gap-3">
          <div class="w-full rounded-full h-2 overflow-hidden" style="background-color: var(--surface-container-high);">
            <div class="h-2 rounded-full" style="width:\${item.progress}%;background-color:\${barBg};"></div>
          </div>
          <span class="text-[11px] font-semibold text-on-surface-variant shrink-0">\${escape(item.progressText)}</span>
        </div>
      </div>\`;
  }).join('');
};

const renderInsights = (view, viewName) => {
  if (!insightList) return;
  const items = view.trend || [];
  const activeItems = items.filter((item) => Number(item.rawAmount || 0) > 0);
  if (activeItems.length === 0) {
    insightList.innerHTML = '<div class="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-4 text-center"><p class="text-sm font-semibold text-on-surface">No insights yet</p><p class="mt-1 text-[11px] leading-4 text-on-surface-variant">Add expenses in this timeframe to summarize peaks, averages, and savings rate.</p></div>';
    return;
  }

  const peakItem = findPeakItem(activeItems);
  const latestItem = findLatestActiveItem(items);
  const activeLabel = viewName === 'weekly' ? 'Days' : viewName === 'yearly' ? 'Months' : 'Weeks';
  const savingsRate = view.summary?.savingsRatePercent ?? 0;

  const insightCards = [
    {
      icon: 'local_fire_department',
      label: 'Peak Spend',
      value: peakItem?.amount || 'KSh 0',
      caption: peakItem?.detailLabel || peakItem?.label || 'No peak yet',
    },
    {
      icon: 'insights',
      label: 'Active ' + activeLabel,
      value: String(activeItems.length) + ' / ' + String(items.length),
      caption: 'Tracked slots with spending in ' + (view.periodTitle || 'period'),
    },
    {
      icon: 'savings',
      label: 'Savings Rate',
      value: (view.summary?.rawIncome || 0) > 0 ? String(savingsRate) + '%' : '—',
      caption: (view.summary?.rawIncome || 0) > 0
        ? (savingsRate >= 20 ? 'Healthy cash retention' : savingsRate >= 0 ? 'Positive net balance' : 'Expenses exceed income')
        : 'Log income to measure savings rate',
    },
    {
      icon: 'schedule',
      label: 'Latest Activity',
      value: latestItem?.amount || 'KSh 0',
      caption: latestItem?.detailLabel || latestItem?.label || 'No recent activity',
    },
  ];

  insightList.innerHTML = insightCards.map((item) => \`
    <div class="flex items-center justify-between gap-3 rounded-2xl bg-surface-container-low px-4 py-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-9 h-9 rounded-xl bg-[var(--primary-container)] text-[var(--on-primary-container)] flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-[18px]">\${escape(item.icon)}</span>
        </div>
        <div class="min-w-0">
          <p class="text-xs sm:text-sm font-semibold text-on-surface">\${escape(item.label)}</p>
          <p class="text-[11px] leading-4 text-on-surface-variant truncate">\${escape(item.caption)}</p>
        </div>
      </div>
      <p class="text-sm sm:text-base font-bold text-on-surface text-right shrink-0">\${escape(item.value)}</p>
    </div>\`).join('');
};

const renderView = (viewName) => {
  currentViewName = views[viewName] ? viewName : (views.monthly ? 'monthly' : 'weekly');
  selectedTrendIdx = null;
  const view = views[currentViewName] || views.monthly || views.weekly || {};

  setActiveToggle(currentViewName);
  if (headerRangePill) {
    headerRangePill.textContent = currentViewName === 'weekly' ? 'Weekly' : currentViewName === 'yearly' ? 'Yearly' : 'Monthly';
  }
  if (expenseNode) expenseNode.textContent = view.summary?.expenses || 'KSh 0';
  if (comparisonNode) comparisonNode.textContent = view.comparisonText || '';
  if (summaryCaptionNode) summaryCaptionNode.textContent = view.summaryCaption || '';
  if (periodChip) periodChip.textContent = view.periodTitle || (currentViewName === 'weekly' ? 'This Week' : currentViewName === 'yearly' ? 'This Year' : 'This Month');
  if (periodRangeLabel) periodRangeLabel.textContent = view.dateRangeLabel || '';
  if (heroNetNode) heroNetNode.textContent = view.metrics?.net || 'KSh 0';
  if (heroBudgetLabel) heroBudgetLabel.textContent = view.budgetScopeLabel || 'Budget';
  if (heroBudgetNode) heroBudgetNode.textContent = view.metrics?.budgetTarget || view.metrics?.budget || 'Not set';

  if (metricIncomeNode) metricIncomeNode.textContent = view.metrics?.income || 'KSh 0';
  if (metricIncomeCaptionNode) metricIncomeCaptionNode.textContent = view.metrics?.incomeCaption || '';
  if (metricNetNode) metricNetNode.textContent = view.metrics?.net || 'KSh 0';
  if (metricNetCaptionNode) metricNetCaptionNode.textContent = view.metrics?.netCaption || '';
  if (metricBudgetNode) metricBudgetNode.textContent = view.metrics?.budget || 'Not set';
  if (metricBudgetCaptionNode) metricBudgetCaptionNode.textContent = view.metrics?.budgetCaption || '';
  if (metricAverageLabelNode) metricAverageLabelNode.textContent = view.metrics?.averageLabel || 'Avg Spend';
  if (metricAverageNode) metricAverageNode.textContent = view.metrics?.average || 'KSh 0';
  if (metricAverageCaptionNode) metricAverageCaptionNode.textContent = view.metrics?.averageCaption || '';

  if (trendTitleNode) trendTitleNode.textContent = view.trendTitle || 'Spending & Income Trend';
  if (trendSubtitleNode) trendSubtitleNode.textContent = view.trendSubtitle || '';

  if (signalTopNameNode) signalTopNameNode.textContent = view.signals?.topCategoryName || 'No category data';
  if (signalTopAmountNode) signalTopAmountNode.textContent = view.signals?.topCategoryAmount || 'KSh 0';
  if (signalTopCaptionNode) signalTopCaptionNode.textContent = view.signals?.topCategoryCaption || '';
  if (signalLargestNameNode) signalLargestNameNode.textContent = view.signals?.largestExpenseName || 'No expense recorded';
  if (signalLargestAmountNode) signalLargestAmountNode.textContent = view.signals?.largestExpenseAmount || 'KSh 0';
  if (signalLargestCaptionNode) signalLargestCaptionNode.textContent = view.signals?.largestExpenseCaption || '';

  const isPeriodEmpty = Boolean(view.isEmpty);
  if (analyticsEmptyCard) analyticsEmptyCard.classList.toggle('hidden', !isPeriodEmpty);
  if (analyticsTrendSection) analyticsTrendSection.classList.toggle('hidden', isPeriodEmpty);
  if (analyticsDetailsGrid) analyticsDetailsGrid.classList.toggle('hidden', isPeriodEmpty);
  if (analyticsLeadersSection) analyticsLeadersSection.classList.toggle('hidden', isPeriodEmpty);
  if (isPeriodEmpty) {
    if (analyticsEmptyTitle) {
      analyticsEmptyTitle.textContent = 'No activity recorded for ' + (view.dateRangeLabel || view.periodTitle || 'this period');
    }
    if (analyticsEmptyCurrentBtn) {
      analyticsEmptyCurrentBtn.classList.toggle('hidden', Boolean(view.isCurrent));
    }
  } else {
    renderTrendChart(view, currentViewName);
    renderAnalyticsCategories(view, currentViewName);
    renderCategoryBudgetStatuses(view, currentViewName);
    renderInsights(view, currentViewName);
  }
  renderPeriodNav(view);
};

toggleButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const nextView = button.getAttribute('data-view') || 'monthly';
    try { sessionStorage.setItem('xpense:analyticsView', nextView); } catch (e) {}
    renderView(nextView);
  });
});

trendModeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentMonthlyTrendMode = button.getAttribute('data-mode') || 'weekly';
    try { sessionStorage.setItem('xpense:analyticsTrendMode', currentMonthlyTrendMode); } catch (e) {}
    selectedTrendIdx = null;
    renderTrendChart(views[currentViewName] || {}, currentViewName);
  });
});

document.addEventListener('xpense:theme-changed', () => {
  const view = views[currentViewName] || views.monthly || {};
  renderTrendChart(view, currentViewName);
  renderAnalyticsCategories(view, currentViewName);
  renderCategoryBudgetStatuses(view, currentViewName);
});

// ---------- Historical period navigation ----------
const bounds = data.bounds || {};
const liveViews = Object.assign({}, views);
const periodCache = new Map();
const mainEl = document.querySelector('main');
const navPrev = document.getElementById('period-prev');
const navNext = document.getElementById('period-next');
const navToday = document.getElementById('period-today');
const navLabel = document.getElementById('period-nav-label');
const navPickerBtn = document.getElementById('period-picker-btn');
const pickerEl = document.getElementById('period-picker');
const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
let pendingRequest = 0;
let pickerYear = null;

function normalizeAnchor(name, a) {
  const d = new Date(a.year, a.month, a.day || 1);
  if (name === 'weekly') {
    const dow = d.getDay();
    d.setDate(d.getDate() + (dow === 0 ? -6 : 1 - dow));
    return { year: d.getFullYear(), month: d.getMonth(), day: d.getDate() };
  }
  if (name === 'monthly') return { year: d.getFullYear(), month: d.getMonth(), day: 1 };
  return { year: d.getFullYear(), month: 0, day: 1 };
}

function shiftAnchor(name, a, delta) {
  if (name === 'weekly') return normalizeAnchor(name, { year: a.year, month: a.month, day: a.day + delta * 7 });
  if (name === 'monthly') return normalizeAnchor(name, { year: a.year, month: a.month + delta, day: 1 });
  return normalizeAnchor(name, { year: a.year + delta, month: 0, day: 1 });
}

function periodKey(name, a) { return name + ':' + a.year + '-' + a.month + '-' + a.day; }

function setPeriodLoading(on) {
  if (navLabel) {
    navLabel.style.opacity = on ? '0.65' : '1';
  }
  if (trendBarsContainer) {
    trendBarsContainer.style.transition = 'opacity 140ms ease-out';
    trendBarsContainer.style.opacity = on ? '0.68' : '1';
  }
}

function applyPeriod(name, view) {
  pendingRequest++;
  views[name] = view;
  periodCache.set(periodKey(name, view.anchor), view);
  renderView(name);
  setPeriodLoading(false);
}

function goToPeriod(name, anchor) {
  const a = normalizeAnchor(name, anchor);
  const cached = periodCache.get(periodKey(name, a));
  if (cached) { applyPeriod(name, cached); return; }
  const id = ++pendingRequest;
  setPeriodLoading(true);
  window.__stitchPost({ type: 'analytics.period', view: name, year: a.year, month: a.month, day: a.day, requestId: id });
  setTimeout(function() { if (pendingRequest === id) setPeriodLoading(false); }, 4000);
}

window.__xpAnalyticsApply = function(res) {
  if (!res || !res.view || !res.viewKey) return;
  periodCache.set(periodKey(res.viewKey, res.view.anchor), res.view);
  if (res.requestId !== pendingRequest) return; // stale response
  applyPeriod(res.viewKey, res.view);
};

function renderPeriodNav(view) {
  if (navLabel) navLabel.textContent = view.dateRangeLabel || '';
  const canPrev = !!(view.nav && view.nav.canGoPrevious);
  const canNext = !!(view.nav && view.nav.canGoNext);
  if (navPrev) { navPrev.disabled = !canPrev; navPrev.style.opacity = canPrev ? '1' : '0.3'; }
  if (navNext) { navNext.disabled = !canNext; navNext.style.opacity = canNext ? '1' : '0.3'; }
  if (navToday) navToday.classList.toggle('hidden', !!view.isCurrent);
  closePeriodPicker();
}

function closePeriodPicker() {
  if (pickerEl) pickerEl.classList.add('hidden');
  if (navPickerBtn) navPickerBtn.setAttribute('aria-expanded', 'false');
}

function pad2(n) { return String(n).padStart(2, '0'); }

function renderPeriodPicker() {
  const name = currentViewName;
  const view = views[name] || {};
  const now = bounds.now || { year: new Date().getFullYear(), month: new Date().getMonth(), day: new Date().getDate() };
  const earliest = bounds.earliest || now;
  const minIdx = earliest.year * 12 + earliest.month;
  const maxIdx = now.year * 12 + now.month;
  const sel = view.anchor || now;

  if (name === 'weekly') {
    closePeriodPicker();
    if (!window.__stitchDatePicker) return;
    window.__stitchDatePicker({
      value: sel.year + '-' + pad2(sel.month + 1) + '-' + pad2(sel.day),
      title: 'Jump to week',
      showPresets: false,
      clearable: false,
      onSelect: function(iso) {
        const m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(String(iso || ''));
        if (!m) return;
        let a = { year: Number(m[1]), month: Number(m[2]) - 1, day: Number(m[3]) };
        if (new Date(a.year, a.month, a.day) > new Date(now.year, now.month, now.day)) a = now;
        goToPeriod('weekly', a);
      }
    });
    return;
  }

  if (name === 'yearly') {
    let html = '<div class="grid grid-cols-4 gap-2">';
    for (let y = earliest.year; y <= now.year; y++) {
      const active = y === sel.year;
      html += '<button type="button" data-pick-year="' + y + '" class="h-10 rounded-xl text-sm font-bold ' + (active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface') + '">' + y + '</button>';
    }
    pickerEl.innerHTML = html + '</div>';
    pickerEl.querySelectorAll('[data-pick-year]').forEach(function(btn) {
      btn.addEventListener('click', function() { goToPeriod('yearly', { year: Number(btn.getAttribute('data-pick-year')), month: 0, day: 1 }); });
    });
    return;
  }

  if (pickerYear === null) pickerYear = sel.year;
  pickerYear = Math.max(earliest.year, Math.min(now.year, pickerYear));
  let html = '<div class="flex items-center justify-between mb-2">' +
    '<button type="button" id="pick-year-prev" aria-label="Previous year" class="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant"' + (pickerYear <= earliest.year ? ' disabled style="opacity:.3"' : '') + '><span class="material-symbols-outlined">chevron_left</span></button>' +
    '<span class="font-bold text-on-surface">' + pickerYear + '</span>' +
    '<button type="button" id="pick-year-next" aria-label="Next year" class="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant"' + (pickerYear >= now.year ? ' disabled style="opacity:.3"' : '') + '><span class="material-symbols-outlined">chevron_right</span></button></div>' +
    '<div class="grid grid-cols-4 gap-2">';
  for (let m = 0; m < 12; m++) {
    const idx = pickerYear * 12 + m;
    const disabled = idx < minIdx || idx > maxIdx;
    const active = pickerYear === sel.year && m === sel.month;
    html += '<button type="button" data-pick-month="' + m + '"' + (disabled ? ' disabled' : '') + ' class="h-10 rounded-xl text-sm font-bold ' + (active ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface') + '" style="' + (disabled ? 'opacity:.3' : '') + '">' + MONTH_NAMES[m] + '</button>';
  }
  pickerEl.innerHTML = html + '</div>';
  const yp = document.getElementById('pick-year-prev');
  const yn = document.getElementById('pick-year-next');
  if (yp) yp.addEventListener('click', function() { pickerYear -= 1; renderPeriodPicker(); });
  if (yn) yn.addEventListener('click', function() { pickerYear += 1; renderPeriodPicker(); });
  pickerEl.querySelectorAll('[data-pick-month]').forEach(function(btn) {
    btn.addEventListener('click', function() { goToPeriod('monthly', { year: pickerYear, month: Number(btn.getAttribute('data-pick-month')), day: 1 }); });
  });
}

if (navPrev) navPrev.addEventListener('click', function() {
  const v = views[currentViewName];
  if (v && v.anchor && v.nav && v.nav.canGoPrevious) goToPeriod(currentViewName, shiftAnchor(currentViewName, v.anchor, -1));
});
if (navNext) navNext.addEventListener('click', function() {
  const v = views[currentViewName];
  if (v && v.anchor && v.nav && v.nav.canGoNext) goToPeriod(currentViewName, shiftAnchor(currentViewName, v.anchor, 1));
});
if (navToday) navToday.addEventListener('click', function() {
  if (liveViews[currentViewName]) applyPeriod(currentViewName, liveViews[currentViewName]);
});
if (analyticsEmptyCurrentBtn) analyticsEmptyCurrentBtn.addEventListener('click', function() {
  if (liveViews[currentViewName]) applyPeriod(currentViewName, liveViews[currentViewName]);
});
if (navPickerBtn) navPickerBtn.addEventListener('click', function() {
  if (!pickerEl) return;
  if (currentViewName === 'weekly') { renderPeriodPicker(); return; }
  const open = !pickerEl.classList.contains('hidden');
  if (open) { closePeriodPicker(); return; }
  pickerYear = null;
  renderPeriodPicker();
  pickerEl.classList.remove('hidden');
  navPickerBtn.setAttribute('aria-expanded', 'true');
});

renderView(currentViewName);
`;
}
