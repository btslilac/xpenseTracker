import { sharedScript } from './shared'

export function personalInfoScript() {
  return `
${sharedScript()}
const data = window.__STITCH_DATA__ || {};
const fullNameInput = document.getElementById('full-name-input');
const emailInput = document.getElementById('email-input');
const phoneInput = document.getElementById('phone-input');
const dobDisplay = document.getElementById('dob-display');
const dateTrigger = document.getElementById('date-trigger');
const saveBtn = document.getElementById('btn-save-profile') || [...document.querySelectorAll('button')].find((node) => window.__stitchText(node) === 'Save Changes');
const saveLabel = document.getElementById('btn-save-profile-label');
const unsavedPill = document.getElementById('pi-unsaved-pill');
const heroName = document.getElementById('pi-hero-name');
const heroEmail = document.getElementById('pi-hero-email');
const memberSinceEl = document.getElementById('pi-member-since');
const completenessPill = document.getElementById('pi-completeness-pill');
const avatarBtn = document.getElementById('btn-pi-avatar');
const changePhotoBtn = document.getElementById('btn-pi-change-photo');
const resetPwBtn = document.getElementById('btn-pi-reset-password');
const signoutAllBtn = document.getElementById('btn-pi-signout-all');
const currencyBtn = document.getElementById('btn-pi-currency');
const currencyLabelEl = document.getElementById('pi-currency-label');
const weekBtns = document.querySelectorAll('[data-week-start]');
const payMethodBtns = document.querySelectorAll('[data-pay-method]');
const mpesaInput = document.getElementById('mpesa-number-input');
const incomeGoalInput = document.getElementById('income-goal-input');
const savingsGoalInput = document.getElementById('savings-goal-input');
const savingsRatePill = document.getElementById('pi-savings-rate-pill');
const nokNameInput = document.getElementById('nok-name-input');
const nokPhoneInput = document.getElementById('nok-phone-input');
const nokRelInput = document.getElementById('nok-relationship-input');
const providersList = document.getElementById('pi-providers-list');
const lastSignInEl = document.getElementById('pi-last-signin');
const wrapFullName = document.getElementById('wrap-full-name');
const wrapPhone = document.getElementById('wrap-phone');
const wrapMpesa = document.getElementById('wrap-mpesa-number');
const wrapNokPhone = document.getElementById('wrap-nok-phone');
const errFullName = document.getElementById('err-full-name');
const errPhone = document.getElementById('err-phone');
const errMpesa = document.getElementById('err-mpesa-number');
const errNokPhone = document.getElementById('err-nok-phone');

const CURRENCY_OPTIONS = [
  { value: 'KES', label: 'KES — Kenyan Shilling', subtitle: 'Default for Kenya & M-PESA (KSh)', icon: 'payments' },
  { value: 'USD', label: 'USD — US Dollar', subtitle: 'United States Dollar ($)', icon: 'attach_money' },
  { value: 'UGX', label: 'UGX — Ugandan Shilling', subtitle: 'Ugandan Shilling (USh)', icon: 'payments' },
  { value: 'TZS', label: 'TZS — Tanzanian Shilling', subtitle: 'Tanzanian Shilling (TSh)', icon: 'payments' },
  { value: 'EUR', label: 'EUR — Euro', subtitle: 'European Euro (€)', icon: 'euro' },
  { value: 'GBP', label: 'GBP — British Pound', subtitle: 'British Pound Sterling (£)', icon: 'currency_pound' }
];

const parseNum = (v) => (window.__stitchParseNumeric ? window.__stitchParseNumeric(v) : (parseFloat(String(v || '0').replace(/,/g, '')) || 0));
const fmtCommas = (v) => (window.__stitchFormatCommas ? window.__stitchFormatCommas(v) : String(v || ''));

const initialName = String(data.fullName || '').trim();
const initialPhone = String(data.phoneNumber || '').trim();
const initialCurrency = String(data.currency || 'KES').toUpperCase();
const initialWeekStart = data.weekStartDay === 'sunday' ? 'sunday' : 'monday';
const initialPayMethod = ['MPESA', 'Cash', 'Bank', 'Card'].indexOf(data.defaultPaymentMethod) !== -1 ? data.defaultPaymentMethod : 'MPESA';
const initialMpesa = String(data.mpesaNumber || '').trim();
const initialIncomeGoal = Number(data.monthlyIncomeGoal) || 0;
const initialSavingsGoal = Number(data.savingsGoal) || 0;
const initialNokName = String((data.emergencyContact && data.emergencyContact.name) || '').trim();
const initialNokPhone = String((data.emergencyContact && data.emergencyContact.phone) || '').trim();
const initialNokRel = String((data.emergencyContact && data.emergencyContact.relationship) || '').trim();

let selectedCurrency = initialCurrency;
let selectedWeekStart = initialWeekStart;
let selectedPayMethod = initialPayMethod;

if (fullNameInput) fullNameInput.value = initialName;
if (emailInput) {
  emailInput.value = data.email || '';
  emailInput.setAttribute('readonly', 'true');
}
if (phoneInput) phoneInput.value = initialPhone;
if (mpesaInput) mpesaInput.value = initialMpesa;
if (incomeGoalInput && initialIncomeGoal > 0) incomeGoalInput.value = fmtCommas(initialIncomeGoal);
if (savingsGoalInput && initialSavingsGoal > 0) savingsGoalInput.value = fmtCommas(initialSavingsGoal);
if (nokNameInput) nokNameInput.value = initialNokName;
if (nokPhoneInput) nokPhoneInput.value = initialNokPhone;
if (nokRelInput) nokRelInput.value = initialNokRel;
if (heroName) heroName.textContent = initialName || 'Account Holder';
if (heroEmail) heroEmail.textContent = data.email || '-';

if (window.__stitchSetupNumericInput) {
  if (incomeGoalInput) window.__stitchSetupNumericInput(incomeGoalInput);
  if (savingsGoalInput) window.__stitchSetupNumericInput(savingsGoalInput);
}

if (memberSinceEl && data.createdAt) {
  const joined = new Date(data.createdAt);
  if (!isNaN(joined.getTime())) {
    memberSinceEl.textContent = 'Member since ' + joined.toLocaleDateString('en-KE', { month: 'short', year: 'numeric' });
    memberSinceEl.classList.remove('hidden');
  }
}

// Render connected sign-in providers & last sign-in
if (providersList) {
  const providers = Array.isArray(data.authProviders) && data.authProviders.length > 0
    ? data.authProviders
    : ['email'];
  providersList.innerHTML = providers.map((p) => {
    const key = String(p).toLowerCase();
    const isGoogle = key === 'google';
    const label = isGoogle ? 'Google Sign-In' : 'Email & Password';
    const icon = isGoogle ? 'account_circle' : 'mail';
    return '<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-container-low)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-primary)]">' +
      '<span class="material-symbols-outlined text-[15px] text-[var(--action-primary)]">' + icon + '</span>' +
      '<span>' + window.__stitchEscape(label) + '</span>' +
    '</span>';
  }).join('');
}
if (lastSignInEl && data.lastSignInAt) {
  const dt = new Date(data.lastSignInAt);
  if (!isNaN(dt.getTime())) {
    lastSignInEl.textContent = 'Last sign-in: ' + dt.toLocaleString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}

let confirmedDobIso = '';
if (data.dob) {
  const parsed = new Date(data.dob);
  if (!isNaN(parsed.getTime())) {
    const pad = (n) => (n < 10 ? '0' + n : String(n));
    confirmedDobIso = parsed.getFullYear() + '-' + pad(parsed.getMonth() + 1) + '-' + pad(parsed.getDate());
  }
}
const initialDobIso = confirmedDobIso;

const syncCurrencyUI = () => {
  const found = CURRENCY_OPTIONS.find((c) => c.value === selectedCurrency) || CURRENCY_OPTIONS[0];
  if (currencyLabelEl) currencyLabelEl.textContent = found.label;
  const prefix = selectedCurrency === 'KES' ? 'KSh' : selectedCurrency;
  document.querySelectorAll('.pi-curr-prefix').forEach((el) => { el.textContent = prefix; });
};

const syncSegmentedUI = () => {
  weekBtns.forEach((btn) => {
    const active = btn.getAttribute('data-week-start') === selectedWeekStart;
    btn.classList.toggle('active', active);
  });
  payMethodBtns.forEach((btn) => {
    const active = btn.getAttribute('data-pay-method') === selectedPayMethod;
    btn.classList.toggle('active', active);
  });
};

const syncSavingsRate = () => {
  if (!savingsRatePill) return;
  const inc = parseNum(incomeGoalInput ? incomeGoalInput.value : 0);
  const sav = parseNum(savingsGoalInput ? savingsGoalInput.value : 0);
  if (inc > 0 && sav > 0) {
    const rate = Math.min(100, Math.round((sav / inc) * 100));
    savingsRatePill.textContent = 'Target ' + rate + '% Savings';
    savingsRatePill.classList.remove('hidden');
  } else {
    savingsRatePill.classList.add('hidden');
  }
};

const syncProfileMeta = () => {
  const curName = fullNameInput ? fullNameInput.value.trim() : '';
  const curPhone = phoneInput ? phoneInput.value.trim() : '';
  const curMpesa = mpesaInput ? mpesaInput.value.trim() : '';
  const curInc = parseNum(incomeGoalInput ? incomeGoalInput.value : 0);
  const curSav = parseNum(savingsGoalInput ? savingsGoalInput.value : 0);
  const curNokName = nokNameInput ? nokNameInput.value.trim() : '';
  const curNokPhone = nokPhoneInput ? nokPhoneInput.value.trim() : '';
  const curNokRel = nokRelInput ? nokRelInput.value.trim() : '';

  if (heroName) heroName.textContent = curName || 'Account Holder';

  const dirty =
    curName !== initialName ||
    curPhone !== initialPhone ||
    confirmedDobIso !== initialDobIso ||
    selectedCurrency !== initialCurrency ||
    selectedWeekStart !== initialWeekStart ||
    selectedPayMethod !== initialPayMethod ||
    curMpesa !== initialMpesa ||
    curInc !== initialIncomeGoal ||
    curSav !== initialSavingsGoal ||
    curNokName !== initialNokName ||
    curNokPhone !== initialNokPhone ||
    curNokRel !== initialNokRel;
  if (unsavedPill) unsavedPill.classList.toggle('hidden', !dirty);

  let filled = 0;
  if (curName.length >= 2) filled += 1;
  if (data.email) filled += 1;
  if (curPhone.length >= 6 || curMpesa.length >= 6) filled += 1;
  if (confirmedDobIso) filled += 1;
  if (curInc > 0 || curSav > 0) filled += 1;
  const pct = Math.round((filled / 5) * 100);
  if (completenessPill) {
    completenessPill.textContent = pct === 100 ? 'Profile Complete' : ('Profile ' + pct + '%');
  }
  syncSavingsRate();
};

const clearFieldErrors = () => {
  [wrapFullName, wrapPhone, wrapMpesa, wrapNokPhone].forEach((w) => { if (w) w.classList.remove('is-error'); });
  [errFullName, errPhone, errMpesa, errNokPhone].forEach((e) => { if (e) { e.textContent = ''; e.classList.add('hidden'); } });
};

const updateDateDisplay = () => {
  if (!dobDisplay) return;
  if (!confirmedDobIso) {
    dobDisplay.value = 'Select Date of Birth';
    syncProfileMeta();
    return;
  }
  const parts = confirmedDobIso.split('-').map(Number);
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  dobDisplay.value = isNaN(d.getTime())
    ? 'Select Date of Birth'
    : d.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });
  syncProfileMeta();
};

[fullNameInput, phoneInput, mpesaInput, incomeGoalInput, savingsGoalInput, nokNameInput, nokPhoneInput, nokRelInput].forEach((el) => {
  if (el) el.addEventListener('input', () => { clearFieldErrors(); syncProfileMeta(); });
});

if (currencyBtn) {
  currencyBtn.addEventListener('click', () => {
    if (typeof window.__stitchDropdown === 'function') {
      window.__stitchDropdown({
        title: 'Preferred Display Currency',
        subtitle: 'Choose the currency used across dashboards, reports & PDF statements',
        value: selectedCurrency,
        options: CURRENCY_OPTIONS,
        onSelect: (val) => {
          selectedCurrency = String(val || 'KES').toUpperCase();
          syncCurrencyUI();
          syncProfileMeta();
        }
      });
    }
  });
}

weekBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedWeekStart = btn.getAttribute('data-week-start') === 'sunday' ? 'sunday' : 'monday';
    syncSegmentedUI();
    syncProfileMeta();
  });
});

payMethodBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedPayMethod = btn.getAttribute('data-pay-method') || 'MPESA';
    syncSegmentedUI();
    syncProfileMeta();
  });
});

const triggerAvatarPick = () => window.__stitchPost({ type: 'profile.avatar.pick' });
if (avatarBtn) avatarBtn.addEventListener('click', triggerAvatarPick);
if (changePhotoBtn) changePhotoBtn.addEventListener('click', triggerAvatarPick);

if (signoutAllBtn) {
  signoutAllBtn.addEventListener('click', () => {
    const doSignOutAll = () => window.__stitchPost({ type: 'auth.signout.all' });
    if (typeof window.__stitchConfirm === 'function') {
      window.__stitchConfirm({
        variant: 'warning',
        icon: 'devices_off',
        title: 'Sign Out of All Devices?',
        message: 'This will end your active session on this device and revoke access on any other signed-in devices.',
        confirmLabel: 'Sign Out Everywhere',
        cancelLabel: 'Cancel',
        onConfirm: doSignOutAll
      });
    } else {
      doSignOutAll();
    }
  });
}

if (resetPwBtn) {
  resetPwBtn.addEventListener('click', () => {
    const email = String(data.email || '').trim();
    if (!email) return;
    const sendReset = () => {
      window.__stitchPost({ type: 'auth.password.reset', email: email });
      if (typeof window.__stitchToast === 'function') {
        window.__stitchToast('Password reset link sent to ' + email + '.', 'info');
      }
    };
    if (typeof window.__stitchConfirm === 'function') {
      window.__stitchConfirm({
        variant: 'info',
        icon: 'key',
        title: 'Reset Password?',
        message: 'We will send a secure password reset link to ' + email + '.',
        confirmLabel: 'Send Reset Link',
        cancelLabel: 'Cancel',
        onConfirm: sendReset
      });
    } else {
      sendReset();
    }
  });
}

if (dateTrigger) {
  dateTrigger.addEventListener('click', (e) => {
    e.preventDefault();
    if (typeof window.__stitchDatePicker === 'function') {
      window.__stitchDatePicker({
        title: 'Date of Birth',
        value: confirmedDobIso || '1995-01-01',
        minYear: 1920,
        maxYear: new Date().getFullYear(),
        maxDate: new Date().toISOString().slice(0, 10),
        showPresets: false,
        clearable: true,
        onSelect: (iso) => {
          confirmedDobIso = iso || '';
          updateDateDisplay();
        },
        onClear: () => {
          confirmedDobIso = '';
          updateDateDisplay();
        }
      });
    }
  });
}

let isSaving = false;
const PHONE_RE = /^[+\\d][\\d\\s()-]{5,20}$/;
if (saveBtn) {
  saveBtn.addEventListener('click', () => {
    if (isSaving) return;
    clearFieldErrors();
    const fullName = fullNameInput ? fullNameInput.value.trim() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const mpesaNum = mpesaInput ? mpesaInput.value.trim() : '';
    const incomeGoal = Math.max(0, parseNum(incomeGoalInput ? incomeGoalInput.value : 0));
    const savingsGoal = Math.max(0, parseNum(savingsGoalInput ? savingsGoalInput.value : 0));
    const nokName = nokNameInput ? nokNameInput.value.trim() : '';
    const nokPhone = nokPhoneInput ? nokPhoneInput.value.trim() : '';
    const nokRel = nokRelInput ? nokRelInput.value.trim() : '';

    if (fullName.length < 2) {
      if (wrapFullName) wrapFullName.classList.add('is-error');
      if (errFullName) { errFullName.textContent = 'Enter your full name (at least 2 characters).'; errFullName.classList.remove('hidden'); }
      if (fullNameInput) fullNameInput.focus();
      return;
    }
    if (phone && !PHONE_RE.test(phone)) {
      if (wrapPhone) wrapPhone.classList.add('is-error');
      if (errPhone) { errPhone.textContent = 'Enter a valid mobile number (e.g. +254 712 345 678).'; errPhone.classList.remove('hidden'); }
      if (phoneInput) phoneInput.focus();
      return;
    }
    if (mpesaNum && !PHONE_RE.test(mpesaNum)) {
      if (wrapMpesa) wrapMpesa.classList.add('is-error');
      if (errMpesa) { errMpesa.textContent = 'Enter a valid M-PESA / payment phone number.'; errMpesa.classList.remove('hidden'); }
      if (mpesaInput) mpesaInput.focus();
      return;
    }
    if (nokPhone && !PHONE_RE.test(nokPhone)) {
      if (wrapNokPhone) wrapNokPhone.classList.add('is-error');
      if (errNokPhone) { errNokPhone.textContent = 'Enter a valid emergency contact phone number.'; errNokPhone.classList.remove('hidden'); }
      if (nokPhoneInput) nokPhoneInput.focus();
      return;
    }

    isSaving = true;
    saveBtn.disabled = true;
    saveBtn.classList.add('opacity-70');
    if (saveLabel) saveLabel.textContent = 'Saving...';
    setTimeout(() => {
      isSaving = false;
      saveBtn.disabled = false;
      saveBtn.classList.remove('opacity-70');
      if (saveLabel) saveLabel.textContent = 'Save Changes';
    }, 1200);

    window.__stitchPost({
      type: 'settings.profile.save',
      fullName: fullName,
      email: emailInput ? emailInput.value : (data.email || ''),
      phoneNumber: phone,
      dob: confirmedDobIso ? new Date(confirmedDobIso + 'T12:00:00.000Z').toISOString() : '',
      currency: selectedCurrency,
      weekStartDay: selectedWeekStart,
      defaultPaymentMethod: selectedPayMethod,
      mpesaNumber: mpesaNum,
      monthlyIncomeGoal: incomeGoal,
      savingsGoal: savingsGoal,
      emergencyContact: {
        name: nokName,
        phone: nokPhone,
        relationship: nokRel
      }
    });
  });
}

const deleteBtn = document.querySelector('[data-stitch-event="deleteAccount"]');
if (deleteBtn) {
  deleteBtn.addEventListener('click', () => {
    if (typeof window.__stitchConfirm === 'function') {
      window.__stitchConfirm({
        variant: 'danger',
        title: 'Delete Account?',
        message: 'Deleting your account removes your local ledger, budgets, categories, and loan records from this device. This cannot be undone.',
        confirmLabel: 'Delete Account',
        cancelLabel: 'Keep Account',
        onConfirm: () => window.__stitchPost({ type: 'settings.account.delete' })
      });
    } else {
      window.__stitchPost({ type: 'settings.account.delete' });
    }
  });
}

const back = document.getElementById('btn-pi-back') || document.querySelector('header button');
if (back) {
  back.addEventListener('click', () => window.__stitchPost({ type: 'back' }));
}

syncCurrencyUI();
syncSegmentedUI();
updateDateDisplay();
`
}

