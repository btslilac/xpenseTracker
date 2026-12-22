import { sharedScript } from './shared'

export function addCategoryScript() {
  return `
${sharedScript()}
const data = window.__STITCH_DATA__ || {};
const isEdit = !!data.category;

let currentType = isEdit
  ? (data.category.type === 'income' ? 'income' : 'expense')
  : (data.routeParams?.defaultType === 'income' ? 'income' : 'expense');
const resolveIconId = (raw) => window.__xpResolveIconId ? window.__xpResolveIconId(raw) : (raw || 'expense.food.restaurants');
let selectedIcon = isEdit
  ? resolveIconId(data.category.icon)
  : (currentType === 'income' ? 'income.employment.salary' : 'expense.food.restaurants');
let selectedColor = isEdit ? data.category.color : (currentType === 'income' ? '#2E7D32' : '#E65100');
let activeIconGroup = currentType === 'income' ? 'income' : 'all';
let iconSearchQuery = '';
let userLockedIcon = isEdit;
let userLockedColor = isEdit;

const POPULAR_EXPENSE_IDS = [
  'expense.food.groceries',
  'expense.transport.fuel',
  'expense.housing.rent',
  'expense.bills.internet',
  'expense.bills.mobile',
  'expense.health.pharmacy',
  'expense.transport.public',
  'expense.food.restaurants',
];
const POPULAR_INCOME_IDS = [
  'income.employment.salary',
  'income.business.revenue',
  'income.business.freelance',
  'income.business.sidehustle',
  'income.investments.dividends',
  'income.investments.rental',
];

const showError = (message) => {
  const nameInput = document.getElementById('name-input');
  if (nameInput) {
    nameInput.classList.add('border-error', 'ring-1', 'ring-error');
    nameInput.classList.remove('border-outline-variant/60');
    nameInput.style.animation = 'shake 0.4s cubic-bezier(.36,.07,.19,.97) both';
    setTimeout(() => { nameInput.style.animation = ''; }, 400);
  }
  if (window.__stitchToast) {
    window.__stitchToast(message, 'error', 3600);
  } else if (window.__stitchAlert) {
    window.__stitchAlert(message, 'Notice', 'error');
  }
};

const submitButton = [...document.querySelectorAll('button')].find(btn => ['Create Category', 'Update Category'].includes(window.__stitchText(btn)));
const nameInput = document.getElementById('name-input');
const typeButtons = [...document.querySelectorAll('button')].filter(btn => ['Expense', 'Income'].includes(window.__stitchText(btn)));
const colorButtons = document.querySelectorAll('button[data-color]');
const iconPreviewBox = document.getElementById('selected-icon-preview-box');
const iconPreviewLabel = document.getElementById('selected-icon-preview-label');
const iconCountBadge = document.getElementById('icon-count-badge');
const iconSearchInput = document.getElementById('icon-search-input');
const iconSearchClear = document.getElementById('icon-search-clear');
const iconGroupChips = document.getElementById('icon-group-chips');
const iconPickerGrid = document.getElementById('icon-picker-grid');
const iconPickerEmpty = document.getElementById('icon-picker-empty');
const nameLeadingIcon = document.getElementById('name-leading-icon');
const suggestionsHeading = document.getElementById('name-suggestions-heading');
const suggestionsChips = document.getElementById('name-suggestions-chips');
const catalog = window.__xpIconCatalog || { groups: [], items: [] };
const escCat = window.__stitchEscape || ((v) => String(v == null ? '' : v));

const syncTypeButtons = () => {
  typeButtons.forEach(btn => {
    const text = window.__stitchText(btn).toLowerCase();
    const isActive = text === currentType;
    btn.className = 'no-min-touch flex-1 py-2.5 px-4 rounded-lg font-label-sm text-xs font-bold transition-all duration-150 flex items-center justify-center';
    btn.style.backgroundColor = '';
    btn.style.color = '';
    if (isActive) {
      if (currentType === 'income') {
        btn.style.backgroundColor = 'var(--fin-income, #16a34a)';
        btn.style.color = '#ffffff';
      } else {
        btn.style.backgroundColor = 'var(--action-primary, #4f46e5)';
        btn.style.color = 'var(--action-primary-text, #ffffff)';
      }
    } else {
      btn.style.color = 'var(--text-secondary)';
    }
  });
};

const syncIconPreview = () => {
  const entry = (catalog.items || []).find((it) => it.id === selectedIcon);
  const rendered = window.__xpRenderIcon ? window.__xpRenderIcon(selectedIcon, 22) : '';
  if (iconPreviewBox) {
    iconPreviewBox.innerHTML = rendered;
    iconPreviewBox.style.backgroundColor = selectedColor + '22';
    iconPreviewBox.style.color = selectedColor;
    iconPreviewBox.style.borderColor = selectedColor + '55';
  }
  if (nameLeadingIcon && rendered) {
    nameLeadingIcon.innerHTML = window.__xpRenderIcon ? window.__xpRenderIcon(selectedIcon, 19) : '';
    nameLeadingIcon.style.color = selectedColor;
  }
  if (iconPreviewLabel) {
    iconPreviewLabel.textContent = entry ? entry.label : 'Selected Icon';
  }
};

const computeNameSuggestions = (rawName) => {
  const items = catalog.items || [];
  const q = String(rawName || '').trim().toLowerCase().replace(/[^a-z0-9\\s]+/g, ' ').trim();
  if (!q) {
    const ids = currentType === 'income' ? POPULAR_INCOME_IDS : POPULAR_EXPENSE_IDS;
    return ids.map((id) => items.find((it) => it.id === id)).filter(Boolean);
  }
  const tokens = q.split(/\\s+/).filter(Boolean);
  const scored = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const lbl = String(it.label || '').toLowerCase();
    const kw = String(it.keywords || '').toLowerCase();
    let score = 0;
    if (lbl === q) score += 120;
    else if (lbl.startsWith(q)) score += 85;
    else if (lbl.includes(q)) score += 60;
    if (kw.includes(q)) score += 50;
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t];
      if (tok.length < 2) continue;
      if (lbl.split(/\\s+/).some((w) => w.startsWith(tok))) score += 32;
      else if (kw.split(/\\s+/).some((w) => w.startsWith(tok))) score += 24;
      else if (lbl.includes(tok) || kw.includes(tok)) score += 12;
    }
    if (score > 0) {
      if (it.kind === currentType) score += 28;
      else if (it.kind === 'operation') score += 8;
      scored.push({ item: it, score });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 0) {
    return scored.slice(0, 6).map((s) => s.item);
  }
  // Fallback when custom name doesn't match a keyword yet: show top options for current type
  const fallbackIds = currentType === 'income' ? POPULAR_INCOME_IDS : POPULAR_EXPENSE_IDS;
  return fallbackIds.slice(0, 5).map((id) => items.find((it) => it.id === id)).filter(Boolean);
};

const renderNameSuggestions = () => {
  if (!suggestionsChips) return;
  const typed = nameInput ? nameInput.value.trim() : '';
  if (suggestionsHeading) {
    suggestionsHeading.textContent = typed
      ? ('Suggested Options for "' + (typed.length > 22 ? typed.slice(0, 22) + '…' : typed) + '"')
      : (currentType === 'income' ? 'Popular Income Options' : 'Popular Expense Options');
  }
  const suggestions = computeNameSuggestions(typed);
  suggestionsChips.innerHTML = suggestions.map((it) => {
    const active = it.id === selectedIcon;
    const chipStyle = active
      ? ('background-color: ' + selectedColor + '20; color: ' + selectedColor + '; border: 1.5px solid ' + selectedColor + '; box-shadow: var(--btn-pop-shadow);')
      : 'background-color: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-primary); border: 1px solid transparent; box-shadow: var(--btn-pop-shadow);';
    return '<button type="button" data-suggest-id="' + escCat(it.id) + '" class="no-min-touch inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-95" style="' + chipStyle + '">' +
      (window.__xpRenderIcon ? window.__xpRenderIcon(it.id, 16) : '') +
      '<span>' + escCat(it.label) + '</span>' +
    '</button>';
  }).join('');

  suggestionsChips.querySelectorAll('[data-suggest-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-suggest-id');
      const entry = (catalog.items || []).find((it) => it.id === id);
      if (!entry) return;
      selectedIcon = entry.id;
      userLockedIcon = true;
      if (!userLockedColor && entry.color) {
        selectedColor = entry.color;
        syncColorSelection();
      }
      if (nameInput) {
        const cur = nameInput.value.trim();
        if (!cur || entry.label.toLowerCase().startsWith(cur.toLowerCase())) {
          nameInput.value = entry.label;
        }
      }
      syncIconSelection();
      renderNameSuggestions();
    });
  });
};

const renderIconGroupChips = () => {
  if (!iconGroupChips) return;
  const groups = [{ id: 'all', label: 'All' }].concat(catalog.groups || []);
  iconGroupChips.innerHTML = groups.map((g) => {
    const active = g.id === activeIconGroup;
    return '<button type="button" data-icon-group="' + escCat(g.id) + '" class="no-min-touch shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all active:scale-95" style="' +
      (active
        ? 'background: var(--action-primary); color: var(--action-primary-text); box-shadow: var(--btn-primary-shadow);'
        : 'background: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-secondary); box-shadow: var(--btn-pop-shadow);') +
      '">' + escCat(g.label) + '</button>';
  }).join('');
  iconGroupChips.querySelectorAll('[data-icon-group]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeIconGroup = btn.getAttribute('data-icon-group') || 'all';
      renderIconGroupChips();
      syncIconSelection();
    });
  });
};

const syncIconSelection = () => {
  syncIconPreview();
  if (!iconPickerGrid) return;
  const q = iconSearchQuery.trim().toLowerCase();
  const filtered = (catalog.items || []).filter((item) => {
    const matchesGroup = activeIconGroup === 'all' || item.group === activeIconGroup;
    if (!matchesGroup) return false;
    if (!q) return true;
    return (item.label + ' ' + item.keywords + ' ' + item.id).toLowerCase().includes(q);
  });

  if (iconCountBadge) {
    iconCountBadge.textContent = filtered.length + ' ' + (filtered.length === 1 ? 'icon' : 'icons');
  }
  if (iconPickerEmpty) {
    iconPickerEmpty.classList.toggle('hidden', filtered.length > 0);
  }
  iconPickerGrid.classList.toggle('hidden', filtered.length === 0);

  iconPickerGrid.innerHTML = filtered.map((item) => {
    const isActive = item.id === selectedIcon;
    const style = isActive
      ? 'background-color: ' + selectedColor + '22; color: ' + selectedColor + '; border: 1.5px solid ' + selectedColor + '; box-shadow: var(--btn-pop-shadow);'
      : 'background-color: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-primary); border: 1px solid transparent; box-shadow: var(--btn-pop-shadow);';
    return '<button type="button" data-icon="' + escCat(item.id) + '" title="' + escCat(item.label) + '" aria-label="' + escCat(item.label) + '" aria-pressed="' + String(isActive) + '" class="no-min-touch flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-xl transition-all active:scale-95" style="' + style + '">' +
      (window.__xpRenderIcon ? window.__xpRenderIcon(item.id, 20) : '') +
      '<span class="text-[9px] font-semibold truncate max-w-full leading-tight" style="color: var(--text-secondary);">' + escCat(item.label.split(' ')[0]) + '</span>' +
    '</button>';
  }).join('');

  iconPickerGrid.querySelectorAll('button[data-icon]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedIcon = btn.getAttribute('data-icon') || selectedIcon;
      userLockedIcon = true;
      syncIconSelection();
      renderNameSuggestions();
    });
  });
};

const syncColorSelection = () => {
  colorButtons.forEach(btn => {
    const color = btn.getAttribute('data-color');
    const isActive = color.toLowerCase() === selectedColor.toLowerCase();
    
    btn.innerHTML = isActive ? '<span class="material-symbols-outlined text-white text-[20px]">check</span>' : '';
    btn.className = 'w-[44px] h-[44px] rounded-full shrink-0 flex items-center justify-center snap-center transition-all m-1';
    
    if (isActive) {
      btn.classList.add('ring-2', 'ring-primary', 'ring-offset-2', 'ring-offset-surface-container-lowest', 'shadow-md', 'scale-110');
    } else {
      btn.classList.add('shadow-sm', 'hover:scale-105');
    }
    btn.style.backgroundColor = color;
  });
};

// Event Listeners
typeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    currentType = window.__stitchText(btn).toLowerCase();
    syncTypeButtons();
    if (!userLockedIcon) {
      selectedIcon = currentType === 'income' ? 'income.employment.salary' : 'expense.food.restaurants';
    }
    if (!userLockedColor) {
      selectedColor = currentType === 'income' ? '#2E7D32' : '#E65100';
      syncColorSelection();
    }
    if (currentType === 'income' && activeIconGroup === 'all') {
      activeIconGroup = 'income';
      renderIconGroupChips();
    } else if (currentType === 'expense' && activeIconGroup === 'income') {
      activeIconGroup = 'all';
      renderIconGroupChips();
    }
    syncIconSelection();
    renderNameSuggestions();
  });
});

if (nameInput) {
  nameInput.addEventListener('input', () => {
    const typed = nameInput.value.trim();
    if (typed && !userLockedIcon) {
      const matches = computeNameSuggestions(typed);
      if (matches.length > 0) {
        selectedIcon = matches[0].id;
        if (!userLockedColor && matches[0].color) {
          selectedColor = matches[0].color;
          syncColorSelection();
        }
        syncIconSelection();
      }
    }
    renderNameSuggestions();
  });
}

if (iconSearchInput) {
  iconSearchInput.addEventListener('input', (e) => {
    iconSearchQuery = e.target.value || '';
    if (iconSearchClear) iconSearchClear.classList.toggle('hidden', !iconSearchQuery.trim());
    syncIconSelection();
  });
}

if (iconSearchClear && iconSearchInput) {
  iconSearchClear.addEventListener('click', () => {
    iconSearchQuery = '';
    iconSearchInput.value = '';
    iconSearchClear.classList.add('hidden');
    syncIconSelection();
    iconSearchInput.focus();
  });
}

renderIconGroupChips();

colorButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    selectedColor = btn.getAttribute('data-color') || selectedColor;
    userLockedColor = true;
    syncColorSelection();
    syncIconSelection();
    renderNameSuggestions();
  });
});

if (submitButton && nameInput) {
  submitButton.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (!name) {
      showError('Please enter a category name');
      return;
    }
    window.__stitchPost({
      type: isEdit ? 'category.update' : 'category.create',
      id: isEdit ? data.category.id : undefined,
      name,
      icon: selectedIcon,
      color: selectedColor,
      categoryType: currentType
    });
  });
}

const backButton = document.querySelector('header button');
if (backButton) {
  backButton.addEventListener('click', () => window.__stitchPost({ type: 'back' }));
}

// Initialize UI
if(isEdit) {
  const heading = document.querySelector('header h1');
  if(heading) heading.innerText = 'Edit Category';
  if(submitButton) submitButton.innerText = 'Update Category';
  if(nameInput) nameInput.value = data.category.name;
}

syncTypeButtons();
syncIconSelection();
syncColorSelection();
renderNameSuggestions();
`
}

