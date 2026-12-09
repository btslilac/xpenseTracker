import assert from 'node:assert/strict'
import test from 'node:test'
import { inject } from '../src/bridge/inject'
import {
  addCalendarMonths,
  buildPenaltyRolloverUpdate,
  computePenaltyRolloverCalculation,
  computeRolledDueDate,
  formatCalendarDayIso,
} from '../src/lib/lendingFinance'
import {
  buildDueDateReminderPlan,
  buildPenaltyAppliedNotificationContent,
} from '../src/lib/loanReminderPlanner'
import { buildAgreementStatementHtml } from '../src/lib/pdfStatementHtml'
import { getBottomNavHtml, getBottomNavScript } from '../src/bridge/bottomNav'
import { getUiModalsScript } from '../src/bridge/uiModals'
import { agreementDetailsScript } from '../src/bridge/scripts/lending'
import { agreementDetails } from '../src/templates/lending/agreementDetails'
import { addExpense } from '../src/templates/actions/addExpense'
import { personalInfo } from '../src/templates/settings/personalInfo'
import { appearance } from '../src/templates/settings/appearance'
import { budget } from '../src/templates/settings/budget'
import { personalInfoScript, budgetScript } from '../src/bridge/scripts/settings'
import { buildProfilePayload, buildBudgetPayload } from '../src/bridge/payloads/settings'
import {
  checkCrossedBudgetAlertThreshold,
  computeBudgetMetrics,
  computeSmartBudgetSuggestions,
  createAccount,
  getBudgetCycleRange,
  getPeriodRange,
} from '../src/lib/finance'
import type { LendingProfile, LoanAgreement, LoanPayment } from '../src/types'

function sampleLoan(overrides: Partial<LoanAgreement> = {}): LoanAgreement {
  return {
    id: 'agr-roll-1',
    userId: 'user-1',
    agreementReference: 'LND-26-7744',
    direction: 'lent',
    agreementCategory: 'formal',
    counterpartyName: 'Grace Muthoni',
    counterpartyPhone: '+254 712 345678',
    counterpartyEmail: 'grace@example.com',
    principalAmount: 10000,
    currencyCode: 'KES',
    agreementDate: '2026-11-01T09:00:00+03:00',
    originalDueDate: '2026-12-01T12:00:00+03:00',
    dueDate: '2026-12-01T12:00:00+03:00',
    repaymentFrequency: 'one_time',
    interestType: 'fixed',
    agreedInterestAmount: 2000,
    penaltyType: 'none',
    penaltyRate: 0,
    penaltyAmount: 0,
    penaltyGraceDays: 0,
    rolloverEnabled: true,
    renewalEnabled: true,
    policyVersion: 1,
    agreementVersion: 1,
    rolloverHistory: [],
    renewalHistory: [],
    penaltyAuditLog: [],
    status: 'active',
    createdAt: '2026-11-01T09:00:00+03:00',
    updatedAt: '2026-11-01T09:00:00+03:00',
    ...overrides,
  }
}

function sampleProfile(): LendingProfile {
  return {
    id: 'prof-biz-1',
    userId: 'user-1',
    profileType: 'company',
    companyName: 'Elelyon Credit Partners Ltd',
    ownerName: 'Samuel Mutua',
    mobileNumber: '+254 700 111222',
    emailAddress: 'accounts@elelyon.co.ke',
    officeAddress: '4th Floor, Plaza Towers, Westlands, Nairobi',
    businessIdentifier: 'P051234567Z',
    defaultGracePeriodDays: 5,
    rolloverEnabled: true,
    renewalEnabled: true,
    policyVersion: 2,
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
  }
}