export function budgetScript() {
  return `
${sharedScript()}
const data = window.__STITCH_DATA__ || {};
const currencyCode = String(data.currency || 'KES').toUpperCase();
const USD_SYM = String.fromCharCode(36);
const currencyPrefix = currencyCode === 'KES' ? 'KSh' : (currencyCode === 'USD' ? USD_SYM : (currencyCode === 'EUR' ? '€' : (currencyCode === 'GBP' ? '£' : currencyCode)));
const fmtNum = (n) => new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(Math.max(0, Math.round(Number(n) || 0)));
const fmtMoney = (n) => currencyPrefix + ' ' + fmtNum(n);
const parseAmt = (v) => {
  if (window.__stitchParseNumeric) return window.__stitchParseNumeric(v);
  return Number(String(v || '0').replace(/[^0-9.]/g, '')) || 0;
};
const formatInputCommas = (raw) => {
  if (window.__stitchFormatCommas) return window.__stitchFormatCommas(raw);
  const cleaned = String(raw || '').replace(/[^0-9.]/g, '');
  if (!cleaned) return '';
  const parts = cleaned.split('.');
  const intPart = parts[0].replace(/^0+(?=\\d)/, '');
  const formatted = (intPart || '0').replace(/\\B(?=(\\d{3})+(?!\\d))/g, ',');
  return parts.length > 1 ? formatted + '.' + parts[1].slice(0, 2) : formatted;
};
const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const showToast = (msg, tone) => {
  try {
    if (typeof window.__stitchToast === 'function') {
      window.__stitchToast(msg, tone || 'info');
    }
  } catch (_) {}
};

const FIXED_KWS = ['rent', 'utilit', 'bill', 'housing', 'mortgage', 'school', 'tuition', 'insurance', 'loan', 'internet', 'water', 'electric'];
const NEEDS_KWS = FIXED_KWS.concat(['food', 'grocer', 'transport', 'fuel', 'commute', 'health', 'medical', 'pharmacy']);
const inferExpenseClass = (name) => {
  const lower = String(name || '').toLowerCase();
  return FIXED_KWS.some(kw => lower.includes(kw)) ? 'fixed' : 'flexible';
};

let monthlyBudget = data.budgetConfigured ? Math.max(0, Number(data.monthlyBudget) || 0) : 0;
let categoryBudgets = Array.isArray(data.categoryBudgets)
  ? data.categoryBudgets.map(cb => ({
      categoryId: cb.categoryId,
      amount: Number(cb.amount) || 0,
      expenseClass: cb.expenseClass === 'fixed' ? 'fixed' : 'flexible',
      rollover: typeof cb.rollover === 'boolean' ? cb.rollover : undefined
    }))
  : [];
let budgetAlertThresholds = Array.isArray(data.budgetAlertThresholds)
  ? data.budgetAlertThresholds.map(Number).filter(n => !isNaN(n))
  : [75, 90, 100];
let budgetCycleStartDay = Math.max(1, Math.min(28, Math.floor(Number(data.budgetCycleStartDay) || 1)));
let budgetRolloverEnabled = Boolean(data.budgetRolloverEnabled);

const recentExpenses = Array.isArray(data.recentExpenses) ? data.recentExpenses : [];
const initialHadPreviousCycle = Boolean(data.hadPreviousCycle);
const monthlyIncomeGoal = Number(data.monthlyIncomeGoal) || 0;
const savingsGoal = Number(data.savingsGoal) || 0;
const suggestions = data.suggestions || {};

const makeSnapshot = () => JSON.stringify({
  monthlyBudget,
  categoryBudgets,
  budgetAlertThresholds: [...budgetAlertThresholds].sort((a, b) => a - b),
  budgetCycleStartDay,
  budgetRolloverEnabled
});
const initialSnapshot = makeSnapshot();
const isDirty = () => makeSnapshot() !== initialSnapshot;

let selectedCategoryId = null;
let modalExpenseClass = 'flexible';
let modalClassTouched = false;
let modalRollover = false;
let autofillUndoState = null;
let activeAutofillKey = null;
let isSaving = false;

const valueNode = document.getElementById('budget-value');
const targetReadoutBtn = document.getElementById('target-readout-btn');
const dailyDisplay = document.getElementById('dailyDisplay');
const rolloverBonusPill = document.getElementById('rollover-bonus-pill');
const manualInput = document.getElementById('manual-budget-input');
const manualFieldWrap = document.getElementById('manual-field-wrap');
const manualHint = document.getElementById('manual-budget-hint');
const dirtyPill = document.getElementById('budget-dirty-pill');
const monthBadge = document.getElementById('budget-month-badge');

// Hydrate currency prefixes
document.querySelectorAll('.budget-currency-prefix').forEach((el) => {
  el.textContent = currencyPrefix;
});

// Compute live cycle bounds + spent totals from recentExpenses so changing Cycle Start Day updates everything immediately
const computeLiveCycleStats = (startDay) => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const s = d >= startDay ? new Date(y, m, startDay, 0, 0, 0, 0) : new Date(y, m - 1, startDay, 0, 0, 0, 0);
  const e = d >= startDay ? new Date(y, m + 1, startDay, 0, 0, 0, 0) : new Date(y, m, startDay, 0, 0, 0, 0);
  const prevS = d >= startDay ? new Date(y, m - 1, startDay, 0, 0, 0, 0) : new Date(y, m - 2, startDay, 0, 0, 0, 0);
  const prevE = s;
  const todayStart = new Date(y, m, d, 0, 0, 0, 0);
  const daysInCycle = Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000));
  const daysRemaining = Math.max(1, Math.round((e.getTime() - todayStart.getTime()) / 86400000));

  let label;
  if (startDay === 1) {
    label = s.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  } else {
    const incEnd = new Date(e.getTime() - 86400000);
    const fmt = (dt) => dt.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    label = fmt(s) + ' – ' + fmt(incEnd);
  }

  let currentSpent = 0;
  let prevSpent = 0;
  const spentByCat = {};
  const prevSpentByCat = {};

  if (recentExpenses.length > 0) {
    const sMs = s.getTime();
    const eMs = e.getTime();
    const psMs = prevS.getTime();
    const peMs = prevE.getTime();
    for (let i = 0; i < recentExpenses.length; i++) {
      const tx = recentExpenses[i];
      const tMs = new Date(tx.date).getTime();
      const amt = Number(tx.amount) || 0;
      if (tMs >= sMs && tMs < eMs) {
        currentSpent += amt;
        if (tx.categoryId) spentByCat[tx.categoryId] = (spentByCat[tx.categoryId] || 0) + amt;
      } else if (tMs >= psMs && tMs < peMs) {
        prevSpent += amt;
        if (tx.categoryId) prevSpentByCat[tx.categoryId] = (prevSpentByCat[tx.categoryId] || 0) + amt;
      }
    }
  } else if (startDay === Number(data.budgetCycleStartDay || 1)) {
    currentSpent = Number(data.currentMonthSpent) || 0;
    prevSpent = Number(data.previousCycleSpent) || 0;
    Object.assign(spentByCat, data.spentByCategory || {});
    Object.assign(prevSpentByCat, data.previousSpentByCategory || {});
  }

  const hadPrev = prevSpent > 0 || initialHadPreviousCycle;
  const overallCarryover = budgetRolloverEnabled && monthlyBudget > 0 && hadPrev
    ? Math.max(0, Math.round(monthlyBudget - prevSpent))
    : 0;

  return {
    label,
    daysInCycle,
    daysRemaining,
    currentSpent,
    prevSpent,
    spentByCat,
    prevSpentByCat,
    hadPrev,
    overallCarryover,
    effectiveCap: monthlyBudget + overallCarryover,
  };
};

let liveStats = computeLiveCycleStats(budgetCycleStartDay);

const getCategoryCarryover = (cb, stats) => {
  const rollOn = typeof cb.rollover === 'boolean' ? cb.rollover : budgetRolloverEnabled;
  if (!rollOn || !stats.hadPrev) return 0;
  const baseAmt = Number(cb.amount) || 0;
  if (baseAmt <= 0) return 0;
  const prevSpent = Number(stats.prevSpentByCat[cb.categoryId]) || 0;
  return Math.max(0, Math.round(baseAmt - prevSpent));
};

// Dynamic client-side 50/30/20 suggestion so spinning the wheel updates the split preview live when no Income Goal is set
const computeLiveFiftyThirtyTwenty = () => {
  const expenseCategories = (data.categories || []).filter(c => c.type === 'expense');
  const round100 = (n) => Math.max(100, Math.round(n / 100) * 100);
  const usingIncome = monthlyIncomeGoal > 0;
  const base = usingIncome ? monthlyIncomeGoal : (monthlyBudget > 0 ? monthlyBudget : 50000);
  const needsPool = usingIncome ? Math.round(base * 0.5) : Math.round(base * 0.625);
  const wantsPool = usingIncome ? Math.round(base * 0.3) : Math.round(base * 0.375);
  const suggestedCap = usingIncome ? round100(needsPool + wantsPool) : (monthlyBudget > 0 ? monthlyBudget : 50000);

  const needsCats = expenseCategories.filter(c => NEEDS_KWS.some(kw => String(c.name || '').toLowerCase().includes(kw)));
  const wantsCats = expenseCategories.filter(c => !needsCats.some(n => n.id === c.id));
  const splitCats = [];
  if (needsCats.length > 0 && wantsCats.length > 0) {
    const perNeed = round100(needsPool / needsCats.length);
    const perWant = round100(wantsPool / wantsCats.length);
    needsCats.forEach(c => splitCats.push({ categoryId: c.id, amount: perNeed, expenseClass: inferExpenseClass(c.name) }));
    wantsCats.forEach(c => splitCats.push({ categoryId: c.id, amount: perWant, expenseClass: 'flexible' }));
  } else if (expenseCategories.length > 0) {
    const perCat = round100(suggestedCap / expenseCategories.length);
    expenseCategories.forEach(c => splitCats.push({ categoryId: c.id, amount: perCat, expenseClass: inferExpenseClass(c.name) }));
  }

  return {
    monthlyBudget: suggestedCap,
    categoryBudgets: splitCats,
    meta: usingIncome
      ? ('50% needs · 30% wants · 20% savings from ' + fmtMoney(monthlyIncomeGoal) + ' income')
      : ('62.5% needs · 37.5% wants across ' + expenseCategories.length + ' categories')
  };
};

const updateDirtyState = () => {
  if (!dirtyPill) return;
  dirtyPill.classList.toggle('hidden', !isDirty());
};

const renderPresets = () => {
  const row = document.getElementById('budget-presets-row');
  if (!row) return;
  const presets = [
    { label: '15k', value: 15000 },
    { label: '30k', value: 30000 },
    { label: '45k', value: 45000 },
    { label: '60k', value: 60000 },
  ];
  if (monthlyIncomeGoal > 0) {
    const spendable = Math.max(0, monthlyIncomeGoal - savingsGoal);
    const val = spendable > 0 && spendable !== monthlyIncomeGoal ? spendable : monthlyIncomeGoal;
    presets[3] = {
      label: (spendable > 0 && spendable !== monthlyIncomeGoal ? 'Goal ' : 'Inc ') + (val >= 1000 ? Math.round(val / 1000) + 'k' : val),
      value: val
    };
  }
  row.innerHTML = presets.map((p) => {
    const active = Math.round(monthlyBudget) === Math.round(p.value);
    return '<button type="button" class="preset-chip min-h-[40px] px-2 rounded-xl text-xs font-bold tabular-nums active:scale-95 ' + (active ? 'is-selected' : '') + '" data-preset="' + p.value + '">' + escHtml(p.label) + '</button>';
  }).join('');

  row.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.onclick = () => {
      const val = Number(btn.getAttribute('data-preset') || 0);
      animateDrumToAmount(val);
    };
  });
};

const renderOverallSpend = () => {
  const ratioEl = document.getElementById('overall-spend-ratio');
  const barEl = document.getElementById('overall-spend-bar');
  const remEl = document.getElementById('overall-spend-remaining');
  const incomeNote = document.getElementById('overall-income-note');
  const safeValEl = document.getElementById('safe-to-spend-value');
  const safeSubEl = document.getElementById('safe-to-spend-sub');
  if (!ratioEl || !barEl || !remEl) return;

  const stats = liveStats;
  const effective = stats.effectiveCap;
  const carryover = stats.overallCarryover;
  const spent = stats.currentSpent;

  if (monthBadge) monthBadge.textContent = stats.label;
  if (valueNode) valueNode.textContent = fmtNum(monthlyBudget);

  if (dailyDisplay) {
    const daily = effective > 0 ? Math.round(effective / stats.daysInCycle) : 0;
    dailyDisplay.innerHTML = 'Safe pace: <strong style="color: var(--action-primary);">' + escHtml(fmtMoney(daily)) + ' / day</strong>';
  }

  if (rolloverBonusPill) {
    if (budgetRolloverEnabled && carryover > 0) {
      rolloverBonusPill.textContent = '+' + fmtMoney(carryover) + ' rollover';
      rolloverBonusPill.classList.remove('hidden');
    } else {
      rolloverBonusPill.classList.add('hidden');
    }
  }

  if (effective <= 0) {
    ratioEl.textContent = fmtMoney(spent) + ' spent';
    barEl.style.width = '0%';
    barEl.style.background = 'var(--action-primary)';
    remEl.textContent = 'Drag the wheel to set your monthly cap';
    remEl.style.color = 'var(--text-muted)';
  } else {
    const pct = Math.round((spent / effective) * 100);
    const barPct = Math.min(100, Math.max(0, (spent / effective) * 100));
    const diff = effective - spent;
    const lowThresholds = budgetAlertThresholds.filter(t => t < 100);
    const warnAt = lowThresholds.length > 0 ? Math.min(...lowThresholds) : 75;
    const barColor = pct >= 100 ? 'var(--fin-expense, #dc2626)' : (pct >= warnAt ? 'var(--fin-warning, #d97706)' : 'var(--fin-income, #16a34a)');
    ratioEl.textContent = fmtMoney(spent) + ' · ' + pct + '%';
    barEl.style.width = barPct.toFixed(1) + '%';
    barEl.style.background = barColor;
    if (diff >= 0) {
      remEl.textContent = fmtMoney(diff) + ' remaining · ' + stats.daysRemaining + 'd left';
      remEl.style.color = 'var(--text-secondary)';
    } else {
      remEl.textContent = 'Over budget by ' + fmtMoney(Math.abs(diff));
      remEl.style.color = 'var(--fin-expense, #dc2626)';
    }
  }

  // Live Safe to Spend Today (reserves Fixed Bills first)
  if (safeValEl && safeSubEl) {
    let fixedBudgetTotal = 0;
    let fixedSpentTotal = 0;
    categoryBudgets.forEach((cb) => {
      if (cb.expenseClass === 'fixed') {
        fixedBudgetTotal += (Number(cb.amount) || 0) + getCategoryCarryover(cb, stats);
        fixedSpentTotal += Number(stats.spentByCat[cb.categoryId]) || 0;
      }
    });
    const flexibleSpent = Math.max(0, spent - fixedSpentTotal);
    const flexiblePool = Math.max(0, effective - fixedBudgetTotal);
    const flexibleRemaining = Math.max(0, flexiblePool - flexibleSpent);
    const dailySafe = effective > 0 ? Math.floor(flexibleRemaining / stats.daysRemaining) : 0;

    if (effective <= 0) {
      safeValEl.textContent = '—';
      safeValEl.style.color = 'var(--text-muted)';
      safeSubEl.textContent = 'Set a spending cap to unlock daily guidance';
    } else if (flexibleRemaining <= 0) {
      safeValEl.textContent = fmtMoney(0) + ' / day';
      safeValEl.style.color = 'var(--fin-expense, #dc2626)';
      safeSubEl.textContent = 'Flexible pool depleted for remaining ' + stats.daysRemaining + 'd';
    } else {
      safeValEl.textContent = fmtMoney(dailySafe) + ' / day';
      safeValEl.style.color = 'var(--fin-income, #16a34a)';
      safeSubEl.textContent = fmtMoney(flexibleRemaining) + ' flexible left ÷ ' + stats.daysRemaining + ' day' + (stats.daysRemaining === 1 ? '' : 's');
    }
  }

  if (incomeNote) {
    if (monthlyIncomeGoal > 0 && monthlyBudget > 0) {
      const share = Math.round((monthlyBudget / monthlyIncomeGoal) * 100);
      incomeNote.textContent = share + '% of income';
      incomeNote.classList.remove('hidden');
    } else {
      incomeNote.classList.add('hidden');
    }
  }
};

const renderAllocationSummary = () => {
  let fixedTotal = 0;
  let flexTotal = 0;
  categoryBudgets.forEach((cb) => {
    const amt = Number(cb.amount) || 0;
    if (cb.expenseClass === 'fixed') fixedTotal += amt;
    else flexTotal += amt;
  });
  const totalAllocated = fixedTotal + flexTotal;

  const fixedEl = document.getElementById('allocation-fixed-value');
  const flexEl = document.getElementById('allocation-total-value');
  const unallocLabel = document.getElementById('allocation-unallocated-label');
  const unallocEl = document.getElementById('allocation-unallocated-value');
  const pillEl = document.getElementById('allocation-status-pill');
  const matchCapBtn = document.getElementById('btn-match-allocated-cap');
  const barEl = document.getElementById('allocation-bar');
  const subtitleEl = document.getElementById('allocation-subtitle');
  if (!flexEl || !unallocEl || !pillEl || !barEl) return;

  if (fixedEl) fixedEl.textContent = fmtMoney(fixedTotal);
  flexEl.textContent = fmtMoney(flexTotal);

  const showMatchCap = totalAllocated > monthlyBudget && totalAllocated > 0;
  if (matchCapBtn) {
    matchCapBtn.classList.toggle('hidden', !showMatchCap);
    matchCapBtn.onclick = () => {
      animateDrumToAmount(totalAllocated);
      showToast('Monthly cap matched to ' + fmtMoney(totalAllocated), 'success');
    };
  }

  if (monthlyBudget <= 0) {
    pillEl.textContent = totalAllocated > 0 ? 'No cap' : '0%';
    pillEl.style.background = 'var(--surface-container-low)';
    pillEl.style.color = 'var(--text-secondary)';
    barEl.style.width = totalAllocated > 0 ? '100%' : '0%';
    barEl.style.background = 'var(--action-primary)';
    if (unallocLabel) unallocLabel.textContent = 'Buffer';
    unallocEl.textContent = fmtMoney(0);
    unallocEl.style.color = 'var(--text-secondary)';
    if (subtitleEl) subtitleEl.textContent = totalAllocated > 0 ? 'Tap Match Cap or spin the wheel above' : 'Split your monthly cap across categories';
    return;
  }

  const pct = Math.round((totalAllocated / monthlyBudget) * 100);
  const diff = monthlyBudget - totalAllocated;
  barEl.style.width = Math.min(100, Math.max(0, (totalAllocated / monthlyBudget) * 100)).toFixed(1) + '%';

  if (diff < 0) {
    pillEl.textContent = pct + '% · Over';
    pillEl.style.background = 'rgba(220, 38, 38, 0.14)';
    pillEl.style.color = 'var(--fin-expense, #dc2626)';
    barEl.style.background = 'var(--fin-expense, #dc2626)';
    if (unallocLabel) unallocLabel.textContent = 'Over Cap';
    unallocEl.textContent = fmtMoney(Math.abs(diff));
    unallocEl.style.color = 'var(--fin-expense, #dc2626)';
    if (subtitleEl) subtitleEl.textContent = 'Category limits exceed cap — tap Match Cap';
  } else {
    pillEl.textContent = pct + '%';
    pillEl.style.background = pct >= 90 ? 'rgba(22, 163, 74, 0.14)' : 'var(--primary-container)';
    pillEl.style.color = pct >= 90 ? 'var(--fin-income, #16a34a)' : 'var(--action-primary)';
    barEl.style.background = 'var(--action-primary)';
    if (unallocLabel) unallocLabel.textContent = 'Buffer';
    unallocEl.textContent = fmtMoney(diff);
    unallocEl.style.color = 'var(--text-primary)';
    if (subtitleEl) subtitleEl.textContent = diff === 0 ? '100% of monthly cap allocated' : 'Unallocated flexible buffer';
  }
};

const renderRulesUI = () => {
  const stats = liveStats;
  const cycleDayVal = document.getElementById('cycle-day-value');
  const cyclePreview = document.getElementById('cycle-window-preview');
  if (cycleDayVal) cycleDayVal.textContent = 'Day ' + budgetCycleStartDay;
  if (cyclePreview) cyclePreview.textContent = stats.label + ' · ' + stats.daysRemaining + 'd left';

  document.querySelectorAll('.cycle-day-chip').forEach((btn) => {
    const day = Number(btn.getAttribute('data-cycle-day'));
    btn.classList.toggle('is-active', day === budgetCycleStartDay);
  });

  const threshSummary = document.getElementById('alert-thresholds-summary');
  const sorted = [...budgetAlertThresholds].sort((a, b) => a - b);
  if (threshSummary) {
    threshSummary.textContent = sorted.length > 0 ? sorted.map(t => t + '%').join(', ') : 'Alerts off';
  }
  document.querySelectorAll('.threshold-chip').forEach((btn) => {
    const t = Number(btn.getAttribute('data-threshold'));
    btn.classList.toggle('is-active', budgetAlertThresholds.includes(t));
  });

  const rollSwitch = document.getElementById('toggle-budget-rollover');
  const rollDesc = document.getElementById('rollover-description');
  if (rollSwitch) rollSwitch.setAttribute('aria-checked', budgetRolloverEnabled ? 'true' : 'false');
  if (rollDesc) {
    if (budgetRolloverEnabled && stats.overallCarryover > 0) {
      rollDesc.textContent = 'Active · +' + fmtMoney(stats.overallCarryover) + ' carried over from your previous cycle.';
    } else if (budgetRolloverEnabled) {
      rollDesc.textContent = 'Active · Unspent balance at cycle end carries into the next cycle.';
    } else {
      rollDesc.textContent = 'Carry unspent balance from the previous cycle into this cycle.';
    }
  }
};

const renderSmartAutoFill = () => {
  const avgBtn = document.getElementById('btn-suggest-avg');
  const avgMeta = document.getElementById('suggest-avg-meta');
  const splitBtn = document.getElementById('btn-suggest-split');
  const splitMeta = document.getElementById('suggest-split-meta');
  const undoBtn = document.getElementById('btn-undo-autofill');
  const statusText = document.getElementById('autofill-status-text');
  const liveSplit = computeLiveFiftyThirtyTwenty();

  if (avgMeta) {
    if (suggestions.threeMonthAvg) {
      avgMeta.textContent = fmtMoney(suggestions.threeMonthAvg.monthlyBudget) + ' · ' + suggestions.threeMonthAvg.meta;
    } else {
      avgMeta.textContent = 'Log expenses to unlock historical average';
    }
  }
  if (avgBtn) {
    avgBtn.style.opacity = suggestions.threeMonthAvg ? '1' : '0.68';
    avgBtn.classList.toggle('is-applied', activeAutofillKey === 'avg');
  }
  if (splitBtn) {
    splitBtn.classList.toggle('is-applied', activeAutofillKey === 'split');
  }
  if (splitMeta) {
    splitMeta.textContent = fmtMoney(liveSplit.monthlyBudget) + ' · ' + liveSplit.meta;
  }
  if (undoBtn) {
    undoBtn.classList.toggle('hidden', !autofillUndoState);
  }
  if (statusText && !autofillUndoState) {
    statusText.textContent = 'Tap a strategy to auto-populate cap & category limits';
  }
};

const renderCategoryBudgets = () => {
  const list = document.getElementById('category-budgets-list');
  const countBadge = document.getElementById('category-budget-count');
  if (countBadge) countBadge.textContent = String(categoryBudgets.length);
  if (!list) return;

  if (categoryBudgets.length === 0) {
    list.innerHTML = '<div class="bg-card p-7 border-dashed text-center space-y-2">' +
        '<div class="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center" style="background: var(--surface-container-low); color: var(--text-muted);">' +
          '<span class="material-symbols-outlined text-[22px]">account_balance_wallet</span>' +
        '</div>' +
        '<p class="text-sm font-bold" style="color: var(--text-primary);">No category limits yet</p>' +
        '<p class="text-xs max-w-xs mx-auto" style="color: var(--text-secondary);">Tap Add Limit or use Smart Auto-Fill above to cap Food, Transport, or Fixed Bills.</p>' +
      '</div>';
    return;
  }

  const stats = liveStats;
  list.innerHTML = categoryBudgets.map(cb => {
    const category = (data.categories || []).find(c => c.id === cb.categoryId) || { name: 'Category', icon: 'category', color: '#6366f1' };
    const baseLimit = Number(cb.amount) || 0;
    const carryover = getCategoryCarryover(cb, stats);
    const effectiveLimit = baseLimit + carryover;
    const spent = Number(stats.spentByCat[cb.categoryId]) || 0;
    const pct = effectiveLimit > 0 ? Math.round((spent / effectiveLimit) * 100) : 0;
    const barPct = effectiveLimit > 0 ? Math.min(100, (spent / effectiveLimit) * 100) : 0;
    const barColor = pct >= 100 ? 'var(--fin-expense, #dc2626)' : (pct >= 80 ? 'var(--fin-warning, #d97706)' : (category.color || 'var(--action-primary)'));
    const statusText = pct >= 100
      ? ('Over by ' + fmtMoney(spent - effectiveLimit))
      : (fmtMoney(Math.max(0, effectiveLimit - spent)) + ' left');
    const isFixed = cb.expenseClass === 'fixed';
    const classBadge = isFixed
      ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0" style="background: var(--primary-container); color: var(--action-primary);">Fixed</span>'
      : '<span class="text-[10px] font-semibold px-1.5 py-0.5 rounded-md shrink-0" style="background: var(--surface-container-low); color: var(--text-muted);">Flexible</span>';
    const rollBadge = carryover > 0
      ? '<span class="text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 tabular-nums" style="background: rgba(22, 163, 74, 0.14); color: var(--fin-income, #16a34a);">+' + fmtNum(carryover) + '</span>'
      : '';

    return '<div class="bg-card p-4 space-y-3 cb-row-card cursor-pointer transition-transform active:scale-[0.99]" data-id="' + escHtml(cb.categoryId) + '">' +
        '<div class="flex items-center gap-3">' +
          '<div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style="background-color: ' + escHtml(category.color || '#6366f1') + '22; color: ' + escHtml(category.color || '#6366f1') + ';">' +
            (window.__xpRenderIcon ? window.__xpRenderIcon(category.icon, 20) : ('<span class="material-symbols-outlined text-[20px]">' + escHtml(category.icon || 'category') + '</span>')) +
          '</div>' +
          '<div class="flex-1 min-w-0">' +
            '<div class="flex items-center justify-between gap-2">' +
              '<div class="flex items-center gap-1.5 min-w-0">' +
                '<span class="text-sm font-bold truncate" style="color: var(--text-primary);">' + escHtml(category.name) + '</span>' +
                classBadge +
                rollBadge +
              '</div>' +
              '<span class="text-xs font-extrabold tabular-nums shrink-0" style="color: var(--text-primary);">' + fmtMoney(effectiveLimit) + '</span>' +
            '</div>' +
            '<div class="flex items-center justify-between gap-2 mt-0.5 text-[11px] tabular-nums">' +
              '<span style="color: var(--text-secondary);">' + fmtMoney(spent) + ' spent · ' + pct + '%</span>' +
              '<span class="font-semibold" style="color: ' + (pct >= 100 ? 'var(--fin-expense, #dc2626)' : 'var(--text-muted)') + ';">' + statusText + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="flex items-center gap-1 shrink-0">' +
            '<button type="button" class="xp-pop-btn edit-cb-trigger w-9 h-9 rounded-xl flex items-center justify-center transition-transform active:scale-90" style="background: var(--btn-in-card-bg, var(--surface-container)); color: var(--text-secondary);" aria-label="Edit ' + escHtml(category.name) + ' limit" data-id="' + escHtml(cb.categoryId) + '">' +
              '<span class="material-symbols-outlined text-[18px]">edit</span>' +
            '</button>' +
            '<button type="button" class="xp-pop-btn delete-trigger w-9 h-9 rounded-xl flex items-center justify-center transition-transform active:scale-90" style="background: var(--fin-expense-bg, rgba(220, 38, 38, 0.12)); color: var(--fin-expense, #dc2626);" aria-label="Remove ' + escHtml(category.name) + ' limit" data-id="' + escHtml(cb.categoryId) + '">' +
              '<span class="material-symbols-outlined text-[18px]">delete</span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="w-full h-1.5 rounded-full overflow-hidden" style="background: var(--surface-container);">' +
          '<div class="h-full rounded-full transition-all duration-300" style="width: ' + barPct.toFixed(1) + '%; background: ' + barColor + ';"></div>' +
        '</div>' +
      '</div>';
  }).join('');

  list.querySelectorAll('.delete-trigger').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      confirmDeleteBudget(btn.getAttribute('data-id'));
    };
  });
  list.querySelectorAll('.edit-cb-trigger').forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      openCategoryModal(btn.getAttribute('data-id'));
    };
  });
  list.querySelectorAll('.cb-row-card').forEach(card => {
    card.onclick = () => openCategoryModal(card.getAttribute('data-id'));
  });
};

const refreshAll = () => {
  liveStats = computeLiveCycleStats(budgetCycleStartDay);
  renderPresets();
  renderOverallSpend();
  renderRulesUI();
  renderAllocationSummary();
  renderCategoryBudgets();
  renderSmartAutoFill();
  updateDirtyState();
};

// ── 3D Cylindrical Drum Physics & Renderer ───────────────────────────────────
const drumContainer = document.getElementById('drumContainer');
const rulerCanvas = document.getElementById('rulerCanvas');
const drumCtx = rulerCanvas ? rulerCanvas.getContext('2d') : null;
const soundToggleBtn = document.getElementById('soundToggleBtn');
const soundIcon = document.getElementById('soundIcon');
const decBtn = document.getElementById('decBtn');
const incBtn = document.getElementById('incBtn');

const STEP_VALUE = 500;
const MIN_TICKS = 0;
const MAX_TICKS = 2000; // Up to 1,000,000 on the 3D wheel (manual typing supports up to 5,000,000)
const MAJOR_INTERVAL = 10; // Every 5,000
const MEDIUM_INTERVAL = 5; // Every 2,500

let viewWidth = 340;
let viewHeight = 110;
let cylinderRadius = 165;
let angularStep = 0.088;
const maxVisibleAngle = Math.PI * 0.47;

const clampTick = (val) => Math.min(MAX_TICKS, Math.max(MIN_TICKS, val));
let currentTick = clampTick(Math.round(monthlyBudget / STEP_VALUE));
let targetTick = null;
let velocity = 0;
let isDragging = false;
let lastPointerX = 0;
let lastIntegerTick = currentTick;
let soundEnabled = true;
try {
  const savedSound = localStorage.getItem('xpense_dial_sound');
  if (savedSound === 'false') soundEnabled = false;
} catch (_) {}
let audioCtx = null;

const syncSoundToggleUI = () => {
  if (!soundToggleBtn || !soundIcon) return;
  soundToggleBtn.classList.toggle('is-active', soundEnabled);
  soundToggleBtn.setAttribute('aria-pressed', String(soundEnabled));
  soundIcon.textContent = soundEnabled ? 'volume_up' : 'volume_off';
};
syncSoundToggleUI();

function animateDrumToAmount(amount) {
  const clampedAmt = Math.max(0, Math.min(5000000, Math.round(Number(amount) || 0)));
  monthlyBudget = clampedAmt;
  if (manualInput && manualView && !manualView.classList.contains('hidden')) {
    manualInput.value = clampedAmt > 0 ? formatInputCommas(String(clampedAmt)) : '';
  }
  if (clampedAmt <= MAX_TICKS * STEP_VALUE && clampedAmt % STEP_VALUE === 0) {
    targetTick = clampTick(Math.round(clampedAmt / STEP_VALUE));
  } else {
    targetTick = null;
    currentTick = clampTick(clampedAmt / STEP_VALUE);
    lastIntegerTick = Math.round(currentTick);
  }
  if (drumContainer) drumContainer.setAttribute('aria-valuenow', String(monthlyBudget));
  refreshAll();
  draw3DCylinder();
}

let lastDialHapticTs = 0;
function playMechanicalTick(isMajor) {
  if (!soundEnabled) return;
  if (isMajor) {
    const nowMs = Date.now();
    if (nowMs - lastDialHapticTs >= 90) {
      lastDialHapticTs = nowMs;
      try {
        if (window.__stitchPost) {
          window.__stitchPost({ type: 'haptic', style: 'selection' });
        } else if (navigator.vibrate) {
          navigator.vibrate(5);
        }
      } catch (_) {}
    }
  }
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtx) audioCtx = new AudioCtor();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isMajor ? 780 : 1120, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.022);
    gain.gain.setValueAtTime(isMajor ? 0.22 : 0.10, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  } catch (_) {}
}

function formatCompactTick(amount) {
  if (amount >= 1000000) return (amount / 1000000).toFixed(amount % 1000000 === 0 ? 0 : 1) + 'M';
  if (amount >= 1000) {
    const k = amount / 1000;
    return Number.isInteger(k) ? k + 'k' : k.toFixed(1) + 'k';
  }
  return String(amount);
}

function draw3DCylinder() {
  if (!drumCtx) return;
  drumCtx.clearRect(0, 0, viewWidth, viewHeight);
  const isDark = document.documentElement.classList.contains('dark');
  const centerX = viewWidth / 2;
  const baselineY = viewHeight - 12;
  const visibleRange = Math.ceil(maxVisibleAngle / angularStep) + 1;
  const centerIndex = Math.round(currentTick);
  const startTick = Math.max(MIN_TICKS, centerIndex - visibleRange);
  const endTick = Math.min(MAX_TICKS, centerIndex + visibleRange);

  drumCtx.textAlign = 'center';
  drumCtx.textBaseline = 'middle';

  for (let i = startTick; i <= endTick; i++) {
    const deltaTicks = i - currentTick;
    const theta = deltaTicks * angularStep;
    if (Math.abs(theta) > maxVisibleAngle) continue;

    const depth = Math.cos(theta);
    const perspectiveScale = 0.42 + 0.58 * Math.pow(depth, 1.35);
    const x = centerX + Math.sin(theta) * cylinderRadius;

    const isMajor = i % MAJOR_INTERVAL === 0;
    const isMedium = i % MEDIUM_INTERVAL === 0 && !isMajor;
    const distFromCenter = Math.abs(deltaTicks);
    const centerBoost = Math.max(0, 1 - distFromCenter / 1.4);

    let baseTickHeight = 16;
    let baseLineWidth = 1.25;
    let alpha = 0.22 + 0.55 * depth;

    if (isMajor) {
      baseTickHeight = 35;
      baseLineWidth = 2.2;
      alpha = 0.35 + 0.65 * depth;
    } else if (isMedium) {
      baseTickHeight = 24;
      baseLineWidth = 1.65;
      alpha = 0.28 + 0.6 * depth;
    }

    const scaledHeight = baseTickHeight * perspectiveScale * (1 + centerBoost * 0.14);
    const scaledWidth = baseLineWidth * (0.65 + 0.45 * depth);

    drumCtx.beginPath();
    drumCtx.lineCap = 'round';
    drumCtx.lineWidth = scaledWidth;

    if (centerBoost > 0.55) {
      drumCtx.strokeStyle = isDark
        ? 'rgba(165, 180, 252, ' + Math.min(1, alpha + 0.25) + ')'
        : 'rgba(79, 70, 229, ' + Math.min(1, alpha + 0.25) + ')';
    } else if (isMajor) {
      drumCtx.strokeStyle = isDark
        ? 'rgba(241, 245, 249, ' + alpha + ')'
        : 'rgba(15, 23, 42, ' + alpha + ')';
    } else {
      drumCtx.strokeStyle = isDark
        ? 'rgba(148, 163, 184, ' + alpha + ')'
        : 'rgba(71, 85, 105, ' + (alpha * 0.85) + ')';
    }

    drumCtx.moveTo(x, baselineY);
    drumCtx.lineTo(x, baselineY - scaledHeight);
    drumCtx.stroke();

    if (isMajor) {
      const fontSize = Math.round((9 + 5.2 * Math.pow(depth, 1.2)) * (1 + centerBoost * 0.12));
      const labelY = baselineY - scaledHeight - (11 + 5 * depth);
      drumCtx.save();
      drumCtx.translate(x, labelY);
      drumCtx.scale(Math.max(0.45, depth), 1);
      drumCtx.font = (centerBoost > 0.5 ? '800 ' : '600 ') + fontSize + 'px Inter, system-ui, sans-serif';
      drumCtx.fillStyle = centerBoost > 0.5
        ? (isDark ? '#c7d2fe' : '#4338ca')
        : (isDark ? 'rgba(203, 213, 225, ' + (0.25 + 0.72 * depth) + ')' : 'rgba(51, 65, 85, ' + (0.28 + 0.7 * depth) + ')');
      drumCtx.fillText(formatCompactTick(i * STEP_VALUE), 0, 0);
      drumCtx.restore();
    }
  }
}

function resizeDrumCanvas() {
  if (!drumContainer || !rulerCanvas || !drumCtx) return;
  const rect = drumContainer.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  viewWidth = Math.max(220, rect.width);
  viewHeight = Math.max(88, rect.height);
  rulerCanvas.width = Math.round(viewWidth * dpr);
  rulerCanvas.height = Math.round(viewHeight * dpr);
  drumCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cylinderRadius = viewWidth * 0.49;
  angularStep = viewWidth >= 500 ? 0.072 : 0.092;
  draw3DCylinder();
}

if (drumContainer) {
  try {
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resizeDrumCanvas).observe(drumContainer);
    }
  } catch (_) {}
  window.addEventListener('resize', resizeDrumCanvas);
  document.addEventListener('xpense:theme-changed', draw3DCylinder);
  resizeDrumCanvas();
  setTimeout(resizeDrumCanvas, 80);
}

function animateDrum() {
  if (targetTick !== null) {
    const diff = targetTick - currentTick;
    currentTick += diff * 0.22;
    if (Math.abs(diff) < 0.01) {
      currentTick = targetTick;
      targetTick = null;
    }
  } else if (!isDragging) {
    if (Math.abs(velocity) > 0.015) {
      currentTick = clampTick(currentTick + velocity);
      velocity *= 0.91;
      if (currentTick === MIN_TICKS || currentTick === MAX_TICKS) velocity = 0;
    } else {
      velocity = 0;
      const nearest = Math.round(currentTick);
      const snapDiff = nearest - currentTick;
      if (Math.abs(snapDiff) > 0.002) {
        currentTick += snapDiff * 0.26;
      } else {
        currentTick = nearest;
      }
    }
  }

  const activeInteger = Math.round(currentTick);
  if (activeInteger !== lastIntegerTick) {
    playMechanicalTick(activeInteger % MAJOR_INTERVAL === 0);
    lastIntegerTick = activeInteger;
    monthlyBudget = activeInteger * STEP_VALUE;
    if (drumContainer) drumContainer.setAttribute('aria-valuenow', String(monthlyBudget));
    refreshAll();
  }

  draw3DCylinder();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(animateDrum);
  }
}

if (drumContainer) {
  let touchIntent = null; // 'horiz' | 'vert' | null
  let touchStartX = 0;
  let touchStartY = 0;

  drumContainer.addEventListener('touchstart', (e) => {
    if (!e.touches || !e.touches[0]) return;
    touchIntent = null;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  drumContainer.addEventListener('touchmove', (e) => {
    if (!e.touches || !e.touches[0]) return;
    const dx = e.touches[0].clientX - touchStartX;
    const dy = e.touches[0].clientY - touchStartY;
    if (!touchIntent && (Math.abs(dx) > 5 || Math.abs(dy) > 5)) {
      touchIntent = Math.abs(dx) >= Math.abs(dy) ? 'horiz' : 'vert';
    }
    if (touchIntent === 'horiz' && e.cancelable) {
      e.preventDefault();
    }
  }, { passive: false });

  drumContainer.addEventListener('pointerdown', (e) => {
    isDragging = true;
    targetTick = null;
    velocity = 0;
    lastPointerX = e.clientX;
    try { drumContainer.setPointerCapture(e.pointerId); } catch (_) {}
  });
  drumContainer.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointerX;
    const pixelsPerTick = Math.max(8, cylinderRadius * angularStep * 0.85);
    const deltaTicks = -dx / pixelsPerTick;
    currentTick = clampTick(currentTick + deltaTicks);
    velocity = deltaTicks * 0.85;
    lastPointerX = e.clientX;
  });
  const endDrag = (e) => {
    if (!isDragging) return;
    isDragging = false;
    try {
      if (e && e.pointerId !== undefined && drumContainer.hasPointerCapture(e.pointerId)) {
        drumContainer.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}
  };
  drumContainer.addEventListener('pointerup', endDrag);
  drumContainer.addEventListener('pointercancel', endDrag);
  drumContainer.addEventListener('wheel', (e) => {
    e.preventDefault();
    targetTick = null;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    velocity += delta * 0.008;
  }, { passive: false });
  drumContainer.addEventListener('keydown', (e) => {
    const base = targetTick !== null ? targetTick : Math.round(currentTick);
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      animateDrumToAmount(Math.max(0, (base - 1) * STEP_VALUE));
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      animateDrumToAmount(Math.min(5000000, (base + 1) * STEP_VALUE));
    }
  });
}

const stepMonthlyBudgetBy = (deltaAmount) => {
  if (monthlyBudget > MAX_TICKS * STEP_VALUE || monthlyBudget % STEP_VALUE !== 0) {
    const next = Math.max(0, Math.min(5000000, Math.round((monthlyBudget + deltaAmount) / STEP_VALUE) * STEP_VALUE));
    playMechanicalTick(next % (MAJOR_INTERVAL * STEP_VALUE) === 0);
    animateDrumToAmount(next);
    return;
  }
  const baseTick = targetTick !== null ? targetTick : Math.round(currentTick);
  const nextTick = clampTick(baseTick + Math.round(deltaAmount / STEP_VALUE));
  if (nextTick === baseTick && deltaAmount > 0 && monthlyBudget >= MAX_TICKS * STEP_VALUE) {
    animateDrumToAmount(monthlyBudget + deltaAmount);
    return;
  }
  animateDrumToAmount(nextTick * STEP_VALUE);
};

if (decBtn) decBtn.onclick = () => stepMonthlyBudgetBy(-STEP_VALUE);
if (incBtn) incBtn.onclick = () => stepMonthlyBudgetBy(STEP_VALUE);

if (soundToggleBtn && soundIcon) {
  soundToggleBtn.onclick = () => {
    soundEnabled = !soundEnabled;
    try { localStorage.setItem('xpense_dial_sound', soundEnabled ? 'true' : 'false'); } catch (_) {}
    syncSoundToggleUI();
    if (soundEnabled) playMechanicalTick(true);
  };
}

// ── Smart Auto-Fill Actions ──────────────────────────────────────────────────
const applyAutofillSuggestion = (key, sug, label) => {
  const statusText = document.getElementById('autofill-status-text');
  if (!sug) return;
  if (!autofillUndoState) {
    autofillUndoState = {
      monthlyBudget,
      categoryBudgets: categoryBudgets.map(cb => ({ ...cb })),
    };
  }
  activeAutofillKey = key;
  categoryBudgets = (sug.categoryBudgets || []).map(cb => ({
    categoryId: cb.categoryId,
    amount: Number(cb.amount) || 0,
    expenseClass: cb.expenseClass === 'fixed' ? 'fixed' : 'flexible',
    rollover: typeof cb.rollover === 'boolean' ? cb.rollover : undefined,
  }));
  if (statusText) statusText.textContent = 'Applied ' + label + ' — review below or tap Undo';
  animateDrumToAmount(sug.monthlyBudget);
  showToast('Applied ' + label + ' (' + categoryBudgets.length + ' category limits)', 'success');
};

const avgBtnEl = document.getElementById('btn-suggest-avg');
const splitBtnEl = document.getElementById('btn-suggest-split');
const undoBtnEl = document.getElementById('btn-undo-autofill');

if (avgBtnEl) {
  avgBtnEl.onclick = () => {
    const statusText = document.getElementById('autofill-status-text');
    if (!suggestions.threeMonthAvg) {
      if (statusText) statusText.textContent = 'No past expenses recorded yet — try 50/30/20 Split first.';
      showToast('Record a few expenses first to compute a 3-Month Average.', 'info');
      return;
    }
    applyAutofillSuggestion('avg', suggestions.threeMonthAvg, '3-Month Average');
  };
}
if (splitBtnEl) {
  splitBtnEl.onclick = () => {
    const liveSplit = computeLiveFiftyThirtyTwenty();
    if (!liveSplit.categoryBudgets || liveSplit.categoryBudgets.length === 0) {
      showToast('Add expense categories first in Category Settings.', 'warning');
      return;
    }
    applyAutofillSuggestion('split', liveSplit, '50/30/20 Split');
  };
}
if (undoBtnEl) {
  undoBtnEl.onclick = () => {
    if (!autofillUndoState) return;
    const prev = autofillUndoState;
    autofillUndoState = null;
    activeAutofillKey = null;
    categoryBudgets = prev.categoryBudgets;
    animateDrumToAmount(prev.monthlyBudget);
    showToast('Restored previous budget limits.', 'info');
  };
}

// ── Cycle Start Day, Alert Thresholds & Rollover Wiring ──────────────────────
document.querySelectorAll('.cycle-day-chip').forEach((btn) => {
  btn.onclick = () => {
    budgetCycleStartDay = Math.max(1, Math.min(28, Number(btn.getAttribute('data-cycle-day')) || 1));
    refreshAll();
  };
});
const cycleDecBtn = document.getElementById('cycle-day-dec');
const cycleIncBtn = document.getElementById('cycle-day-inc');
if (cycleDecBtn) {
  cycleDecBtn.onclick = () => {
    budgetCycleStartDay = budgetCycleStartDay <= 1 ? 28 : budgetCycleStartDay - 1;
    refreshAll();
  };
}
if (cycleIncBtn) {
  cycleIncBtn.onclick = () => {
    budgetCycleStartDay = budgetCycleStartDay >= 28 ? 1 : budgetCycleStartDay + 1;
    refreshAll();
  };
}

document.querySelectorAll('.threshold-chip').forEach((btn) => {
  btn.onclick = () => {
    const t = Number(btn.getAttribute('data-threshold'));
    if (budgetAlertThresholds.includes(t)) {
      budgetAlertThresholds = budgetAlertThresholds.filter(x => x !== t);
    } else {
      budgetAlertThresholds = [...budgetAlertThresholds, t].sort((a, b) => a - b);
    }
    refreshAll();
  };
});

const rolloverSwitchEl = document.getElementById('toggle-budget-rollover');
const rolloverRowEl = document.getElementById('rollover-toggle-row');
const toggleGlobalRollover = () => {
  budgetRolloverEnabled = !budgetRolloverEnabled;
  refreshAll();
};
if (rolloverRowEl) {
  rolloverRowEl.onclick = (e) => {
    e.preventDefault();
    toggleGlobalRollover();
  };
} else if (rolloverSwitchEl) {
  rolloverSwitchEl.onclick = toggleGlobalRollover;
}

// ── Manual Exact Input Toggle ────────────────────────────────────────────────
const trigger = document.getElementById('manual-budget-trigger');
const triggerLabel = document.getElementById('manual-trigger-label');
const sliderView = document.getElementById('slider-view');
const manualView = document.getElementById('manual-view');
const manualCancel = document.getElementById('manual-cancel');
const manualSave = document.getElementById('manual-save');

const toggleManualView = (show) => {
  if (!sliderView || !manualView) return;
  if (show) {
    sliderView.classList.add('hidden');
    manualView.classList.remove('hidden');
    if (triggerLabel) triggerLabel.textContent = 'Wheel';
    if (manualInput) {
      manualInput.value = monthlyBudget > 0 ? formatInputCommas(String(monthlyBudget)) : '';
      try { manualInput.focus(); } catch (_) {}
    }
    if (manualFieldWrap) manualFieldWrap.classList.remove('is-error');
  } else {
    manualView.classList.add('hidden');
    sliderView.classList.remove('hidden');
    if (triggerLabel) triggerLabel.textContent = 'Type';
    setTimeout(resizeDrumCanvas, 20);
  }
};

if (trigger && sliderView && manualView) {
  trigger.onclick = () => toggleManualView(manualView.classList.contains('hidden'));
}
if (targetReadoutBtn && manualView) {
  targetReadoutBtn.onclick = () => toggleManualView(manualView.classList.contains('hidden'));
}
if (manualCancel) {
  manualCancel.onclick = () => toggleManualView(false);
}
if (manualInput) {
  manualInput.addEventListener('input', () => {
    if (!window.__stitchSetupNumericInput) {
      manualInput.value = formatInputCommas(manualInput.value);
    }
    if (manualFieldWrap) manualFieldWrap.classList.remove('is-error');
  });
  manualInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && manualSave) {
      e.preventDefault();
      manualSave.click();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      toggleManualView(false);
    }
  });
}
if (manualSave && manualInput) {
  manualSave.onclick = () => {
    const val = parseAmt(manualInput.value);
    if (isNaN(val) || val < 0 || val > 5000000) {
      if (manualFieldWrap) manualFieldWrap.classList.add('is-error');
      if (manualHint) {
        manualHint.textContent = 'Please enter a valid amount between 0 and 5,000,000.';
        manualHint.style.color = 'var(--fin-expense, #dc2626)';
      }
      return;
    }
    if (manualHint) {
      manualHint.textContent = 'Enter any cycle limit from 0 up to 5,000,000.';
      manualHint.style.color = 'var(--text-muted)';
    }
    animateDrumToAmount(val);
    toggleManualView(false);
  };
}

// ── Category Limit Modal ─────────────────────────────────────────────────────
function confirmDeleteBudget(id) {
  if (!id) return;
  const doDelete = () => {
    categoryBudgets = categoryBudgets.filter(cb => cb.categoryId !== id);
    refreshAll();
    showToast('Category limit removed.', 'info');
  };
  if (window.__stitchConfirm) {
    window.__stitchConfirm({
      variant: 'danger',
      title: 'Remove Category Limit',
      message: 'Stop tracking a cycle spending limit for this category?',
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      onConfirm: doDelete
    });
  } else {
    doDelete();
  }
}

const categoryModal = document.getElementById('category-modal');
const modalTitle = document.getElementById('category-modal-title');
const modalAmountInput = document.getElementById('modal-category-amount');
const modalAmountWrap = document.getElementById('modal-amount-wrap');
const modalQuickAmounts = document.getElementById('modal-quick-amounts');
const modalErrorMsg = document.getElementById('modal-error-msg');
const modalClassFlexBtn = document.getElementById('modal-class-flexible');
const modalClassFixedBtn = document.getElementById('modal-class-fixed');
const modalRolloverSwitch = document.getElementById('modal-category-rollover');
const modalRolloverRow = document.getElementById('modal-rollover-row');
let modalStackId = null;

const syncModalControls = () => {
  if (modalClassFlexBtn) modalClassFlexBtn.classList.toggle('is-active', modalExpenseClass === 'flexible');
  if (modalClassFixedBtn) modalClassFixedBtn.classList.toggle('is-active', modalExpenseClass === 'fixed');
  if (modalRolloverSwitch) modalRolloverSwitch.setAttribute('aria-checked', modalRollover ? 'true' : 'false');
};

if (modalClassFlexBtn) {
  modalClassFlexBtn.onclick = () => {
    modalExpenseClass = 'flexible';
    modalClassTouched = true;
    syncModalControls();
  };
}
if (modalClassFixedBtn) {
  modalClassFixedBtn.onclick = () => {
    modalExpenseClass = 'fixed';
    modalClassTouched = true;
    syncModalControls();
  };
}
const toggleModalRollover = (e) => {
  if (e) e.preventDefault();
  modalRollover = !modalRollover;
  syncModalControls();
};
if (modalRolloverRow) {
  modalRolloverRow.onclick = toggleModalRollover;
} else if (modalRolloverSwitch) {
  modalRolloverSwitch.onclick = toggleModalRollover;
}

const closeCategoryModal = (fromBackStack) => {
  if (!categoryModal) return;
  categoryModal.classList.add('hidden');
  if (modalErrorMsg) {
    modalErrorMsg.classList.add('hidden');
    modalErrorMsg.textContent = '';
  }
  if (modalAmountWrap) modalAmountWrap.classList.remove('is-error');
  if (modalStackId) {
    const idToRemove = modalStackId;
    modalStackId = null;
    if (!fromBackStack && window.__stitchUI && typeof window.__stitchUI.unregisterCustomModal === 'function') {
      try { window.__stitchUI.unregisterCustomModal(idToRemove); } catch (_) {}
    } else if (fromBackStack && window.__stitchUI && typeof window.__stitchUI.unregisterCustomModal === 'function') {
      try { window.__stitchUI.unregisterCustomModal(idToRemove); } catch (_) {}
    }
  }
};

const renderModalQuickAmounts = () => {
  if (!modalQuickAmounts || !modalAmountInput) return;
  const chips = [
    { label: '2k', value: 2000 },
    { label: '5k', value: 5000 },
    { label: '10k', value: 10000 },
    { label: '20k', value: 20000 },
  ];
  const otherAllocated = categoryBudgets
    .filter(cb => cb.categoryId !== selectedCategoryId)
    .reduce((s, cb) => s + (Number(cb.amount) || 0), 0);
  const remBuffer = Math.max(0, monthlyBudget - otherAllocated);
  if (remBuffer > 0 && !chips.some(c => c.value === remBuffer)) {
    chips.push({ label: 'Buffer (' + fmtNum(remBuffer) + ')', value: remBuffer });
  }
  modalQuickAmounts.innerHTML = chips.map(c =>
    '<button type="button" class="pill-toggle h-7 px-2.5 rounded-lg text-[11px] font-bold tabular-nums active:scale-95" data-quick-amt="' + c.value + '">' + escHtml(c.label) + '</button>'
  ).join('');
  modalQuickAmounts.querySelectorAll('[data-quick-amt]').forEach(btn => {
    btn.onclick = () => {
      const v = Number(btn.getAttribute('data-quick-amt') || 0);
      modalAmountInput.value = formatInputCommas(String(v));
      if (modalAmountWrap) modalAmountWrap.classList.remove('is-error');
      if (modalErrorMsg) modalErrorMsg.classList.add('hidden');
    };
  });
};

const renderCategoryPicker = () => {
  const grid = document.getElementById('category-picker-grid');
  if (!grid) return;
  const categories = (data.categories || []).filter(c => c.type === 'expense');
  if (categories.length === 0) {
    grid.innerHTML = '<div class="col-span-3 sm:col-span-4 p-5 text-center text-xs rounded-2xl border border-dashed space-y-2.5" style="color: var(--text-muted); border-color: var(--border-subtle); background: var(--surface-container-low);">' +
      '<p>No expense categories found yet.</p>' +
      '<button type="button" id="btn-go-manage-categories" class="h-8 px-3 rounded-full text-xs font-bold" style="background: var(--action-primary); color: var(--action-primary-text);">Manage Categories</button>' +
    '</div>';
    const goBtn = document.getElementById('btn-go-manage-categories');
    if (goBtn) {
      goBtn.onclick = () => {
        closeCategoryModal();
        window.__stitchPost({ type: 'navigate', route: 'categories' });
      };
    }
    return;
  }

  const budgetedIds = new Set(categoryBudgets.map(cb => cb.categoryId));
  grid.innerHTML = categories.map(c => {
    const isSelected = selectedCategoryId === c.id;
    const hasBudget = budgetedIds.has(c.id);
    const borderStyle = isSelected
      ? 'border: 1.5px solid var(--selected-border, var(--action-primary)); background: var(--selected-bg, var(--primary-container)); box-shadow: var(--btn-pop-shadow);'
      : 'border: 1px solid transparent; background: var(--btn-in-card-bg, var(--surface-container)); box-shadow: var(--btn-pop-shadow);';
    return '<button type="button" class="xp-pop-btn category-item relative flex flex-col items-center gap-1.5 p-2.5 rounded-2xl transition-all active:scale-95" style="' + borderStyle + '" data-id="' + escHtml(c.id) + '">' +
      (hasBudget ? '<span class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full" style="background: var(--action-primary);"></span>' : '') +
      '<div class="w-10 h-10 rounded-xl flex items-center justify-center pointer-events-none" style="background-color: ' + escHtml(c.color || '#6366f1') + '22; color: ' + escHtml(c.color || '#6366f1') + ';">' +
        (window.__xpRenderIcon ? window.__xpRenderIcon(c.icon, 20) : ('<span class="material-symbols-outlined text-[20px]">' + escHtml(c.icon || 'category') + '</span>')) +
      '</div>' +
      '<span class="text-[11px] font-semibold truncate w-full text-center pointer-events-none" style="color: var(--text-primary);">' + escHtml(c.name) + '</span>' +
    '</button>';
  }).join('');

  grid.querySelectorAll('.category-item').forEach(btn => {
    btn.onclick = () => {
      selectedCategoryId = btn.getAttribute('data-id');
      const catObj = categories.find(c => c.id === selectedCategoryId);
      const existing = categoryBudgets.find(cb => cb.categoryId === selectedCategoryId);
      if (existing) {
        if (modalAmountInput && !modalAmountInput.value) modalAmountInput.value = formatInputCommas(String(existing.amount));
        modalExpenseClass = existing.expenseClass === 'fixed' ? 'fixed' : 'flexible';
        modalRollover = typeof existing.rollover === 'boolean' ? existing.rollover : budgetRolloverEnabled;
        syncModalControls();
      } else if (catObj && !modalClassTouched) {
        modalExpenseClass = inferExpenseClass(catObj.name);
        syncModalControls();
      }
      if (modalErrorMsg) modalErrorMsg.classList.add('hidden');
      renderModalQuickAmounts();
      renderCategoryPicker();
    };
  });
};

const openCategoryModal = (catId) => {
  if (!categoryModal || !modalAmountInput) return;
  const existing = catId ? categoryBudgets.find(cb => cb.categoryId === catId) : null;
  selectedCategoryId = catId || null;
  modalClassTouched = Boolean(existing);
  modalExpenseClass = existing ? (existing.expenseClass === 'fixed' ? 'fixed' : 'flexible') : 'flexible';
  modalRollover = existing && typeof existing.rollover === 'boolean' ? existing.rollover : budgetRolloverEnabled;
  if (modalTitle) modalTitle.textContent = existing ? 'Edit Category Limit' : 'Set Category Limit';
  const saveBtn = document.getElementById('modal-save-btn');
  if (saveBtn) saveBtn.textContent = existing ? 'Update Limit' : 'Set Limit';
  modalAmountInput.value = existing ? formatInputCommas(String(existing.amount)) : '';
  if (modalErrorMsg) {
    modalErrorMsg.classList.add('hidden');
    modalErrorMsg.textContent = '';
  }
  if (modalAmountWrap) modalAmountWrap.classList.remove('is-error');
  syncModalControls();
  renderModalQuickAmounts();
  renderCategoryPicker();
  categoryModal.classList.remove('hidden');
  if (window.__stitchUI && typeof window.__stitchUI.registerCustomModal === 'function') {
    if (modalStackId && typeof window.__stitchUI.unregisterCustomModal === 'function') {
      try { window.__stitchUI.unregisterCustomModal(modalStackId); } catch (_) {}
    }
    modalStackId = window.__stitchUI.registerCustomModal(closeCategoryModal, true);
  }
};

const addCategoryBtn = document.getElementById('add-category-budget-btn');
const modalCancelBtn = document.getElementById('modal-cancel-btn');
const modalCloseX = document.getElementById('modal-close-x');
const modalBackdrop = document.getElementById('category-modal-backdrop');
const modalSaveBtn = document.getElementById('modal-save-btn');

if (addCategoryBtn) addCategoryBtn.onclick = () => openCategoryModal(null);
if (modalCancelBtn) modalCancelBtn.onclick = () => closeCategoryModal(false);
if (modalCloseX) modalCloseX.onclick = () => closeCategoryModal(false);
if (modalBackdrop) modalBackdrop.onclick = () => closeCategoryModal(false);

if (modalAmountInput) {
  modalAmountInput.addEventListener('input', () => {
    if (!window.__stitchSetupNumericInput) {
      modalAmountInput.value = formatInputCommas(modalAmountInput.value);
    }
    if (modalAmountWrap) modalAmountWrap.classList.remove('is-error');
    if (modalErrorMsg) modalErrorMsg.classList.add('hidden');
  });
  modalAmountInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && modalSaveBtn) {
      e.preventDefault();
      modalSaveBtn.click();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeCategoryModal(false);
    }
  });
}

if (modalSaveBtn && modalAmountInput) {
  modalSaveBtn.onclick = () => {
    const amount = parseAmt(modalAmountInput.value);
    if (!selectedCategoryId) {
      if (modalErrorMsg) {
        modalErrorMsg.textContent = 'Please select an expense category above first.';
        modalErrorMsg.classList.remove('hidden');
      }
      return;
    }
    if (isNaN(amount) || amount <= 0) {
      if (modalAmountWrap) modalAmountWrap.classList.add('is-error');
      if (modalErrorMsg) {
        modalErrorMsg.textContent = 'Please enter a cycle limit greater than 0.';
        modalErrorMsg.classList.remove('hidden');
      }
      try { modalAmountInput.focus(); } catch (_) {}
      return;
    }
    const existingIdx = categoryBudgets.findIndex(cb => cb.categoryId === selectedCategoryId);
    const updated = {
      categoryId: selectedCategoryId,
      amount: Math.round(amount),
      expenseClass: modalExpenseClass,
      rollover: modalRollover
    };
    if (existingIdx >= 0) {
      categoryBudgets[existingIdx] = updated;
    } else {
      categoryBudgets.push(updated);
    }
    refreshAll();
    closeCategoryModal(false);
  };
}

// Initial render + start 3D drum render loop
refreshAll();
if (drumCtx) {
  animateDrum();
}

// Save & Back actions
const commitSave = () => {
  if (isSaving) return;
  isSaving = true;
  const saveBtnEl = document.getElementById('main-save-budget-btn');
  const saveLabel = document.getElementById('main-save-label');
  if (saveBtnEl) {
    saveBtnEl.disabled = true;
    saveBtnEl.classList.add('opacity-75');
  }
  if (saveLabel) saveLabel.textContent = 'Saving...';
  setTimeout(() => {
    isSaving = false;
    if (saveBtnEl) {
      saveBtnEl.disabled = false;
      saveBtnEl.classList.remove('opacity-75');
    }
    if (saveLabel) saveLabel.textContent = 'Save Budget Settings';
  }, 1500);
  window.__stitchPost({
    type: 'settings.budget.save',
    monthlyBudget: monthlyBudget,
    categoryBudgets: categoryBudgets,
    budgetAlertThresholds: [...budgetAlertThresholds].sort((a, b) => a - b),
    budgetCycleStartDay: budgetCycleStartDay,
    budgetRolloverEnabled: budgetRolloverEnabled
  });
};

const mainSave = document.getElementById('main-save-budget-btn');
if (mainSave) mainSave.onclick = commitSave;

const back = document.getElementById('budget-back-btn') || document.querySelector('header button');
if (back) {
  back.addEventListener('click', () => {
    if (!isDirty()) {
      window.__stitchPost({ type: 'back' });
      return;
    }
    if (typeof window.__stitchConfirm === 'function') {
      window.__stitchConfirm({
        variant: 'info',
        title: 'Save Budget Changes?',
        message: 'You have unsaved budget updates. Would you like to save them before leaving?',
        confirmLabel: 'Save & Exit',
        cancelLabel: 'Discard',
        onConfirm: () => commitSave(),
        onCancel: () => window.__stitchPost({ type: 'back' })
      });
    } else {
      commitSave();
    }
  });
}
`
}