export function addExpenseScript() {
  return `
${sharedScript()}
const data=window.__STITCH_DATA__||{categories:[]};
const escape=window.__stitchEscape;
let type='expense';
const categoriesByType={
  expense:(data.categories||[]).filter((item)=>item.type==='expense'),
  income:(data.categories||[]).filter((item)=>item.type==='income'),
};
const selectedByType={
  expense:categoriesByType.expense[0]?.name||'',
  income:categoriesByType.income[0]?.name||'',
};

// Calendar Logic
let selectedDate = new Date();
let currentViewDate = new Date(selectedDate);
let confirmedDate = new Date(selectedDate);

const formatDate = (date) => {
  return date.toISOString();
};

const updateDateDisplay = () => {
  const display = document.getElementById('date-display');
  if (display) {
    const options = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
    display.innerText = confirmedDate.toLocaleDateString(undefined, options);
  }
};

const typeButtons=[...document.querySelectorAll('.tx-type-btn')];
const pageTitleNode=document.getElementById('add-page-title');
const typePillNode=document.getElementById('add-type-pill');
const selectedCategoryBadge=document.getElementById('selected-category-badge');
const categoryGrid=document.getElementById('expense-category-grid');
const toggleCategoriesBtn=document.getElementById('toggle-categories-btn');
const categorySearch=document.getElementById('category-search');
const recentWrap=document.getElementById('recent-categories');
const getCollapsedCategoryLimit=()=>{
  const w=window.innerWidth||0;
  if(w>=768) return Infinity;
  if(w>=640) return 8;
  return 6;
};
let categoriesExpanded=false;
const recentKey=()=>'xp_recent_categories_'+type;
const getRecents=()=>{try{return JSON.parse(localStorage.getItem(recentKey())||'[]');}catch(e){return [];}};
const pushRecent=(name)=>{try{const list=[name].concat(getRecents().filter((n)=>n!==name)).slice(0,4);localStorage.setItem(recentKey(),JSON.stringify(list));}catch(e){}};
const renderRecents=()=>{
  if(!recentWrap) return;
  const names=getRecents().filter((n)=>(categoriesByType[type]||[]).some((c)=>c.name===n));
  recentWrap.classList.toggle('hidden',names.length===0);
  recentWrap.innerHTML=names.length?'<span class="text-[10px] font-bold uppercase tracking-wider text-outline shrink-0">Recent</span>'+names.map((n)=>{
    const isSel=n===selectedByType[type];
    return '<button type="button" data-recent="'+escape(n)+'" class="no-min-touch whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold border active:scale-95 transition-all '+(isSel?'bg-primary text-on-primary border-primary':'bg-surface-container text-on-surface border-transparent')+'">'+escape(n)+'</button>';
  }).join(''):'';
  recentWrap.querySelectorAll('[data-recent]').forEach((b)=>b.addEventListener('click',()=>{selectedByType[type]=b.getAttribute('data-recent');if(categorySearch)categorySearch.value='';renderCategories();}));
};
const saveButton=document.getElementById('save-transaction-btn') || [...document.querySelectorAll('button')].find((node)=>['Save Expense','Save Income'].includes(window.__stitchText(node)));
const saveLabelNode=document.getElementById('save-transaction-label');

const getAdaptiveCategoryPalette=(hexColor,fallbackBg,fallbackFg)=>{
  const isDark=document.documentElement.classList.contains('dark');
  const clean=String(hexColor||'').replace('#','').trim();
  if(!/^[0-9a-fA-F]{6}$/.test(clean)){
    if(!isDark) return {bg:fallbackBg||'#eef2ff',fg:fallbackFg||'#4338ca'};
    return {bg:'rgba(148, 163, 184, 0.2)',fg:'#e2e8f0'};
  }
  let r=parseInt(clean.slice(0,2),16),g=parseInt(clean.slice(2,4),16),b=parseInt(clean.slice(4,6),16);
  if(!isDark) return {bg:'rgba('+r+','+g+','+b+',0.14)',fg:'#'+clean};
  const lum=(0.299*r+0.587*g+0.114*b)/255;
  if(lum<0.56){
    const lift=Math.min(0.74,Math.max(0.42,0.72-lum));
    r=Math.round(r+(255-r)*lift); g=Math.round(g+(255-g)*lift); b=Math.round(b+(255-b)*lift);
  }
  const bright='#'+[r,g,b].map((v)=>Math.min(255,Math.max(0,v)).toString(16).padStart(2,'0')).join('');
  return {bg:'rgba('+r+','+g+','+b+',0.22)',fg:bright};
};

const syncTypeButtons=()=>{
  const isIncome=type==='income';
  typeButtons.forEach((button)=>{
    const btnType=(button.getAttribute('data-tx-type')||window.__stitchText(button)).toLowerCase();
    const active=btnType===type;
    button.setAttribute('aria-selected',String(active));
    button.className='tx-type-btn flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-bold transition-all active:scale-[0.98]';
    button.style.backgroundColor='';
    button.style.color='';
    if(active){
      if(btnType==='income'){
        button.classList.add('shadow-sm');
        button.style.backgroundColor='var(--fin-income, #15803d)';
        button.style.color='#ffffff';
      }else{
        button.classList.add('bg-surface-container-lowest','text-on-surface','shadow-sm');
      }
    }else{
      button.classList.add('text-on-surface-variant');
    }
  });
  if(pageTitleNode) pageTitleNode.textContent=isIncome?'Add Income':'Add Expense';
  if(typePillNode){
    typePillNode.textContent=isIncome?'Income':'Expense';
    typePillNode.style.backgroundColor=isIncome?'var(--fin-income-bg)':'var(--primary-container)';
    typePillNode.style.color=isIncome?'var(--fin-income)':'var(--on-primary-container)';
  }
  if(saveLabelNode){
    saveLabelNode.textContent=isIncome?'Save Income':'Save Expense';
  }else if(saveButton){
    saveButton.textContent=isIncome?'Save Income':'Save Expense';
  }
  if(saveButton){
    saveButton.style.backgroundColor=isIncome?'var(--fin-income, #15803d)':'';
    saveButton.style.color=isIncome?'#ffffff':'';
  }
};

const renderCategories=()=>{
  if(!categoryGrid) return;
  const total=(categoriesByType[type]||[]).length;
  if(categorySearch&&categorySearch.parentElement) categorySearch.parentElement.classList.toggle('hidden',total<=8);
  renderRecents();
  const q=((categorySearch&&categorySearch.value)||'').trim().toLowerCase();
  const items=(categoriesByType[type]||[]).filter((i)=>!q||String(i.name).toLowerCase().includes(q));
  if(!selectedByType[type] && items[0]){
    selectedByType[type]=items[0].name;
  }
  if(selectedCategoryBadge){
    selectedCategoryBadge.textContent=selectedByType[type]||'Select one';
  }
  if(items.length===0){
    categoryGrid.innerHTML='<div class="col-span-full rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-5 text-center text-sm text-on-surface-variant">No '+escape(type)+' categories found.</div>';
    if(toggleCategoriesBtn) toggleCategoriesBtn.classList.add('hidden');
    return;
  }
  const collapsedLimit=getCollapsedCategoryLimit();
  const canCollapse=!q && Number.isFinite(collapsedLimit) && items.length>collapsedLimit;
  let visibleItems=items;
  if(canCollapse && !categoriesExpanded){
    visibleItems=items.slice(0,collapsedLimit);
    const selectedItem=items.find((i)=>i.name===selectedByType[type]);
    if(selectedItem && !visibleItems.some((i)=>i.name===selectedItem.name)){
      visibleItems=visibleItems.slice(0,collapsedLimit-1).concat([selectedItem]);
    }
  }
  if(toggleCategoriesBtn){
    if(canCollapse){
      const hiddenCount=items.length-collapsedLimit;
      toggleCategoriesBtn.classList.remove('hidden');
      toggleCategoriesBtn.setAttribute('aria-expanded',String(categoriesExpanded));
      toggleCategoriesBtn.innerHTML=categoriesExpanded
        ? '<span>Show fewer categories</span><span class="material-symbols-outlined text-[18px]">expand_less</span>'
        : '<span>Show all '+items.length+' categories (+'+hiddenCount+' more)</span><span class="material-symbols-outlined text-[18px]">expand_more</span>';
    }else{
      toggleCategoriesBtn.classList.add('hidden');
    }
  }
  categoryGrid.innerHTML=visibleItems.map((item)=>{
    const selected=item.name===selectedByType[type];
    const pal=getAdaptiveCategoryPalette(item.foreground,item.background,item.foreground);
    const tileClasses=selected
      ? 'flex min-h-[88px] w-full min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] px-2 py-2.5 shadow-sm transition-all active:scale-95'
      : 'flex min-h-[88px] w-full min-w-0 flex-col items-center justify-center gap-2 rounded-2xl bg-surface-container-low border border-transparent px-2 py-2.5 hover:bg-surface-container transition-all active:scale-95';
    const tileStyle=selected
      ? 'background-color:'+pal.bg+';border-color:'+pal.fg+';'
      : '';
    const iconWrapStyle=selected
      ? 'background-color:'+pal.fg+';color:#ffffff;'
      : 'background-color:'+pal.bg+';color:'+pal.fg+';';
    const iconFill=selected ? 'font-variation-settings: "FILL" 1;' : '';
    return \`
      <button type="button" class="\${tileClasses}" style="\${tileStyle}" data-category-name="\${escape(item.name)}" aria-pressed="\${selected}">
        <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors" style="\${iconWrapStyle}">
          \${window.__xpRenderIcon ? window.__xpRenderIcon(item.icon, 20) : ('<span class="material-symbols-outlined text-[19px] leading-none" style="' + iconFill + '">' + escape(item.icon) + '</span>')}
        </span>
        <span class="w-full text-center text-[11px] font-semibold leading-tight text-on-surface line-clamp-2 break-words">\${escape(item.name)}</span>
      </button>\`;
  }).join('');
  categoryGrid.querySelectorAll('[data-category-name]').forEach((button)=>{
    button.addEventListener('click',()=>{
      selectedByType[type]=button.getAttribute('data-category-name')||selectedByType[type];
      renderCategories();
    });
  });
};

typeButtons.forEach((button)=>{
  button.addEventListener('click',()=>{
    if(categorySearch) categorySearch.value='';
    categoriesExpanded=false;
    type=(button.getAttribute('data-tx-type')||window.__stitchText(button)).toLowerCase();
    syncTypeButtons();
    renderCategories();
  });
});

if(toggleCategoriesBtn){
  toggleCategoriesBtn.addEventListener('click',()=>{
    categoriesExpanded=!categoriesExpanded;
    renderCategories();
  });
}

let lastViewportLimit=getCollapsedCategoryLimit();
window.addEventListener('resize',()=>{
  const nextLimit=getCollapsedCategoryLimit();
  if(nextLimit!==lastViewportLimit){
    lastViewportLimit=nextLimit;
    renderCategories();
  }
});

document.addEventListener('xpense:theme-changed',()=>{
  syncTypeButtons();
  renderCategories();
});

// Initialize UI
syncTypeButtons();
renderCategories();
updateDateDisplay();

if(categorySearch){ categorySearch.addEventListener('input',()=>renderCategories()); }

// Predictable amount entry: digits + one decimal point (max 2 dp), grouped with commas.
const sanitizeAmount=(raw)=>{
  let s=String(raw||'').replace(/[^0-9.]/g,'');
  const firstDot=s.indexOf('.');
  if(firstDot!==-1){ s=s.slice(0,firstDot+1)+s.slice(firstDot+1).replace(/\\./g,'').slice(0,2); }
  let intPart=firstDot===-1?s:s.slice(0,firstDot);
  const decPart=firstDot===-1?'':s.slice(firstDot);
  intPart=intPart.replace(/^0+(?=\\d)/,'').slice(0,12);
  return intPart.replace(/\\B(?=(\\d{3})+(?!\\d))/g,',')+decPart;
};

const amountInput=document.getElementById('amount-input') || document.querySelector('input[inputmode="decimal"]') || document.querySelector('input[type="number"]');
const clearAmountBtn=document.getElementById('clear-amount-btn');
const syncClearAmountBtn=()=>{
  if(!clearAmountBtn || !amountInput) return;
  clearAmountBtn.classList.toggle('hidden',!String(amountInput.value||'').trim());
};
if(amountInput){
  amountInput.addEventListener('input',()=>{
    const prev=amountInput.value;
    const caret=amountInput.selectionStart;
    const next=sanitizeAmount(prev);
    if(next!==prev){
      const digitsBefore=caret!=null?prev.slice(0,caret).replace(/[^0-9.]/g,'').length:null;
      amountInput.value=next;
      if(digitsBefore!=null && amountInput.setSelectionRange){
        let pos=0,seen=0;
        while(pos<next.length && seen<digitsBefore){
          if(/[0-9.]/.test(next[pos])) seen++;
          pos++;
        }
        try{ amountInput.setSelectionRange(pos,pos); }catch(e){}
      }
    }
    syncClearAmountBtn();
  });
  const originalPlaceholder=amountInput.placeholder;
  const clearInput=()=>{
    if(amountInput.value==='0') amountInput.value='';
    amountInput.placeholder='';
  };
  amountInput.addEventListener('focus',clearInput);
  amountInput.addEventListener('blur',()=>amountInput.placeholder=originalPlaceholder);
  if(document.activeElement===amountInput) clearInput();
}
if(clearAmountBtn && amountInput){
  clearAmountBtn.addEventListener('click',()=>{
    amountInput.value='';
    syncClearAmountBtn();
    amountInput.focus();
  });
}
document.querySelectorAll('[data-quick-amount]').forEach((chip)=>{
  chip.addEventListener('click',()=>{
    if(!amountInput) return;
    const add=Number(chip.getAttribute('data-quick-amount')||0);
    const cur=Number(String(amountInput.value||'0').replace(/,/g,''))||0;
    amountInput.value=sanitizeAmount(String(cur+add));
    syncClearAmountBtn();
  });
});

const noteInput=document.getElementById('note-input') || [...document.querySelectorAll('input[type="text"]')].pop();

// Prefill support (from SMS detection or budget overrun)
if(stitchData.prefill || stitchData.prefillAmount){
  const prefillAmt = (stitchData.prefill && stitchData.prefill.amount) || stitchData.prefillAmount;
  const prefillNote = (stitchData.prefill && stitchData.prefill.note) || stitchData.prefillNote;
  if(prefillAmt && amountInput){
    amountInput.value = sanitizeAmount(String(prefillAmt));
    syncClearAmountBtn();
  }
  if(prefillNote && noteInput){
    noteInput.value = prefillNote;
  }
}

// Date Picker Triggers
const dateTrigger = document.getElementById('date-trigger');
if (dateTrigger) {
  dateTrigger.onclick = () => {
    const isoVal = confirmedDate.getFullYear() + '-' + String(confirmedDate.getMonth() + 1).padStart(2, '0') + '-' + String(confirmedDate.getDate()).padStart(2, '0');
    if (window.__stitchDatePicker) {
      window.__stitchDatePicker({
        value: isoVal,
        title: 'Transaction Date',
        showPresets: true,
        onSelect: (iso) => {
          const picked = new Date(iso + 'T12:00:00');
          const now = new Date();
          confirmedDate = new Date(picked.getFullYear(), picked.getMonth(), picked.getDate(), now.getHours(), now.getMinutes(), now.getSeconds());
          updateDateDisplay();
        }
      });
    }
  };
}

if(saveButton){
  let submitting=false;
  const unlockSave=()=>{ submitting=false; saveButton.disabled=false; saveButton.style.opacity=''; };
  saveButton.addEventListener('click',()=>{
    if(submitting) return;
    const activeCategory=selectedByType[type] || categoriesByType[type][0]?.name || '';
    const cleanAmount = window.__stitchParseNumeric ? window.__stitchParseNumeric(amountInput && amountInput.value) : Number(String((amountInput && amountInput.value) || 0).replace(/,/g, ''));
    if(!(cleanAmount>0)){
      if(amountInput){ amountInput.classList.add('xp-shake'); setTimeout(()=>amountInput.classList.remove('xp-shake'),400); amountInput.focus(); }
      if(window.__stitchToast) window.__stitchToast('Enter an amount greater than zero');
      return;
    }
    submitting=true; saveButton.disabled=true; saveButton.style.opacity='0.6';
    pushRecent(activeCategory);
    // If the save fails the page stays put: release the lock but keep every field as typed.
    setTimeout(unlockSave,3500);
    window.__stitchPost({
      type:'transaction.create',
      amount:cleanAmount,
      date:formatDate(confirmedDate),
      note:noteInput&&noteInput.value||'',
      category:activeCategory,
      transactionType:type
    });
  });
}

const backButton=document.querySelector('header button');
if(backButton){
  backButton.addEventListener('click',()=>window.__stitchPost({type:'back'}));
}
`
}