test('Manual penalty rollover: Fixed Fee vs % of Full Amount vs % of Principal & cumulative rollovers', () => {
  const loan = sampleLoan()
  const now = new Date('2026-12-09T14:00:00+03:00')

  // 1. Fixed Fee of KES 750 + 1 week rollover (based on effectiveDate = 2026-12-09 -> 2026-12-16)
  const fixedCalc = computePenaltyRolloverCalculation(
    loan,
    [],
    { chargeMode: 'fixed', rateOrFee: 750, daysInput: 8, extension: '1_week' },
    now
  )
  assert.equal(fixedCalc.valid, true)
  assert.equal(fixedCalc.calculatedPenalty, 750)
  assert.equal(fixedCalc.totalPenaltyAfter, 750)
  assert.equal(fixedCalc.newDueDateIso, '2026-12-16')
  assert.equal(fixedCalc.originalDueDateIso, '2026-12-01')

  // 2. 10% of Full Amount (Principal 10,000 + Interest 2,000 = 12,000 -> 1,200) + 1 month rollover from effectiveDate (2026-12-09 -> 2027-01-09)
  const fullPctCalc = computePenaltyRolloverCalculation(
    loan,
    [],
    { chargeMode: 'percentage', percentageBase: 'full_amount', rateOrFee: 10, daysInput: 8, extension: '1_month' },
    now
  )
  assert.equal(fullPctCalc.valid, true)
  assert.equal(fullPctCalc.baseAmount, 12000)
  assert.equal(fullPctCalc.calculatedPenalty, 1200)
  assert.equal(fullPctCalc.newDueDateIso, '2027-01-09')

  // 3. 10% of Principal Only (10,000 -> 1,000)
  const prinPctCalc = computePenaltyRolloverCalculation(
    loan,
    [],
    { chargeMode: 'percentage', percentageBase: 'principal', rateOrFee: 10, daysInput: 8, extension: '1_month' },
    now
  )
  assert.equal(prinPctCalc.valid, true)
  assert.equal(prinPctCalc.baseAmount, 10000)
  assert.equal(prinPctCalc.calculatedPenalty, 1000)

  // 4. Applying multiple consecutive rollovers accumulates penalties, uses each effectiveDate as base, and NEVER alters originalDueDate
  const first = buildPenaltyRolloverUpdate({
    agreement: loan,
    payments: [],
    input: { chargeMode: 'percentage', percentageBase: 'full_amount', rateOrFee: 5, daysInput: 4, extension: '1_week', effectiveDate: '2026-12-05' },
    authorizedBy: 'user-1',
    rolloverId: 'roll-1',
    auditId: 'aud-1',
    asOfDate: now,
  })
  assert.equal(first.patch.originalDueDate, '2026-12-01T12:00:00+03:00')
  assert.ok(first.patch.dueDate?.startsWith('2026-12-12'))
  assert.equal(first.patch.penaltyAmount, 600)

  const afterFirst: LoanAgreement = { ...loan, ...first.patch }
  const second = buildPenaltyRolloverUpdate({
    agreement: afterFirst,
    payments: [],
    input: { chargeMode: 'fixed', rateOrFee: 400, daysInput: 1, extension: '1_month', effectiveDate: '2026-12-09' },
    authorizedBy: 'user-1',
    rolloverId: 'roll-2',
    auditId: 'aud-2',
    asOfDate: now,
  })
  assert.equal(second.patch.originalDueDate, '2026-12-01T12:00:00+03:00')
  assert.ok(second.patch.dueDate?.startsWith('2027-01-09'))
  assert.equal(second.patch.penaltyAmount, 1000)
  assert.equal(second.patch.rolloverHistory?.length, 2)

  const afterSecond: LoanAgreement = { ...afterFirst, ...second.patch }
  const third = buildPenaltyRolloverUpdate({
    agreement: afterSecond,
    payments: [],
    input: { chargeMode: 'fixed', rateOrFee: 250, daysInput: 2, extension: '1_week', effectiveDate: '2026-12-09' },
    authorizedBy: 'user-1',
    rolloverId: 'roll-3',
    auditId: 'aud-3',
    asOfDate: now,
  })
  assert.equal(third.patch.originalDueDate, '2026-12-01T12:00:00+03:00')
  assert.ok(third.patch.dueDate?.startsWith('2026-12-16'))
  assert.equal(third.patch.penaltyAmount, 1250)
  assert.equal(third.patch.rolloverHistory?.length, 3)
})

test('Rollover month-end clamping and leap year transitions work accurately', () => {
  // Non-leap year: 31 Jan 2027 + 1 month -> 28 Feb 2027
  assert.equal(formatCalendarDayIso(addCalendarMonths({ year: 2027, month: 1, day: 31 }, 1)), '2027-02-28')
  // Leap year: 31 Jan 2028 + 1 month -> 29 Feb 2028
  assert.equal(formatCalendarDayIso(addCalendarMonths({ year: 2028, month: 1, day: 31 }, 1)), '2028-02-29')
  // Year boundary: 28 Dec 2026 + 1 week -> 4 Jan 2027
  assert.equal(formatCalendarDayIso(computeRolledDueDate('2026-12-28', '1_week')), '2027-01-04')
})

test('Backdated penalties record internal audit timestamp but strictly hide it from A4 PDF statement', () => {
  const loan = sampleLoan()
  const recordedAtDate = new Date('2026-12-09T14:35:00+03:00')

  // Reject future effective date
  const futureAttempt = computePenaltyRolloverCalculation(
    loan,
    [],
    { chargeMode: 'fixed', rateOrFee: 500, daysInput: 3, extension: '1_week', effectiveDate: '2026-12-20' },
    recordedAtDate
  )
  assert.equal(futureAttempt.valid, false)

  // Valid backdated penalty (effective 2026-12-03, entered on 2026-12-09)
  const update = buildPenaltyRolloverUpdate({
    agreement: loan,
    payments: [],
    input: {
      chargeMode: 'percentage',
      percentageBase: 'full_amount',
      rateOrFee: 10,
      daysInput: 2,
      extension: '1_month',
      effectiveDate: '2026-12-03',
      reason: 'Missed Dec 1 repayment',
    },
    authorizedBy: 'user-1',
    rolloverId: 'roll-backdate-1',
    auditId: 'aud-backdate-1',
    asOfDate: recordedAtDate,
  })

  assert.equal(update.rolloverRecord.isBackdated, true)
  assert.equal(update.rolloverRecord.effectiveDate, '2026-12-03')
  assert.equal(update.rolloverRecord.recordedAt, recordedAtDate.toISOString())
  assert.equal(update.auditEntry.isBackdated, true)
  assert.equal(update.auditEntry.recordedAt, recordedAtDate.toISOString())

  const updatedLoan: LoanAgreement = { ...loan, ...update.patch }
  const payment: LoanPayment = {
    id: 'pay-101',
    userId: 'user-1',
    agreementId: loan.id,
    idempotencyKey: 'idem-101',
    amount: 3200,
    penaltyComponent: 1200,
    interestComponent: 2000,
    principalComponent: 0,
    paymentDate: '2026-12-05T10:00:00+03:00',
    paymentMethod: 'M-PESA',
    referenceNumber: 'UA05XYZ123',
    createdAt: '2026-12-05T10:00:00+03:00',
  }

  const pdfHtml = buildAgreementStatementHtml({
    agreement: updatedLoan,
    payments: [payment],
    profile: sampleProfile(),
    currency: 'KES',
    generatedAt: recordedAtDate,
  })

  // A4 page sizing & Business Settings branding
  assert.ok(pdfHtml.includes('size: A4 portrait'))
  assert.ok(pdfHtml.includes('Elelyon Credit Partners Ltd'))
  assert.ok(pdfHtml.includes('P051234567Z'))
  assert.ok(pdfHtml.includes('4th Floor, Plaza Towers, Westlands, Nairobi'))
  assert.ok(pdfHtml.includes('accounts@elelyon.co.ke'))

  // Financial figures & rollover dates
  assert.ok(pdfHtml.includes('Rollover &amp; Late Penalty Schedule'))
  assert.ok(pdfHtml.includes('Original Due Date'))
  assert.ok(pdfHtml.includes('Current Active Due Date'))
  assert.ok(pdfHtml.includes('1 Dec 2026'))
  assert.ok(pdfHtml.includes('3 Jan 2027'))
  assert.ok(pdfHtml.includes('3 Dec 2026'))
  assert.ok(pdfHtml.includes('UA05XYZ123'))

  // Strict privacy/audit exclusion: NEVER expose internal backdate audit metadata on statement
  assert.equal(pdfHtml.includes('Backdated'), false)
  assert.equal(pdfHtml.includes('isBackdated'), false)
  assert.equal(pdfHtml.includes('recordedAt'), false)
  assert.equal(pdfHtml.includes('14:35'), false)
})