export function notificationsScript() {
  return `
${sharedScript()}
const data = window.__STITCH_DATA__ || {};
const toggle1 = document.getElementById('toggle1');
const toggle2 = document.getElementById('toggle2');
const toggle3 = document.getElementById('toggle3');
const toggleMonthly = document.getElementById('toggle-monthly-summary');
const toggleQuiet = document.getElementById('toggle-quiet-hours');
const quietRange = document.getElementById('quiet-hours-range');
const quietStart = document.getElementById('quiet-start-time');
const quietEnd = document.getElementById('quiet-end-time');
const freqBtns = [...document.querySelectorAll('.freq-opt-btn')];
const snoozeBtn = document.getElementById('btn-snooze-reminders');
const snoozeLabel = document.getElementById('snooze-status-label');
const toggleSms = document.getElementById('toggle-sms-detection');
const notifBadge = document.getElementById('perm-notif-status');
const smsBadge = document.getElementById('perm-sms-status');
const manageBtn = document.getElementById('btn-manage-os-perms');
const manageLabel = document.getElementById('btn-manage-os-label');
const refreshBtn = document.getElementById('btn-refresh-perms');

let selectedFreq = data.reminderFrequency || 'weekly';
let snoozedUntil = data.snoozedUntil || '';

if (toggle1) toggle1.checked = !!data.billReminders;
if (toggle2) toggle2.checked = !!data.weeklyDigest;
if (toggle3) toggle3.checked = data.loanReminders !== false;
if (toggleMonthly) toggleMonthly.checked = !!data.monthlySummary;
if (toggleQuiet) toggleQuiet.checked = !!data.quietHoursEnabled;
if (quietStart) quietStart.value = data.quietHoursStart || '22:00';
if (quietEnd) quietEnd.value = data.quietHoursEnd || '07:00';

const syncQuietUI = () => {
  if (quietRange) quietRange.classList.toggle('hidden', !(toggleQuiet && toggleQuiet.checked));
};
syncQuietUI();
if (toggleQuiet) toggleQuiet.addEventListener('change', syncQuietUI);

const syncFreqUI = () => {
  freqBtns.forEach((btn) => {
    const active = btn.getAttribute('data-freq-opt') === selectedFreq;
    btn.className = 'freq-opt-btn no-min-touch py-2 rounded-lg text-[11px] font-bold transition-all ' +
      (active ? 'bg-primary text-on-primary shadow-sm' : 'text-on-surface-variant');
  });
};
syncFreqUI();
freqBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedFreq = btn.getAttribute('data-freq-opt') || 'weekly';
    syncFreqUI();
  });
});

const syncSnoozeUI = () => {
  const active = Boolean(snoozedUntil && new Date(snoozedUntil).getTime() > Date.now());
  if (snoozeBtn) snoozeBtn.textContent = active ? 'Resume Now' : 'Snooze 24h';
  if (snoozeLabel) {
    snoozeLabel.textContent = active
      ? 'Optional reminders paused until ' + new Date(snoozedUntil).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : 'Pause optional reminders for 24 hours without disabling them permanently.';
  }
};
syncSnoozeUI();
if (snoozeBtn) {
  snoozeBtn.addEventListener('click', () => {
    const active = Boolean(snoozedUntil && new Date(snoozedUntil).getTime() > Date.now());
    snoozedUntil = active ? '' : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    syncSnoozeUI();
  });
}
if (toggleSms) {
  toggleSms.checked = Boolean(data.smsTransactionDetection);
  toggleSms.addEventListener('change', () => {
    window.__stitchPost({
      type: 'settings.sms.toggle',
      enabled: toggleSms.checked
    });
  });
}

const renderPermissionPills = (perms) => {
  const os = perms || {};
  const notifGranted = Boolean(os.notificationsGranted);
  const smsGranted = Boolean(os.smsGranted);
  const isAndroid = (os.platform || 'android') === 'android';

  if (notifBadge) {
    notifBadge.textContent = notifGranted ? 'Allowed' : 'Disabled';
    notifBadge.className = notifGranted
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300';
  }
  if (smsBadge) {
    if (!isAndroid) {
      smsBadge.textContent = 'Android Only';
      smsBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-surface-container-high text-on-surface-variant';
    } else if (smsGranted) {
      smsBadge.textContent = 'Allowed';
      smsBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
    } else {
      smsBadge.textContent = 'Not Granted';
      smsBadge.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300';
    }
  }
  if (manageBtn && manageLabel) {
    const missingNotif = !notifGranted;
    const missingSms = isAndroid && !smsGranted;
    if (missingNotif || missingSms) {
      manageBtn.classList.remove('hidden');
      manageLabel.textContent = missingNotif && missingSms
        ? 'Grant Notification & SMS Access'
        : (missingNotif ? 'Enable OS Notifications' : 'Grant SMS Read Access');
    } else {
      manageBtn.classList.add('hidden');
    }
  }
};

window.__stitchUpdateNotificationPerms = renderPermissionPills;
window.__stitchSetSmsToggleState = function(enabled) {
  if (toggleSms) toggleSms.checked = Boolean(enabled);
};
renderPermissionPills(data.osPermissions);

if (refreshBtn) {
  refreshBtn.addEventListener('click', () => {
    window.__stitchPost({ type: 'notifications.permissions.refresh' });
  });
}

if (manageBtn) {
  manageBtn.addEventListener('click', () => {
    window.__stitchPost({ type: 'notifications.permissions.request' });
  });
}

const manualImportBtn = document.getElementById('btn-manual-sms-import');
if (manualImportBtn) {
  manualImportBtn.addEventListener('click', () => {
    if (typeof window.__stitchManualSmsImportModal === 'function') {
      window.__stitchManualSmsImportModal();
    }
  });
}

const save = document.getElementById('btn-save-notifications') || [...document.querySelectorAll('button')].find((node) => window.__stitchText(node) === 'Save Preferences');
if (save) {
  save.addEventListener('click', () => {
    save.disabled = true;
    save.classList.add('opacity-70');
    setTimeout(() => {
      save.disabled = false;
      save.classList.remove('opacity-70');
    }, 700);
    window.__stitchPost({
      type: 'settings.notifications.save',
      billReminders: !!(toggle1 && toggle1.checked),
      weeklyDigest: !!(toggle2 && toggle2.checked),
      monthlySummary: !!(toggleMonthly && toggleMonthly.checked),
      unusualSpendAlerts: !!data.unusualSpendAlerts,
      loanReminders: !!(toggle3 && toggle3.checked),
      reminderFrequency: selectedFreq,
      quietHoursEnabled: !!(toggleQuiet && toggleQuiet.checked),
      quietHoursStart: (quietStart && quietStart.value) || '22:00',
      quietHoursEnd: (quietEnd && quietEnd.value) || '07:00',
      snoozedUntil: snoozedUntil || '',
      smsTransactionDetection: !!(toggleSms && toggleSms.checked)
    });
  });
}

const back = document.querySelector('header button');
if (back) {
  back.addEventListener('click', () => window.__stitchPost({ type: 'back' }));
}
`
}

