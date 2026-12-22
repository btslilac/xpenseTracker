import { sharedScript } from './shared'

export function transactionsScript() {
  return `
${sharedScript()}
function confirmDeleteTransaction(id) {
  if (!id) return;
  if (window.__stitchConfirm) {
    window.__stitchConfirm({
      variant: 'danger',
      title: 'Delete Transaction',
      message: 'Are you sure you want to delete this transaction record? This action cannot be undone.',
      confirmLabel: 'Yes, Delete',
      cancelLabel: 'Cancel',
      onConfirm: function() {
        window.__stitchPost({ type: 'transaction.delete', id });
      }
    });
  } else {
    window.__stitchPost({ type: 'transaction.delete', id });
  }
}

const data = window.__STITCH_DATA__ || { groups: [], categories: [], currency: 'KES' };
const escape = window.__stitchEscape || ((v) => String(v == null ? '' : v));
const PAGE_SIZE = 40;
const REVEAL_WIDTH = 88;
const currencyPrefix = (data.currency === 'KES' || !data.currency) ? 'KSh ' : (data.currency + ' ');

let search = '';
let typeFilter = 'All'; // 'All' | 'Expenses' | 'Income'
let categoryFilter = 'All'; // 'All' | categoryId
let selectedDate = null; // YYYY-MM-DD
let visibleCount = PAGE_SIZE;

try {
  const paramFilter = data.routeParams && data.routeParams.filter;
  if (paramFilter === 'Expenses' || paramFilter === 'Income' || paramFilter === 'All') {
    typeFilter = paramFilter;
  } else {
    const savedType = sessionStorage.getItem('xpense:txTypeFilter');
    if (savedType === 'Expenses' || savedType === 'Income' || savedType === 'All') {
      typeFilter = savedType;
    }
  }
  const savedCat = sessionStorage.getItem('xpense:txCatFilter');
  if (savedCat && savedCat !== 'All' && Array.isArray(data.categories) && data.categories.some((c) => c.id === savedCat)) {
    categoryFilter = savedCat;
  }
} catch (e) {}

const typeTabButtons = [...document.querySelectorAll('.tx-type-tab')];
const searchInput = document.getElementById('tx-search-input') || document.querySelector('input[type="text"]');
const clearSearchBtn = document.getElementById('clear-search-btn');
const dateFilterBtn = document.getElementById('date-filter-btn');
const dateFilterLabel = document.getElementById('date-filter-label');
const clearDateBtn = document.getElementById('clear-date-btn');
const countPill = document.getElementById('tx-count-pill');
const sumIncomeNode = document.getElementById('tx-sum-income');
const sumExpenseNode = document.getElementById('tx-sum-expense');
const sumNetNode = document.getElementById('tx-sum-net');

const formatMoney = (amount) => {
  const n = Number(amount) || 0;
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString('en-KE', { maximumFractionDigits: 2 });
  return (n < 0 ? '-' : '') + currencyPrefix + formatted;
};

const getAdaptiveBadgePalette = (hexColor, fallbackBg, fallbackFg) => {
  const isDark = document.documentElement.classList.contains('dark');
  const clean = String(hexColor || '').replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    if (!isDark) return { bg: fallbackBg || '#eef2ff', fg: fallbackFg || '#4338ca' };
    return { bg: 'rgba(148, 163, 184, 0.2)', fg: '#e2e8f0' };
  }
  let r = parseInt(clean.slice(0, 2), 16);
  let g = parseInt(clean.slice(2, 4), 16);
  let b = parseInt(clean.slice(4, 6), 16);
  if (!isDark) return { bg: 'rgba(' + r + ',' + g + ',' + b + ',0.14)', fg: '#' + clean };
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum < 0.56) {
    const lift = Math.min(0.74, Math.max(0.42, 0.72 - lum));
    r = Math.round(r + (255 - r) * lift);
    g = Math.round(g + (255 - g) * lift);
    b = Math.round(b + (255 - b) * lift);
  }
  const bright = '#' + [r, g, b].map((v) => Math.min(255, Math.max(0, v)).toString(16).padStart(2, '0')).join('');
  return { bg: 'rgba(' + r + ',' + g + ',' + b + ',0.22)', fg: bright };
};

const hasActiveFilters = () => typeFilter !== 'All' || categoryFilter !== 'All' || !!search.trim() || !!selectedDate;

const syncTypeTabs = () => {
  typeTabButtons.forEach((btn) => {
    const val = btn.getAttribute('data-type-filter') || 'All';
    const active = val === typeFilter;
    btn.setAttribute('aria-selected', String(active));
    btn.className = 'tx-type-tab no-min-touch py-2 rounded-full text-xs font-bold transition-all active:scale-95';
    btn.style.backgroundColor = '';
    btn.style.color = '';
    if (active) {
      if (val === 'Income') {
        btn.classList.add('shadow-sm');
        btn.style.backgroundColor = 'var(--fin-income, #15803d)';
        btn.style.color = '#ffffff';
      } else {
        btn.classList.add('bg-primary', 'text-on-primary', 'shadow-sm');
      }
    } else {
      btn.classList.add('text-on-surface-variant');
    }
  });
};

const syncDateButton = () => {
  if (clearDateBtn) clearDateBtn.classList.toggle('hidden', !selectedDate);
  if (dateFilterLabel) {
    if (selectedDate) {
      const parts = selectedDate.split('-');
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      dateFilterLabel.textContent = d.toLocaleDateString('en-KE', { day: 'numeric', month: 'short' });
      dateFilterLabel.classList.remove('hidden');
    } else {
      dateFilterLabel.textContent = '';
      dateFilterLabel.classList.add('hidden');
    }
  }
  if (dateFilterBtn) {
    if (selectedDate) {
      dateFilterBtn.classList.add('ring-1', 'ring-primary');
    } else {
      dateFilterBtn.classList.remove('ring-1', 'ring-primary');
    }
  }
};

const renderChips = () => {
  const container = document.getElementById('filter-chips-container');
  if (!container) return;
  container.setAttribute('data-no-page-swipe', 'true');

  const relevantCats = (data.categories || []).filter((c) => {
    if (typeFilter === 'Expenses') return c.type === 'expense';
    if (typeFilter === 'Income') return c.type === 'income';
    return true;
  });

  if (categoryFilter !== 'All' && !relevantCats.some((c) => c.id === categoryFilter)) {
    categoryFilter = 'All';
  }

  const chips = [
    { id: 'All', label: 'All Categories' },
    ...relevantCats.map((c) => ({ id: c.id, label: c.name }))
  ];

  const clearChip = hasActiveFilters()
    ? '<button type="button" onclick="clearAllFilters()" class="no-min-touch whitespace-nowrap px-3 py-1.5 rounded-full border border-[var(--border-interactive)] bg-surface-container-low text-on-surface-variant font-bold text-xs flex items-center gap-1 active:scale-95 transition-transform shrink-0"><span class="material-symbols-outlined text-[15px]">filter_alt_off</span>Reset</button>'
    : '';

  container.innerHTML = clearChip + chips.map((chip) => {
    const isActive = categoryFilter === chip.id;
    const classes = isActive
      ? 'bg-primary text-on-primary border-primary font-bold shadow-sm'
      : 'bg-surface-container text-on-surface-variant border-transparent font-semibold';
    return \`
      <button type="button" aria-pressed="\${isActive}"
        onclick="setCategoryFilter('\${escape(chip.id)}')"
        class="no-min-touch whitespace-nowrap px-3.5 py-1.5 rounded-full border text-xs transition-all active:scale-95 shrink-0 \${classes}"
      >\${escape(chip.label)}</button>
    \`;
  }).join('');
};

window.setCategoryFilter = (catId) => {
  categoryFilter = catId || 'All';
  try { sessionStorage.setItem('xpense:txCatFilter', categoryFilter); } catch (e) {}
  visibleCount = PAGE_SIZE;
  renderChips();
  render();
};

window.clearAllFilters = () => {
  typeFilter = 'All';
  categoryFilter = 'All';
  try {
    sessionStorage.removeItem('xpense:txTypeFilter');
    sessionStorage.removeItem('xpense:txCatFilter');
  } catch (e) {}
  search = '';
  selectedDate = null;
  visibleCount = PAGE_SIZE;
  if (searchInput) searchInput.value = '';
  if (clearSearchBtn) clearSearchBtn.classList.add('hidden');
  syncTypeTabs();
  syncDateButton();
  renderChips();
  render();
};

window.__xpOpenRow = null;
const closeRow = (row) => {
  if (!row) return;
  row.style.transition = 'transform 0.16s ease-out';
  row.style.transform = 'translateX(0px)';
  const del = row.parentElement && row.parentElement.querySelector('.tx-del');
  if (del) del.style.opacity = '0';
  if (window.__xpOpenRow === row) window.__xpOpenRow = null;
};

const matches = (item) => {
  const q = search.trim().toLowerCase();
  const matchesSearch = !q || (item.title + ' ' + item.subtitle + ' ' + (item.categoryName || '')).toLowerCase().includes(q);
  const matchesType = typeFilter === 'All' || item.filter === typeFilter;
  const matchesCat = categoryFilter === 'All' || item.categoryId === categoryFilter;
  let matchesDate = true;
  if (selectedDate) {
    const d = new Date(item.date);
    const s = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    matchesDate = s === selectedDate;
  }
  return matchesSearch && matchesType && matchesCat && matchesDate;
};

const rowHtml = (item) => {
  const isIncome = item.kind === 'income';
  const pal = getAdaptiveBadgePalette(item.foreground, item.background, item.foreground);
  const amountStyle = isIncome ? 'color:var(--fin-income);' : '';
  const amountClass = isIncome ? '' : 'text-on-surface';
  return \`
    <div class="relative overflow-hidden rounded-2xl tx-wrap">
      <div class="tx-del absolute inset-0 bg-error flex items-center justify-end rounded-2xl z-0" style="opacity:0">
        <button type="button" class="h-full px-6 text-white flex flex-col items-center justify-center gap-0.5 delete-trigger relative z-20" data-id="\${escape(item.id)}" aria-label="Delete transaction">
          <span class="material-symbols-outlined text-[20px]">delete</span>
          <span class="text-[10px] font-bold">Delete</span>
        </button>
      </div>
      <div class="swipe-row theme-card relative bg-surface-container-lowest rounded-2xl px-3.5 py-3 shadow-sm flex items-center justify-between gap-3 z-10 border border-outline-variant/60" data-id="\${escape(item.id)}" style="transform: translateX(0px); touch-action: pan-y;">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center" style="background-color:\${pal.bg};color:\${pal.fg};">
            \${window.__xpRenderIcon ? window.__xpRenderIcon(item.icon, 20) : ('<span class="material-symbols-outlined text-[20px]">' + escape(item.icon) + '</span>')}
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold text-on-surface truncate leading-snug">\${escape(item.title)}</h3>
            <p class="text-[11px] font-medium text-on-surface-variant truncate mt-0.5">\${escape(item.subtitle)}</p>
          </div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-sm font-extrabold tabular-nums \${amountClass}" style="\${amountStyle}">\${escape(item.amount)}</span>
          <button type="button" class="tx-row-delete no-min-touch w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant/75 hover:bg-surface-container active:scale-90 transition-all" data-id="\${escape(item.id)}" aria-label="Delete transaction">
            <span class="material-symbols-outlined text-[18px]">delete</span>
          </button>
        </div>
      </div>
    </div>\`;
};

const render = () => {
  const container = document.getElementById('transactions-list-container');
  if (!container) return;
  window.__xpOpenRow = null;

  let remaining = visibleCount;
  let total = 0;
  let sumIncome = 0;
  let sumExpense = 0;
  const groups = [];

  for (const group of (data.groups || [])) {
    const items = (group.items || []).filter(matches);
    if (!items.length) continue;
    let groupNet = 0;
    for (const item of items) {
      const val = Number(item.rawAmount) || 0;
      if (item.kind === 'income') {
        sumIncome += val;
        groupNet += val;
      } else {
        sumExpense += val;
        groupNet -= val;
      }
    }
    total += items.length;
    if (remaining <= 0) continue;
    const slice = items.slice(0, remaining);
    remaining -= slice.length;
    groups.push({ label: group.label, totalCount: items.length, groupNet, items: slice });
  }

  if (countPill) countPill.textContent = String(total);
  if (sumIncomeNode) sumIncomeNode.textContent = formatMoney(sumIncome);
  if (sumExpenseNode) sumExpenseNode.textContent = formatMoney(sumExpense);
  if (sumNetNode) {
    const net = sumIncome - sumExpense;
    sumNetNode.textContent = (net > 0 ? '+' : '') + formatMoney(net);
    sumNetNode.style.color = net > 0 ? 'var(--fin-income)' : '';
  }

  if (total === 0) {
    container.innerHTML = \`
      <div class="theme-card text-center py-14 px-6 bg-surface-container-lowest rounded-[24px] border border-dashed border-outline-variant">
          <div class="w-14 h-14 bg-surface-container-low rounded-2xl flex items-center justify-center mx-auto mb-3.5">
              <span class="material-symbols-outlined text-outline text-3xl">receipt_long</span>
          </div>
          <p class="text-on-surface font-bold text-sm">No transactions found</p>
          <p class="text-xs text-on-surface-variant mt-1">\${hasActiveFilters() ? 'Try adjusting or resetting your filters.' : 'Your recorded spending and income will appear here.'}</p>
          \${hasActiveFilters() ? '<button type="button" onclick="clearAllFilters()" class="mt-4 px-4 py-2 rounded-full bg-primary text-on-primary text-xs font-bold active:scale-95 transition-transform">Reset Filters</button>' : ''}
      </div>\`;
    return;
  }

  const shown = visibleCount < total ? visibleCount : total;
  container.innerHTML = groups.map((group) => {
    const netText = (group.groupNet >= 0 ? '+' : '') + formatMoney(group.groupNet);
    return \`
      <div>
        <div class="flex items-center justify-between px-1 mb-2.5">
          <h2 class="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">\${escape(group.label)}</h2>
          <span class="text-[11px] font-semibold text-outline tabular-nums">\${group.totalCount} \${group.totalCount === 1 ? 'item' : 'items'} · \${escape(netText)}</span>
        </div>
        <div class="space-y-2.5">\${group.items.map(rowHtml).join('')}</div>
      </div>\`;
  }).join('') + (shown < total
    ? \`<button type="button" id="tx-show-more" class="w-full py-3.5 rounded-2xl bg-surface-container border border-outline-variant/60 text-primary text-xs font-bold active:scale-[0.98] transition-transform">Show more (\${total - shown} remaining)</button>\`
    : '');
};

// --- Swipe-to-reveal (delegated, direction-locked) ---
(function setupSwipe() {
  const container = document.getElementById('transactions-list-container');
  if (!container) return;
  let row = null, startX = 0, startY = 0, base = 0, axis = null, dx = 0;

  container.addEventListener('touchstart', (e) => {
    const target = e.target.closest ? e.target.closest('.swipe-row') : null;
    if (window.__xpOpenRow && window.__xpOpenRow !== target) closeRow(window.__xpOpenRow);
    row = target;
    if (!row) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    base = window.__xpOpenRow === row ? -REVEAL_WIDTH : 0;
    axis = null; dx = 0;
    row.style.transition = 'none';
  }, { passive: true });

  container.addEventListener('touchmove', (e) => {
    if (!row) return;
    const mx = e.touches[0].clientX - startX;
    const my = e.touches[0].clientY - startY;
    if (!axis) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      axis = Math.abs(mx) > Math.abs(my) * 1.2 ? 'x' : 'y';
    }
    if (axis !== 'x') return;
    dx = Math.max(-REVEAL_WIDTH - 12, Math.min(0, base + mx));
    row.style.transform = 'translateX(' + dx + 'px)';
    const del = row.parentElement.querySelector('.tx-del');
    if (del) del.style.opacity = String(Math.min(1, Math.abs(dx) / 48));
  }, { passive: true });

  const end = () => {
    if (!row) return;
    const r = row; row = null;
    if (axis !== 'x') return;
    r.style.transition = 'transform 0.16s ease-out';
    if (dx < -REVEAL_WIDTH / 2) {
      r.style.transform = 'translateX(-' + REVEAL_WIDTH + 'px)';
      const del = r.parentElement.querySelector('.tx-del');
      if (del) del.style.opacity = '1';
      window.__xpOpenRow = r;
    } else {
      closeRow(r);
    }
  };
  container.addEventListener('touchend', end, { passive: true });
  container.addEventListener('touchcancel', end, { passive: true });

  container.addEventListener('click', (e) => {
    const more = e.target.closest && e.target.closest('#tx-show-more');
    if (more) { visibleCount += PAGE_SIZE; render(); return; }
    const btn = e.target.closest && e.target.closest('.delete-trigger, .tx-row-delete');
    if (btn) {
      e.stopPropagation();
      confirmDeleteTransaction(btn.getAttribute('data-id'));
      return;
    }
    const tappedRow = e.target.closest && e.target.closest('.swipe-row');
    if (tappedRow && !window.__xpOpenRow) {
      const txId = tappedRow.getAttribute('data-id');
      let found = null;
      for (const g of (data.groups || [])) {
        for (const it of (g.items || [])) {
          if (it.id === txId) { found = it; break; }
        }
        if (found) break;
      }
      if (found && window.__stitchConfirm) {
        const dStr = found.date ? new Date(found.date).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '';
        window.__stitchConfirm({
          variant: 'info',
          title: found.title || 'Transaction Details',
          message: (found.kind === 'income' ? 'Income' : 'Expense') + ' · ' + found.amount + '\\nCategory: ' + (found.categoryName || 'Uncategorized') + (dStr ? ('\\nDate: ' + dStr) : ''),
          confirmLabel: 'Delete',
          cancelLabel: 'Close',
          onConfirm: function() { confirmDeleteTransaction(found.id); }
        });
      }
    }
  });
})();

// --- Filter & Search Listeners ---
typeTabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    typeFilter = btn.getAttribute('data-type-filter') || 'All';
    try { sessionStorage.setItem('xpense:txTypeFilter', typeFilter); } catch (e) {}
    visibleCount = PAGE_SIZE;
    syncTypeTabs();
    renderChips();
    render();
  });
});

if (searchInput) {
  searchInput.addEventListener('input', (event) => {
    search = event.target.value || '';
    if (clearSearchBtn) clearSearchBtn.classList.toggle('hidden', !search.trim());
    visibleCount = PAGE_SIZE;
    renderChips();
    render();
  });
}

if (clearSearchBtn && searchInput) {
  clearSearchBtn.addEventListener('click', () => {
    search = '';
    searchInput.value = '';
    clearSearchBtn.classList.add('hidden');
    visibleCount = PAGE_SIZE;
    renderChips();
    render();
    searchInput.focus();
  });
}

if (dateFilterBtn) {
  dateFilterBtn.addEventListener('click', () => {
    if (window.__stitchDatePicker) {
      window.__stitchDatePicker({
        value: selectedDate || '',
        title: 'Filter by Date',
        showPresets: true,
        clearable: true,
        onSelect: (iso) => {
          selectedDate = iso;
          visibleCount = PAGE_SIZE;
          syncDateButton();
          renderChips();
          render();
        },
        onClear: () => {
          selectedDate = null;
          visibleCount = PAGE_SIZE;
          syncDateButton();
          renderChips();
          render();
        }
      });
    }
  });
}

if (clearDateBtn) {
  clearDateBtn.addEventListener('click', () => {
    selectedDate = null;
    visibleCount = PAGE_SIZE;
    syncDateButton();
    renderChips();
    render();
  });
}

document.addEventListener('xpense:theme-changed', () => {
  syncTypeTabs();
  renderChips();
  render();
});

syncTypeTabs();
syncDateButton();
renderChips();
render();
`;
}