test('Persistent 1-week pre-due-date reminders schedule 3x/day for both lent and borrowed loans with badge counts', () => {
  const now = new Date(2026, 11, 9, 8, 0, 0) // 9 Dec 2026 08:00 local

  const lentDueIn5Days = sampleLoan({
    id: 'agr-lent-5d',
    direction: 'lent',
    counterpartyName: 'Brian Otieno',
    dueDate: '2026-12-14T12:00:00+03:00',
    originalDueDate: '2026-12-14T12:00:00+03:00',
  })
  const borrowedDueIn3Days = sampleLoan({
    id: 'agr-borr-3d',
    direction: 'borrowed',
    counterpartyName: 'Equity SACCO',
    dueDate: '2026-12-12T12:00:00+03:00',
    originalDueDate: '2026-12-12T12:00:00+03:00',
  })
  const farAwayLoan = sampleLoan({
    id: 'agr-far-30d',
    direction: 'lent',
    counterpartyName: 'Future Client',
    dueDate: '2027-01-20T12:00:00+03:00',
    originalDueDate: '2027-01-20T12:00:00+03:00',
  })
  const settledLoan = sampleLoan({
    id: 'agr-settled',
    direction: 'borrowed',
    status: 'settled',
    archivedAt: '2026-12-01T10:00:00Z',
    dueDate: '2026-12-10T12:00:00+03:00',
  })

  const plan = buildDueDateReminderPlan(
    [lentDueIn5Days, borrowedDueIn3Days, farAwayLoan, settledLoan],
    [],
    'KES',
    now
  )

  // Includes both lent and borrowed within 7 days, excludes far-away & settled
  assert.equal(plan.dueWithinWeekItems.length, 2)
  assert.equal(plan.urgentCount, 2)
  assert.equal(plan.badgeCount, 2)

  // Today (9 Dec) starting at 08:00 should schedule all 3 daily slots: 09:00, 14:00, 19:00
  const todaySlots = plan.scheduledReminders.filter((r) => r.identifier.startsWith('xp_loan_due_2026-12-09_'))
  assert.equal(todaySlots.length, 3)
  assert.deepEqual(
    todaySlots.map((s) => s.triggerDate.getHours()),
    [9, 14, 19]
  )
  assert.ok(todaySlots.every((s) => s.sticky === true && s.badge === 2))
  assert.ok(todaySlots[0].body.includes('1 lent & 1 borrowed'))

  // Penalty applied notification clearly describes how penalty was applied
  const penNotif = buildPenaltyAppliedNotificationContent({
    agreementId: 'agr-lent-5d',
    counterpartyName: 'Brian Otieno',
    direction: 'lent',
    calculatedPenalty: 1200,
    calculationSummary: '10% of Full Amount (KSh 12,000) = KSh 1,200 (4d overdue) • Rolled over +1 month',
    newDueDateIso: '2027-01-14',
    originalDueDateIso: '2026-12-14',
    currency: 'KES',
  })
  assert.ok(penNotif.title.includes('Brian Otieno'))
  assert.ok(penNotif.body.includes('10% of Full Amount'))
  assert.ok(penNotif.body.includes('14 Jan 2027'))
  assert.ok(penNotif.body.includes('14 Dec 2026'))
})