export function helpSupportScript() {
  return `
${sharedScript()}
const data = window.__STITCH_DATA__ || {};
const emailNode = document.getElementById('help-user-email');
if (emailNode) {
  emailNode.textContent = data.email || 'your signed-in account';
}

const searchInput = document.getElementById('help-search-input');
const faqCount = document.getElementById('help-faq-count');
const emptyState = document.getElementById('help-search-empty');
const items = [...document.querySelectorAll('[data-help-item]')];

const setAccordionState = (targetItem, open) => {
  const answer = targetItem.querySelector('[data-help-answer]');
  const icon = targetItem.querySelector('[data-help-icon]');
  targetItem.setAttribute('data-open', open ? 'true' : 'false');
  if (answer) {
    answer.classList.remove('hidden');
    if (!answer.classList.contains('xp-accordion-body')) {
      const inner = document.createElement('div');
      inner.className = 'xp-accordion-inner';
      while (answer.firstChild) inner.appendChild(answer.firstChild);
      answer.appendChild(inner);
      answer.classList.add('xp-accordion-body');
    }
  }
  if (icon) {
    icon.textContent = open ? 'remove' : 'add';
    icon.style.transition = 'transform 180ms var(--motion-curve)';
    icon.style.transform = open ? 'rotate(180deg)' : 'rotate(0deg)';
  }
};

items.forEach((item, index) => {
  const toggle = item.querySelector('[data-help-toggle]');
  const answer = item.querySelector('[data-help-answer]');
  if (!toggle || !answer) return;
  item.classList.add('xp-accordion-item');

  if (index === 0) {
    setAccordionState(item, true);
  } else {
    setAccordionState(item, false);
  }

  toggle.setAttribute('aria-expanded', index === 0 ? 'true' : 'false');
  toggle.addEventListener('click', () => {
    const isOpen = item.getAttribute('data-open') === 'true';
    items.forEach((entry) => {
      setAccordionState(entry, false);
      const t = entry.querySelector('[data-help-toggle]');
      if (t) t.setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) {
      setAccordionState(item, true);
      toggle.setAttribute('aria-expanded', 'true');
    }
  });
});

if (searchInput) {
  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    let visible = 0;
    items.forEach((item) => {
      const keywords = (item.getAttribute('data-help-keywords') || '').toLowerCase();
      const text = (item.textContent || '').toLowerCase();
      const matches = !query || keywords.includes(query) || text.includes(query);
      item.style.display = matches ? '' : 'none';
      if (matches) {
        visible++;
        if (query) setAccordionState(item, true);
      }
    });
    if (faqCount) {
      faqCount.textContent = visible + ' ' + (visible === 1 ? 'topic' : 'topics');
    }
    if (emptyState) {
      emptyState.classList.toggle('hidden', visible > 0);
    }
  });
}

const emailBtn = document.getElementById('btn-help-email');
if (emailBtn) {
  emailBtn.addEventListener('click', () => {
    window.__stitchPost({
      type: 'help.email.support',
      email: data.email || ''
    });
  });
}

const copyBtn = document.getElementById('btn-help-copy-email');
if (copyBtn) {
  copyBtn.addEventListener('click', async () => {
    const address = 'support@xpensetracker.app';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(address);
      }
      if (typeof window.__stitchToast === 'function') {
        window.__stitchToast('Support email copied: ' + address, 'success');
      }
    } catch {
      window.__stitchPost({ type: 'help.copy.email', value: address });
    }
  });
}

const back = document.querySelector('header button');
if (back) {
  back.addEventListener('click', () => window.__stitchPost({ type: 'back' }));
}
`
}
