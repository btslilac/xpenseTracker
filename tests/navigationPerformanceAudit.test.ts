import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { createAccount } from '../src/lib/finance'
import { buildDashboardPayload } from '../src/bridge/payloads/dashboard'
import { buildAnalyticsPayload } from '../src/bridge/payloads/analytics'
import { buildTransactionsPayload } from '../src/bridge/payloads/transactions'
import {
  buildLendingAgreementsPayload,
  buildLendingAnalyticsPayload,
  buildLendingDashboardPayload,
} from '../src/bridge/payloads/lending'
import { buildStitchHtml, buildStitchRoutePayload } from '../src/stitchBridge'
import { lendingAnalyticsScript } from '../src/bridge/scripts/lending'
import type { LoanAgreement, LoanPayment } from '../src/types'

function createSamplePortfolio() {
  const account = createAccount('Grace Wanjiku', 'grace@example.com')
  account.settings.monthlyBudget = 60000
  account.settings.budgetConfigured = true
  account.settings.lending = { enabled: true, hideSettledLoans: false }

  const expCat = account.categories.find((c) => c.type === 'expense')!
  const incCat = account.categories.find((c) => c.type === 'income')!
  const nowIso = new Date().toISOString()

  account.transactions = [
    {
      id: 'tx-1',
      amount: 120000,
      categoryId: incCat.id,
      note: 'Monthly salary',
      date: nowIso,
      type: 'income',
      paymentMethod: 'Bank',
      recurring: false,
    },
    {
      id: 'tx-2',
      amount: 8500,
      categoryId: expCat.id,
      note: 'Groceries & household',
      date: nowIso,
      type: 'expense',
      paymentMethod: 'MPESA',
      recurring: false,
    },
  ]

  const agreements: LoanAgreement[] = [
    {
      id: 'agr-lent-1',
      userId: account.id,
      agreementReference: 'LN-2026-001',
      direction: 'lent',
      agreementCategory: 'formal',
      counterpartyName: 'David Kamau',
      counterpartyPhone: '+254711000111',
      principalAmount: 40000,
      currencyCode: 'KES',
      agreementDate: nowIso,
      originalDueDate: nowIso,
      dueDate: nowIso,
      repaymentFrequency: 'monthly',
      interestType: 'fixed',
      agreedInterestAmount: 4000,
      penaltyType: 'fixed',
      penaltyRate: 0,
      penaltyAmount: 1000,
      penaltyGraceDays: 3,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'agr-borr-1',
      userId: account.id,
      agreementReference: 'LN-2026-002',
      direction: 'borrowed',
      agreementCategory: 'casual',
      relationship: 'Friend',
      counterpartyName: 'Amina Hassan',
      principalAmount: 15000,
      currencyCode: 'KES',
      agreementDate: nowIso,
      originalDueDate: nowIso,
      dueDate: nowIso,
      repaymentFrequency: 'one_time',
      interestType: 'none',
      agreedInterestAmount: 0,
      penaltyType: 'none',
      penaltyRate: 0,
      penaltyAmount: 0,
      penaltyGraceDays: 0,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ]

  const payments: LoanPayment[] = [
    {
      id: 'pay-1',
      userId: account.id,
      agreementId: 'agr-lent-1',
      idempotencyKey: 'idem-1',
      amount: 12000,
      principalComponent: 10000,
      interestComponent: 1500,
      penaltyComponent: 500,
      paymentDate: nowIso,
      paymentMethod: 'MPESA',
      referenceNumber: 'SJK91LM20P',
      notes: 'First installment',
      createdAt: nowIso,
    },
  ]

  return { account, agreements, payments }
}

test('Payload builders memoize unchanged references and invalidate cleanly on financial mutations', () => {
  const { account, agreements, payments } = createSamplePortfolio()

  const dash1 = buildDashboardPayload(account, {}, { agreements, payments })
  const dash2 = buildDashboardPayload(account, {}, { agreements, payments })
  assert.equal(dash1, dash2, 'Dashboard payload should hit reference cache when inputs are unchanged')

  const tx1 = buildTransactionsPayload(account)
  const tx2 = buildTransactionsPayload(account)
  assert.equal(tx1, tx2, 'Transactions payload should hit reference cache when inputs are unchanged')

  const an1 = buildAnalyticsPayload(account)
  const an2 = buildAnalyticsPayload(account)
  assert.equal(an1, an2, 'Analytics payload should hit WeakMap cache for unchanged Account reference')
  assert.equal((an1.views as any).yearly.dateRangeLabel.includes('â€“'), false, 'Yearly date range label must not contain mojibake')

  const ld1 = buildLendingDashboardPayload(account, agreements, payments, null)
  const ld2 = buildLendingDashboardPayload(account, agreements, payments, null)
  assert.equal(ld1, ld2, 'Lending dashboard payload should hit reference cache')

  const la1 = buildLendingAgreementsPayload(account, agreements, payments, {})
  const la2 = buildLendingAgreementsPayload(account, agreements, payments, {})
  assert.equal(la1.agreements, la2.agreements, 'Lending agreements formatted list should hit reference cache')

  const lr1 = buildLendingAnalyticsPayload(account, agreements, payments)
  const lr2 = buildLendingAnalyticsPayload(account, agreements, payments)
  assert.equal(lr1, lr2, 'Lending analytics payload should hit reference cache')

  // Mutate transactions via immutable update (as React state does) -> cache must invalidate immediately
  const updatedAccount = {
    ...account,
    transactions: [
      ...account.transactions,
      {
        id: 'tx-3',
        amount: 4200,
        categoryId: account.categories.find((c) => c.type === 'expense')!.id,
        note: 'Fuel top-up',
        date: new Date().toISOString(),
        type: 'expense' as const,
        paymentMethod: 'Card',
        recurring: false,
      },
    ],
  }
  const dashAfter = buildDashboardPayload(updatedAccount, {}, { agreements, payments }) as any
  assert.notEqual(dashAfter, dash1)
  assert.equal(dashAfter.rawSummary.expenses, 8500 + 4200)

  const txAfter = buildTransactionsPayload(updatedAccount)
  assert.notEqual(txAfter, tx1)
  assert.equal(txAfter.groups[0].items.length, 3)

  // Mutate loan payments -> lending reports cache must invalidate immediately
  const updatedPayments: LoanPayment[] = [
    ...payments,
    {
      id: 'pay-2',
      userId: account.id,
      agreementId: 'agr-borr-1',
      idempotencyKey: 'idem-2',
      amount: 5000,
      principalComponent: 5000,
      interestComponent: 0,
      penaltyComponent: 0,
      paymentDate: new Date().toISOString(),
      paymentMethod: 'MPESA',
      createdAt: new Date().toISOString(),
    },
  ]
  const lrAfter = buildLendingAnalyticsPayload(updatedAccount, agreements, updatedPayments)
  assert.notEqual(lrAfter, lr1)
  assert.equal(lrAfter.borrowedRemainingRaw, 10000)
  assert.equal(lrAfter.borrowedRepaidPct, 33)
})

test('Pre-Tailwind critical shell CSS, standardized skeleton system, reduced motion & theme tokens inject across all themes', () => {
  const { account, agreements, payments } = createSamplePortfolio()
  const themes = [
    { _visualStyle: 'liquid-glass', _colorScheme: 'light', _pureBlack: 'false', _reducedMotion: 'false' },
    { _visualStyle: 'liquid-glass', _colorScheme: 'dark', _pureBlack: 'false', _reducedMotion: 'false' },
    { _visualStyle: 'material-expressive', _colorScheme: 'dark', _pureBlack: 'true', _reducedMotion: 'true' },
  ]

  for (const themeParams of themes) {
    const html = buildStitchHtml(
      'dashboard',
      account,
      {
        ...themeParams,
        _navDirection: 'back',
        _syncMetaJson: JSON.stringify({ isOnline: false, pendingCount: 2 }),
      },
      { agreements, payments, profile: null },
    )

    const criticalIdx = html.indexOf('<style id="xpense-critical-shell-css">')
    const tailwindIdx = html.indexOf('cdn.tailwindcss.com')
    assert.ok(criticalIdx > 0, 'Critical shell CSS must be injected')
    assert.ok(criticalIdx < tailwindIdx, 'Critical shell CSS must appear BEFORE blocking Tailwind CDN script to eliminate white flash')

    assert.ok(html.includes('.hidden { display: none !important; }'), 'Pre-Tailwind .hidden guard must be present')
    assert.ok(html.includes('.xp-skel-card'), 'Standardized card skeleton class must be present')
    assert.ok(html.includes('.xp-skel-summary'), 'Standardized summary skeleton class must be present')
    assert.ok(html.includes('.xp-skel-row'), 'Standardized row skeleton class must be present')
    assert.ok(html.includes('.xp-skel-lending'), 'Standardized lending skeleton class must be present')
    assert.ok(html.includes('.xp-skel-chart'), 'Standardized chart skeleton class must be present')
    assert.ok(html.includes('.xp-skel-profile'), 'Standardized profile skeleton class must be present')
    assert.ok(html.includes('.xp-skel-report'), 'Standardized report skeleton class must be present')
    assert.ok(html.includes('window.__xpSkeleton = function'), 'Reusable skeleton generator helper must be exposed')
    assert.ok(html.includes('window.__applyXpenseSyncStatus = function'), 'Live sync status updater must be exposed')
    assert.ok(html.includes('data-nav-dir="back"'), 'HTML root must carry swappable data-nav-dir attribute')
    assert.ok(html.includes('@media (prefers-reduced-motion: reduce)'), 'OS prefers-reduced-motion media rule must be present')

    if (themeParams._reducedMotion === 'true') {
      assert.ok(html.includes('data-reduced-motion="true"'), 'Reduced motion attribute must be true when enabled')
    }
  }

  // Auth routes must suppress financial sync freshness pill
  const signInHtml = buildStitchHtml('signin', undefined, { _colorScheme: 'dark' })
  assert.ok(signInHtml.includes('var suppressFreshness = true;'))
})

test('Lending & Borrowing Reports renders self-sufficient layout, 6-month cash-flow series, and compiles cleanly', () => {
  const { account, agreements, payments } = createSamplePortfolio()
  const reportPayload = buildLendingAnalyticsPayload(account, agreements, payments)

  assert.equal(reportPayload.monthlySeries.length, 6, '6-month series must always emit 6 stable monthly buckets')
  assert.equal(reportPayload.hasChartActivity, true)
  assert.equal(reportPayload.lentCollectionPct, 30)
  assert.ok(reportPayload.penaltiesReceived.includes('500'))

  const html = buildStitchHtml('lendingAnalytics', account, { _colorScheme: 'dark' }, { agreements, payments })
  assert.ok(html.includes('id="lending-chart-stage"'), 'Chart stage container must exist immediately in HTML')
  assert.ok(html.includes('min-height: 172px'), 'Chart stage must enforce stable height to prevent layout shifts')
  assert.ok(html.includes('id="stat-net-position"'), 'Net Lending Position KPI must exist')
  assert.ok(html.includes('id="stat-lent-recovery-pct"'), 'Recovery rate meter must exist')
  assert.ok(html.includes('id="stat-casual-active"'), 'Casual vs Institutional breakdown must exist')

  // Verify lendingAnalyticsScript has valid JS syntax and executes cleanly against a minimal mocked DOM
  const scriptSource = lendingAnalyticsScript()
  const elements = new Map<string, any>()
  const getEl = (id: string) => {
    if (!elements.has(id)) {
      elements.set(id, {
        id,
        textContent: '',
        innerHTML: '',
        style: {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        querySelectorAll: () => [],
        addEventListener() {},
      })
    }
    return elements.get(id)
  }

  const fakeWin: any = {
    __STITCH_DATA__: reportPayload,
    addEventListener() {},
  }
  const fakeDoc: any = {
    getElementById: getEl,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener() {},
    documentElement: { classList: { contains: () => true } },
    body: { appendChild() {} },
  }

  const runner = new Function('window', 'document', 'sessionStorage', 'localStorage', scriptSource)
  runner(
    fakeWin,
    fakeDoc,
    { getItem: () => null, setItem() {}, removeItem() {} },
    { getItem: () => null, setItem() {}, removeItem() {} },
  )

  assert.equal(getEl('stat-lent-recovery-pct').textContent, '30%')
  assert.equal(getEl('stat-active-count').textContent, '2')
  assert.ok(getEl('lending-chart-stage').innerHTML.includes('data-month-idx="5"'), '6-month interactive bar columns must hydrate')
  assert.equal(typeof fakeWin.__stitchUpdateLendingAnalytics, 'function', 'In-place Lending Reports updater must be registered')
})

test('Templates contain zero blocking external avatar requests and non-avatar routes omit base64 avatar bloat', () => {
  const { account, agreements, payments } = createSamplePortfolio()

  const rootDir = (globalThis as any).process.cwd()
  const templateFiles = [
    path.join(rootDir, 'src', 'templates', 'actions', 'addExpense.ts'),
    path.join(rootDir, 'src', 'templates', 'main', 'analytics.ts'),
    path.join(rootDir, 'src', 'templates', 'main', 'profile.ts'),
    path.join(rootDir, 'src', 'templates', 'main', 'transactions.ts'),
    path.join(rootDir, 'src', 'templates', 'main', 'dashboard.ts'),
  ]

  for (const file of templateFiles) {
    const src = fs.readFileSync(file, 'utf8')
    assert.equal(
      src.includes('api.dicebear.com'),
      false,
      `Template ${path.basename(file)} must not block WebView.onLoadEnd on external api.dicebear.com requests`,
    )
  }

  const dashPayload = buildStitchRoutePayload('dashboard', account, {}, { agreements, payments })
  const lendingReportPayload = buildStitchRoutePayload('lendingAnalytics', account, {}, { agreements, payments })

  assert.ok(dashPayload.avatarUrl.length > 1000, 'Avatar routes should receive default avatar fallback')
  assert.equal(lendingReportPayload.avatarUrl, '', 'Non-avatar routes must omit ~145 KB base64 default avatar')
})

test('Every injected StitchRoute compiles all inline <script> blocks with zero SyntaxError and addCategory renders Tabler icons + live name options', () => {
  const { account, agreements, payments } = createSamplePortfolio()
  const allRoutes = [
    'signin',
    'signup',
    'forgotPassword',
    'dashboard',
    'transactions',
    'analytics',
    'categories',
    'addCategory',
    'editCategory',
    'addExpense',
    'profile',
    'personalInfo',
    'budget',
    'notifications',
    'appearance',
    'helpSupport',
    'lendingDashboard',
    'lendingAgreements',
    'createAgreement',
    'agreementDetails',
    'recordPayment',
    'lendingProfile',
    'lendingAnalytics',
    'updateCenter',
    'privacyDataCenter',
    'parentalConsent',
    'privacyPolicy',
    'termsOfService',
  ] as const

  for (const route of allRoutes) {
    const html = buildStitchHtml(
      route,
      account,
      { id: agreements[0].id, agreementId: agreements[0].id, _colorScheme: 'dark' },
      { agreements, payments, profile: null },
    )
    const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
    assert.ok(scripts.length >= 2, `Route ${route} should contain injected scripts`)
    for (let i = 0; i < scripts.length; i++) {
      const code = scripts[i][1]
      if (!code.trim()) continue
      assert.doesNotThrow(
        () => new Function(code),
        `Route "${route}" script #${i} must compile with zero SyntaxError`,
      )
    }
  }

  // Execute full injected addCategory bundle against a minimal DOM to verify Tabler icons & live name suggestions render
  const addCatHtml = buildStitchHtml('addCategory', account, { _colorScheme: 'dark' })
  const addCatScripts = [...addCatHtml.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)]
  const injectedBundle = addCatScripts[addCatScripts.length - 1][1]

  const els = new Map<string, any>()
  const makeEl = (id: string) => ({
    id,
    value: '',
    textContent: '',
    innerText: '',
    innerHTML: '',
    style: {},
    listeners: {} as Record<string, Function[]>,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    removeAttribute() {},
    getAttribute: () => null,
    querySelectorAll: () => [],
    addEventListener(ev: string, cb: Function) {
      this.listeners[ev] = this.listeners[ev] || []
      this.listeners[ev].push(cb)
    },
    focus() {},
  })
  const getEl = (id: string) => {
    if (!els.has(id)) els.set(id, makeEl(id))
    return els.get(id)
  }

  const fakeWin: any = {
    innerWidth: 390,
    addEventListener() {},
    requestAnimationFrame: (cb: Function) => cb(),
  }
  const fakeDoc: any = {
    documentElement: {
      className: 'dark',
      setAttribute() {},
      classList: { add() {}, remove() {}, toggle() {}, contains: () => true },
    },
    body: { appendChild() {} },
    getElementById: getEl,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: (tag: string) => makeEl(tag),
    addEventListener() {},
    dispatchEvent() {},
  }

  const exec = new Function('window', 'document', 'localStorage', 'sessionStorage', 'CustomEvent', injectedBundle)
  exec(
    fakeWin,
    fakeDoc,
    { getItem: () => null, setItem() {}, removeItem() {} },
    { getItem: () => null, setItem() {}, removeItem() {} },
    function CustomEvent() {},
  )

  assert.ok(
    getEl('icon-picker-grid').innerHTML.includes('xp-tabler-icon'),
    'Add New Category grid must render Tabler SVG icons immediately on load',
  )
  assert.ok(
    getEl('name-suggestions-chips').innerHTML.includes('data-suggest-id='),
    'Popular Expense/Income option chips must render immediately below Category Name',
  )

  // Simulate user typing "Fuel" into Category Name
  const nameInput = getEl('name-input')
  nameInput.value = 'Fuel'
  for (const fn of nameInput.listeners.input || []) {
    fn({ target: nameInput })
  }

  assert.ok(
    getEl('name-suggestions-heading').textContent.includes('Fuel'),
    'Suggestions heading must update live to match typed category name',
  )
  assert.ok(
    getEl('name-suggestions-chips').innerHTML.includes('expense.transport.fuel'),
    'Typing "Fuel" must surface the Fuel Tabler icon option',
  )
  assert.equal(
    getEl('selected-icon-preview-label').textContent,
    'Fuel',
    'Typing "Fuel" must auto-preview the matching Fuel Tabler icon when unlocked',
  )
})