test('UI templates enforce hidden Edit button, Add Penalty button, Expenses nav workspace, and clean headers', () => {
  // 1. Edit button hidden from Loan Details header
  assert.equal(agreementDetails.includes('id="btn-edit-agreement"'), false)
  // 2. Add Penalty button present in Late Payment Penalty section
  assert.ok(agreementDetails.includes('id="btn-add-penalty"'))
  // 3. Lending bottom nav Expenses button explicitly routes to Expenses workspace
  const lendingNav = getBottomNavHtml('lendingDashboard')
  assert.ok(lendingNav.includes('data-nav-route="dashboard" data-nav-workspace="expenses"'))
  // 4. Personal Info no longer wraps header in overflow-hidden
  assert.equal(personalInfo.includes('relative overflow-hidden mx-auto'), false)
  // 5. Add Expense header markup is well-formed (no duplicate closing div before </header>)
  assert.equal(addExpense.includes('</div>\n</div>\n</div>\n</header>'), false)
  // 6. All modified WebView bridge scripts parse cleanly as valid JavaScript
  assert.doesNotThrow(() => new Function(getUiModalsScript()))
  assert.doesNotThrow(() => new Function(agreementDetailsScript()))
  assert.doesNotThrow(() => new Function(getBottomNavScript()))
  assert.doesNotThrow(() => new Function(personalInfoScript()))
})

test('Personal Information enhancements: week-start preference, payment defaults, financial targets, sessions, emergency contact & deduplicated Settings', () => {
  // 1. Sunday vs Monday week start in analytics period range
  const wednesday = new Date(2026, 11, 9, 12, 0, 0) // Wed 9 Dec 2026
  const monRange = getPeriodRange('weekly', wednesday, 'monday')
  const sunRange = getPeriodRange('weekly', wednesday, 'sunday')
  assert.equal(monRange.start.getDay(), 1) // Monday 7 Dec
  assert.equal(sunRange.start.getDay(), 0) // Sunday 6 Dec

  // 2. Profile payload exposes all 5 functional sections
  const acc = createAccount('Samuel Mutua', 'sam@example.com')
  acc.settings.weekStartDay = 'sunday'
  acc.settings.defaultPaymentMethod = 'MPESA'
  acc.settings.mpesaNumber = '+254 712 345 678'
  acc.settings.monthlyIncomeGoal = 120000
  acc.settings.savingsGoal = 30000
  acc.settings.emergencyContact = { name: 'Mary Mutua', phone: '+254 700 999 888', relationship: 'Spouse' }

  const payload = buildProfilePayload(acc, {
    _authProvidersJson: JSON.stringify(['google', 'email']),
    _lastSignInAt: '2026-12-09T10:00:00Z',
  }) as any
  assert.equal(payload.weekStartDay, 'sunday')
  assert.equal(payload.defaultPaymentMethod, 'MPESA')
  assert.equal(payload.mpesaNumber, '+254 712 345 678')
  assert.equal(payload.monthlyIncomeGoal, 120000)
  assert.equal(payload.savingsGoal, 30000)
  assert.equal(payload.emergencyContact.name, 'Mary Mutua')
  assert.deepEqual(payload.authProviders, ['google', 'email'])

  // 3. Duplicate Preferred Currency picker removed from Settings & Appearance
  assert.equal(appearance.includes('id="btn-currency-picker"'), false)
  // 4. All 5 sections exist in Personal Information
  assert.ok(personalInfo.includes('id="btn-pi-currency"'))
  assert.ok(personalInfo.includes('id="mpesa-number-input"'))
  assert.ok(personalInfo.includes('id="income-goal-input"'))
  assert.ok(personalInfo.includes('id="nok-name-input"'))
  assert.ok(personalInfo.includes('id="btn-pi-signout-all"'))

  // 5. A4 PDF Statement includes Primary M-PESA & Secondary Contact when provided
  const html = buildAgreementStatementHtml({
    agreement: sampleLoan(),
    payments: [],
    profile: sampleProfile(),
    accountMpesaNumber: '+254 712 345 678',
    emergencyContact: { name: 'Mary Mutua', phone: '+254 700 999 888', relationship: 'Spouse' },
  })
  assert.ok(html.includes('Primary M-PESA'))
  assert.ok(html.includes('+254 712 345 678'))
  assert.ok(html.includes('Mary Mutua (Spouse)'))
})

test('Budget Settings modernization: no forms plugin, valid JS script, live spend & allocation payload', () => {
  // 1. Template uses semantic tokens and excludes @tailwindcss/forms to avoid double focus rings
  assert.equal(budget.includes('plugins=forms'), false)
  assert.ok(budget.includes('class="bg-field-wrap"'))
  assert.ok(budget.includes('id="allocation-summary-card"'))
  assert.ok(budget.includes('id="overall-spend-box"'))
  assert.ok(budget.includes('id="budget-presets-row"'))

  // 2. budgetScript parses cleanly as valid JavaScript
  const scriptSrc = budgetScript()
  assert.doesNotThrow(() => new Function(scriptSrc))

  // 3. buildBudgetPayload includes live current-month spend & per-category spend
  const acc = createAccount('Samuel Mutua', 'sam@example.com')
  const foodCat = acc.categories.find((c) => c.type === 'expense')!
  const nowIso = new Date().toISOString()
  acc.settings.currency = 'KES'
  acc.settings.monthlyBudget = 60000
  acc.settings.budgetConfigured = true
  acc.settings.monthlyIncomeGoal = 120000
  acc.settings.savingsGoal = 30000
  acc.transactions = [
    {
      id: 'tx-1',
      type: 'expense',
      amount: 4500,
      categoryId: foodCat.id,
      note: 'Lunch',
      date: nowIso,
      paymentMethod: 'MPESA',
      recurring: false,
    },
    {
      id: 'tx-2',
      type: 'income',
      amount: 50000,
      categoryId: acc.categories.find((c) => c.type === 'income')!.id,
      note: 'Salary',
      date: nowIso,
      paymentMethod: 'MPESA',
      recurring: false,
    },
  ]

  const payload = buildBudgetPayload(acc) as any
  assert.equal(payload.currency, 'KES')
  assert.equal(payload.monthlyBudget, 60000)
  assert.equal(payload.monthlyIncomeGoal, 120000)
  assert.equal(payload.savingsGoal, 30000)
  assert.equal(payload.currentMonthSpent, 4500)
  assert.equal(payload.spentByCategory[foodCat.id], 4500)
  assert.ok(typeof payload.monthLabel === 'string' && payload.monthLabel.length > 0)
  assert.ok(payload.suggestions && payload.suggestions.fiftyThirtyTwenty)
})

test('Advanced Budget features: payday cycle, rollover carryover, Fixed/Flexible Safe-to-Spend, alert thresholds & Smart Auto-Fill', () => {
  // 1. Payday-aligned budget cycle (25th of month)
  const refDate = new Date(2026, 11, 9, 12, 0, 0) // 9 Dec 2026
  const cycle = getBudgetCycleRange(refDate, 25)
  assert.equal(cycle.start.getFullYear(), 2026)
  assert.equal(cycle.start.getMonth(), 10) // November
  assert.equal(cycle.start.getDate(), 25)
  assert.equal(cycle.end.getMonth(), 11) // December
  assert.equal(cycle.end.getDate(), 25)
  assert.equal(cycle.daysRemaining, 16) // Dec 9..24 inclusive = 16 days

  // 2. Rollover carryover & Fixed vs Flexible Safe-to-Spend
  const acc = createAccount('Samuel Mutua', 'sam@example.com')
  acc.createdAt = new Date(2026, 8, 1).toISOString()
  const utilitiesCat = acc.categories.find((c) => c.name === 'Utilities')!
  const foodCat = acc.categories.find((c) => c.name === 'Food & Dining')!

  acc.settings.monthlyBudget = 50000
  acc.settings.budgetConfigured = true
  acc.settings.monthlyIncomeGoal = 100000
  acc.settings.budgetCycleStartDay = 25
  acc.settings.budgetRolloverEnabled = true
  acc.settings.budgetAlertThresholds = [50, 75, 90, 100]
  acc.settings.categoryBudgets = [
    { categoryId: utilitiesCat.id, amount: 20000, expenseClass: 'fixed', rollover: false },
    { categoryId: foodCat.id, amount: 15000, expenseClass: 'flexible', rollover: true },
  ]
  acc.transactions = [
    // Previous cycle (25 Oct – 24 Nov 2026): spent 35,000 total (10,000 on Food)
    {
      id: 'prev-1',
      type: 'expense',
      amount: 25000,
      categoryId: utilitiesCat.id,
      note: 'Oct bills',
      date: new Date(2026, 10, 5, 10, 0, 0).toISOString(),
      paymentMethod: 'MPESA',
      recurring: false,
    },
    {
      id: 'prev-2',
      type: 'expense',
      amount: 10000,
      categoryId: foodCat.id,
      note: 'Nov groceries',
      date: new Date(2026, 10, 10, 10, 0, 0).toISOString(),
      paymentMethod: 'MPESA',
      recurring: false,
    },
    // Current cycle (25 Nov – 24 Dec 2026): spent 5,000 on Food
    {
      id: 'cur-1',
      type: 'expense',
      amount: 5000,
      categoryId: foodCat.id,
      note: 'Dec groceries',
      date: new Date(2026, 11, 2, 10, 0, 0).toISOString(),
      paymentMethod: 'MPESA',
      recurring: false,
    },
  ]

  const metrics = computeBudgetMetrics(acc, refDate)
  // Previous cycle had 50,000 cap - 35,000 spent = 15,000 rollover
  assert.equal(metrics.overallRolloverCarryover, 15000)
  assert.equal(metrics.effectiveMonthlyBudget, 65000)
  // Food category had rollover: true -> 15,000 - 10,000 = 5,000 carryover; Utilities had rollover: false -> 0
  assert.equal(metrics.categoryRolloverByCategory[foodCat.id], 5000)
  assert.equal(metrics.categoryRolloverByCategory[utilitiesCat.id], 0)
  // Fixed bills reserved = 20,000 -> Flexible pool = 65,000 - 20,000 = 45,000 -> Flexible spent = 5,000 -> Remaining = 40,000
  // Safe to spend today = floor(40,000 / 16) = 2,500
  assert.equal(metrics.fixedBudgetTotal, 20000)
  assert.equal(metrics.flexibleRemaining, 40000)
  assert.equal(metrics.safeToSpendToday, 2500)

  // 3. Alert threshold crossing detection
  assert.equal(checkCrossedBudgetAlertThreshold(40000, 50000, 65000, [50, 75, 90, 100]), 75)
  assert.equal(checkCrossedBudgetAlertThreshold(50000, 59000, 65000, [50, 75, 90, 100]), 90)
  assert.equal(checkCrossedBudgetAlertThreshold(10000, 12000, 65000, [50, 75, 90, 100]), null)

  // 4. Smart Auto-Fill suggestions
  const suggestions = computeSmartBudgetSuggestions(acc, refDate)
  assert.ok(suggestions.threeMonthAvg !== null)
  assert.equal(suggestions.threeMonthAvg!.monthlyBudget, 35000)
  // 50/30/20 from 100,000 income goal -> 80,000 spendable cap (50% needs + 30% wants)
  assert.equal(suggestions.fiftyThirtyTwenty.monthlyBudget, 80000)
  assert.ok(suggestions.fiftyThirtyTwenty.categoryBudgets.some((cb) => cb.expenseClass === 'fixed'))

  // 5. Template has 3D cylindrical drum and all 5 feature controls
  assert.ok(budget.includes('id="drumContainer"'))
  assert.ok(budget.includes('id="rulerCanvas"'))
  assert.ok(budget.includes('id="soundToggleBtn"'))
  assert.ok(budget.includes('id="decBtn"'))
  assert.ok(budget.includes('id="incBtn"'))
  assert.ok(budget.includes('id="safe-to-spend-value"'))
  assert.ok(budget.includes('id="btn-suggest-avg"'))
  assert.ok(budget.includes('id="btn-suggest-split"'))
  assert.ok(budget.includes('id="cycle-day-dec"'))
  assert.ok(budget.includes('id="cycle-day-inc"'))
  assert.ok(budget.includes('id="alert-thresholds-row"'))
  assert.ok(budget.includes('id="toggle-budget-rollover"'))
  assert.ok(budget.includes('id="modal-class-fixed"'))
  assert.ok(budget.includes('id="modal-category-rollover"'))
})

test('End-to-end injected Budget HTML compiles all inline scripts cleanly and executes every button & modal control', () => {
  const acc = createAccount('Samuel Mutua', 'sam@example.com')
  acc.settings.monthlyBudget = 30000
  acc.settings.budgetConfigured = true
  acc.settings.monthlyIncomeGoal = 100000

  const payload = {
    ...buildBudgetPayload(acc),
    routeParams: {
      _safeAreaTop: '24',
      _safeAreaBottom: '16',
      _colorScheme: 'dark',
      _visualStyle: 'liquid-glass',
    },
  }

  const finalHtml = inject(budget, budgetScript(), payload, 'budget')

  // 1. Every inline <script> block in the final injected HTML must parse cleanly (guards against String.replace $' corruption)
  const scriptRegex = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi
  const scripts: string[] = []
  let m: RegExpExecArray | null
  while ((m = scriptRegex.exec(finalHtml)) !== null) {
    scripts.push(m[1])
  }
  assert.ok(scripts.length >= 2, 'Expected tailwind-config and injected runtime script blocks')
  for (const code of scripts) {
    assert.doesNotThrow(() => new Function(code), 'Injected <script> block failed JS syntax check')
  }

  // 2. Simulate DOM execution of the injected runtime script and trigger every button/component
  const runtimeScript = scripts[scripts.length - 1]
  const postedMessages: any[] = []
  const elementsById = new Map<string, any>()
  const allElements: any[] = []

  function makeClassList(initial: string[] = []) {
    const set = new Set(initial.filter(Boolean))
    return {
      add: (...cls: string[]) => cls.forEach((c) => set.add(c)),
      remove: (...cls: string[]) => cls.forEach((c) => set.delete(c)),
      contains: (c: string) => set.has(c),
      toggle: (c: string, force?: boolean) => {
        const shouldAdd = force !== undefined ? force : !set.has(c)
        if (shouldAdd) set.add(c)
        else set.delete(c)
        return shouldAdd
      },
    }
  }

  function makeEl(id = '', classes: string[] = [], attrs: Record<string, string> = {}) {
    const listeners: Record<string, Function[]> = {}
    const attrMap: Record<string, string> = { ...attrs }
    if (id) attrMap.id = id
    let innerHTMLVal = ''
    let childButtons: any[] = []
    const el: any = {
      id,
      tagName: id === 'rulerCanvas' ? 'CANVAS' : 'DIV',
      value: '',
      textContent: '',
      disabled: false,
      style: {},
      dataset: {},
      classList: makeClassList(classes),
      get innerHTML() {
        return innerHTMLVal
      },
      set innerHTML(htmlStr: string) {
        innerHTMLVal = String(htmlStr || '')
        // Parse data-* buttons created inside dynamic containers (presets, category picker, category cards, quick amounts)
        childButtons = []
        const tagRe = /<(button|div)\b([^>]*)>/gi
        let tm: RegExpExecArray | null
        while ((tm = tagRe.exec(innerHTMLVal)) !== null) {
          const rawAttrs = tm[2]
          const parsedAttrs: Record<string, string> = {}
          const attrRe = /([a-zA-Z0-9_-]+)="([^"]*)"/g
          let am: RegExpExecArray | null
          while ((am = attrRe.exec(rawAttrs)) !== null) {
            parsedAttrs[am[1]] = am[2]
          }
          const cls = (parsedAttrs.class || '').split(/\s+/).filter(Boolean)
          const child = makeEl(parsedAttrs.id || '', cls, parsedAttrs)
          if (parsedAttrs.id) elementsById.set(parsedAttrs.id, child)
          childButtons.push(child)
        }
      },
      getAttribute: (k: string) => (k in attrMap ? attrMap[k] : null),
      setAttribute: (k: string, v: string) => {
        attrMap[k] = String(v)
      },
      hasAttribute: (k: string) => k in attrMap,
      addEventListener: (ev: string, fn: Function) => {
        listeners[ev] = listeners[ev] || []
        listeners[ev].push(fn)
      },
      dispatchEvent: (evObj: any) => {
        const ev = typeof evObj === 'string' ? evObj : evObj?.type
        ;(listeners[ev] || []).forEach((fn) => fn(evObj))
      },
      click: () => {
        const ev = { preventDefault() {}, stopPropagation() {}, target: el }
        if (typeof el.onclick === 'function') el.onclick(ev)
        ;(listeners.click || []).forEach((fn) => fn(ev))
      },
      focus: () => {},
      getBoundingClientRect: () => ({ width: 360, height: 112, top: 0, left: 0, bottom: 112, right: 360 }),
      getContext: () => ({
        clearRect() {},
        setTransform() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        save() {},
        translate() {},
        scale() {},
        fillText() {},
        restore() {},
      }),
      querySelectorAll: (sel: string) => {
        return childButtons.filter((c) => matchesSelector(c, sel))
      },
      appendChild: () => {},
    }
    allElements.push(el)
    if (id) elementsById.set(id, el)
    return el
  }

  function matchesSelector(el: any, sel: string): boolean {
    if (sel.startsWith('.')) return el.classList.contains(sel.slice(1))
    if (sel.startsWith('[') && sel.endsWith(']')) {
      const attrName = sel.slice(1, -1).split('=')[0]
      return el.hasAttribute(attrName)
    }
    return false
  }

  // Register all IDs and chip buttons present in budget.ts
  const ids = [
    'budget-back-btn', 'budget-dirty-pill', 'budget-month-badge', 'manual-budget-trigger',
    'manual-trigger-label', 'soundToggleBtn', 'soundIcon', 'decBtn', 'incBtn',
    'target-readout-btn', 'budget-value', 'dailyDisplay', 'rollover-bonus-pill',
    'slider-view', 'drumContainer', 'rulerCanvas', 'manual-view', 'manual-field-wrap',
    'manual-budget-input', 'manual-cancel', 'manual-save', 'manual-budget-hint',
    'budget-presets-row', 'overall-spend-box', 'overall-spend-ratio', 'overall-spend-bar',
    'overall-spend-remaining', 'overall-income-note', 'safe-to-spend-row', 'safe-to-spend-sub',
    'safe-to-spend-value', 'smart-autofill-card', 'autofill-status-text', 'btn-undo-autofill',
    'btn-suggest-avg', 'suggest-avg-meta', 'btn-suggest-split', 'suggest-split-meta',
    'budget-rules-card', 'cycle-window-preview', 'cycle-day-dec', 'cycle-day-value', 'cycle-day-inc',
    'alert-thresholds-summary', 'alert-thresholds-row', 'rollover-toggle-row',
    'rollover-description', 'toggle-budget-rollover', 'allocation-summary-card',
    'allocation-subtitle', 'btn-match-allocated-cap', 'allocation-status-pill',
    'allocation-bar', 'allocation-fixed-value', 'allocation-total-value',
    'allocation-unallocated-label', 'allocation-unallocated-value',
    'category-budgets-section', 'category-budget-count', 'add-category-budget-btn',
    'category-budgets-list', 'main-save-budget-btn', 'main-save-label',
    'category-modal', 'category-modal-backdrop', 'category-modal-title', 'modal-close-x',
    'category-picker-grid', 'modal-amount-wrap', 'modal-category-amount', 'modal-quick-amounts',
    'modal-error-msg', 'modal-class-flexible', 'modal-class-fixed', 'modal-rollover-row',
    'modal-category-rollover', 'modal-cancel-btn', 'modal-save-btn', 'xpense-theme-css',
  ]
  for (const id of ids) {
    const initialClasses = id === 'manual-view' || id === 'category-modal' || id === 'budget-dirty-pill' ? ['hidden'] : []
    makeEl(id, initialClasses)
  }
  const cycleChips = [1, 15, 25, 28].map((d) => makeEl('', ['cycle-day-chip'], { 'data-cycle-day': String(d) }))
  const threshChips = [50, 75, 90, 100].map((t) => makeEl('', ['threshold-chip'], { 'data-threshold': String(t) }))
  const currencySpans = [makeEl('', ['budget-currency-prefix'])]

  const docObj: any = {
    readyState: 'complete',
    documentElement: { className: 'dark', classList: makeClassList(['dark']) },
    head: { appendChild() {} },
    body: { appendChild() {}, contains: () => true },
    createElement: (tag: string) => makeEl('', [], { tag }),
    getElementById: (id: string) => elementsById.get(id) || null,
    querySelector: (sel: string) => (sel === 'header button' ? elementsById.get('budget-back-btn') : null),
    querySelectorAll: (sel: string) => {
      if (sel === '.cycle-day-chip') return cycleChips
      if (sel === '.threshold-chip') return threshChips
      if (sel === '.budget-currency-prefix') return currencySpans
      return []
    },
    addEventListener: () => {},
    dispatchEvent: () => {},
  }

  const winObj: any = {
    document: docObj,
    devicePixelRatio: 2,
    innerWidth: 390,
    innerHeight: 844,
    localStorage: { getItem: () => null, setItem: () => {} },
    navigator: { vibrate: () => {} },
    ReactNativeWebView: {
      postMessage: (raw: string) => postedMessages.push(JSON.parse(raw)),
    },
    CustomEvent: function (type: string, opts: any) {
      return { type, detail: opts?.detail }
    },
    addEventListener: () => {},
    setTimeout: () => 1,
    clearTimeout: () => {},
    Intl,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Set,
    Map,
    RegExp,
    parseFloat,
    parseInt,
    isNaN,
    console,
  }
  winObj.window = winObj

  const runner = new Function(
    'window',
    'document',
    'navigator',
    'localStorage',
    'CustomEvent',
    runtimeScript,
  )
  runner(winObj, docObj, winObj.navigator, winObj.localStorage, winObj.CustomEvent)

  // Verify initial hydration rendered 30,000
  assert.equal(elementsById.get('budget-value').textContent, '30,000')
  assert.equal(elementsById.get('budget-dirty-pill').classList.contains('hidden'), true)

  // Clean Back button posts { type: 'back' } without overwriting settings
  elementsById.get('budget-back-btn').click()
  assert.equal(postedMessages[postedMessages.length - 1]?.type, 'back')

  // Test +500 / -500 steppers
  elementsById.get('incBtn').click()
  assert.equal(elementsById.get('budget-value').textContent, '30,500')
  assert.equal(elementsById.get('budget-dirty-pill').classList.contains('hidden'), false)

  elementsById.get('decBtn').click()
  assert.equal(elementsById.get('budget-value').textContent, '30,000')

  // Test Type / Manual input toggle & Apply
  elementsById.get('manual-budget-trigger').click()
  assert.equal(elementsById.get('manual-view').classList.contains('hidden'), false)
  elementsById.get('manual-budget-input').value = '75,000'
  elementsById.get('manual-save').click()
  assert.equal(elementsById.get('budget-value').textContent, '75,000')
  assert.equal(elementsById.get('manual-view').classList.contains('hidden'), true)

  // Test Quick Preset chip
  const presetBtns = elementsById.get('budget-presets-row').querySelectorAll('[data-preset]')
  assert.equal(presetBtns.length, 4)
  presetBtns[0].click() // 15k
  assert.equal(elementsById.get('budget-value').textContent, '15,000')

  // Test Smart Auto-Fill 50/30/20 Split + Undo
  elementsById.get('btn-suggest-split').click()
  assert.equal(elementsById.get('budget-value').textContent, '80,000')
  assert.ok(Number(elementsById.get('category-budget-count').textContent) > 0)
  assert.equal(elementsById.get('btn-undo-autofill').classList.contains('hidden'), false)

  elementsById.get('btn-undo-autofill').click()
  assert.equal(elementsById.get('budget-value').textContent, '15,000')
  assert.equal(elementsById.get('category-budget-count').textContent, '0')

  // Test Cycle Day chip & +/- stepper
  cycleChips[2].click() // 25th
  assert.equal(elementsById.get('cycle-day-value').textContent, 'Day 25')
  elementsById.get('cycle-day-inc').click()
  assert.equal(elementsById.get('cycle-day-value').textContent, 'Day 26')

  // Test Alert Threshold toggle & Rollover toggle
  threshChips[0].click() // Toggle 50% ON
  assert.ok(elementsById.get('alert-thresholds-summary').textContent.includes('50%'))
  elementsById.get('rollover-toggle-row').click()
  assert.equal(elementsById.get('toggle-budget-rollover').getAttribute('aria-checked'), 'true')

  // Test Add Category Limit Modal -> Pick category -> Quick amount -> Fixed Bill -> Save
  elementsById.get('add-category-budget-btn').click()
  assert.equal(elementsById.get('category-modal').classList.contains('hidden'), false)
  const catPickerBtns = elementsById.get('category-picker-grid').querySelectorAll('.category-item')
  assert.ok(catPickerBtns.length > 0)
  catPickerBtns[0].click()
  const quickAmtBtns = elementsById.get('modal-quick-amounts').querySelectorAll('[data-quick-amt]')
  quickAmtBtns[3].click() // 20k (exceeds 15k cap -> should reveal Match Cap button!)
  elementsById.get('modal-class-fixed').click()
  elementsById.get('modal-save-btn').click()
  assert.equal(elementsById.get('category-modal').classList.contains('hidden'), true)
  assert.equal(elementsById.get('category-budget-count').textContent, '1')

  // Over-allocated -> Match Cap button should be visible and match cap to 20,000!
  assert.equal(elementsById.get('btn-match-allocated-cap').classList.contains('hidden'), false)
  elementsById.get('btn-match-allocated-cap').click()
  assert.equal(elementsById.get('budget-value').textContent, '20,000')

  // Main Save posts complete settings.budget.save payload
  elementsById.get('main-save-budget-btn').click()
  const saveMsg = postedMessages.find((m) => m.type === 'settings.budget.save')
  assert.ok(saveMsg, 'Expected settings.budget.save message to be posted')
  assert.equal(saveMsg.monthlyBudget, 20000)
  assert.equal(saveMsg.budgetCycleStartDay, 26)
  assert.equal(saveMsg.budgetRolloverEnabled, true)
  assert.deepEqual(saveMsg.budgetAlertThresholds, [50, 75, 90, 100])
  assert.equal(saveMsg.categoryBudgets.length, 1)
  assert.equal(saveMsg.categoryBudgets[0].amount, 20000)
  assert.equal(saveMsg.categoryBudgets[0].expenseClass, 'fixed')
})
