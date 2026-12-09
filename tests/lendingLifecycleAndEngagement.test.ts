import assert from 'node:assert/strict'
import test from 'node:test'
import {
  allocateWaterfallPayment,
  buildAgreementRenewalUpdate,
  buildRenewalPreview,
  calculateAgreementBalances,
  calculateSuggestedPenalty,
  createPenaltyAuditEntry,
  resolveRolloverSchedule,
  toNairobiCalendarDay,
} from '../src/lib/lendingFinance'
import {
  isNotificationSnoozed,
  isWithinQuietHours,
  shouldSuppressOptionalNotification,
} from '../src/lib/notificationSchedule'
import { buildAgreementDetailsPayload, buildLendingProfilePayload } from '../src/bridge/payloads/lending'
import { createAccount } from '../src/lib/finance'
import type { LendingProfile, LoanAgreement, LoanPayment } from '../src/types'

function formalLoan(overrides: Partial<LoanAgreement> = {}): LoanAgreement {
  return {
    id: 'agr-1',
    userId: 'user-1',
    agreementReference: 'LND-26-1001',
    direction: 'lent',
    agreementCategory: 'formal',
    counterpartyName: 'Jane Wanjiku',
    principalAmount: 5000,
    currencyCode: 'KES',
    agreementDate: '2026-11-01T09:00:00+03:00',
    originalDueDate: '2026-12-01T12:00:00+03:00',
    dueDate: '2026-12-01T12:00:00+03:00',
    repaymentFrequency: 'one_time',
    interestType: 'fixed',
    agreedInterestAmount: 500,
    interestRate: 10,
    penaltyType: 'percentage',
    penaltyRate: 10,
    penaltyAmount: 0,
    penaltyGraceDays: 5,
    rolloverEnabled: true,
    renewalEnabled: true,
    policyVersion: 1,
    agreementVersion: 1,
    renewalHistory: [],
    penaltyAuditLog: [],
    status: 'active',
    createdAt: '2026-11-01T09:00:00+03:00',
    updatedAt: '2026-11-01T09:00:00+03:00',
    ...overrides,
  }
}

function loanPayment(overrides: Partial<LoanPayment> = {}): LoanPayment {
  return {
    id: 'pay-1',
    userId: 'user-1',
    agreementId: 'agr-1',
    idempotencyKey: 'idem-1',
    amount: 2000,
    penaltyComponent: 0,
    interestComponent: 0,
    principalComponent: 2000,
    paymentDate: '2026-12-03T10:00:00+03:00',
    paymentMethod: 'M-PESA',
    createdAt: '2026-12-03T10:00:00+03:00',
    ...overrides,
  }
}

test('Rollover calendar-day schedule: Due 1 Dec + 5 grace days -> grace ends 6 Dec, penalties commence 7 Dec', () => {
  const loan = formalLoan({
    originalDueDate: '2026-12-01T00:00:00+03:00',
    dueDate: '2026-12-01T00:00:00+03:00',
    penaltyGraceDays: 5,
    penaltyType: 'daily',
    penaltyRate: 100,
  })

  // Original due date (1 Dec): no penalty, not in grace
  const onDue = resolveRolloverSchedule(loan, new Date('2026-12-01T23:59:00+03:00'))
  assert.equal(onDue.originalDueDateIso, '2026-12-01')
  assert.equal(onDue.graceEndDateIso, '2026-12-06')
  assert.equal(onDue.penaltyCommencementDateIso, '2026-12-07')
  assert.equal(onDue.isInGracePeriod, false)
  assert.equal(onDue.penaltyOverdueDays, 0)
  assert.equal(calculateSuggestedPenalty(loan, new Date('2026-12-01T23:59:00+03:00')), 0)

  // Grace days 1..5 (2 Dec through 6 Dec): penalty-free extension
  for (let day = 2; day <= 6; day++) {
    const asOf = new Date(`2026-12-0${day}T15:00:00+03:00`)
    const sched = resolveRolloverSchedule(loan, asOf)
    assert.equal(sched.isInGracePeriod, true, `Dec ${day} should be inside grace period`)
    assert.equal(sched.penaltyOverdueDays, 0)
    assert.equal(calculateSuggestedPenalty(loan, asOf), 0)
  }

  // Day 7 (7 Dec): penalties commence (day 1 of penalty accrual)
  const day7 = new Date('2026-12-07T08:00:00+03:00')
  const sched7 = resolveRolloverSchedule(loan, day7)
  assert.equal(sched7.isInGracePeriod, false)
  assert.equal(sched7.penaltyOverdueDays, 1)
  assert.equal(calculateSuggestedPenalty(loan, day7), 100)

  // Original due date stays untouched
  assert.equal(loan.originalDueDate, '2026-12-01T00:00:00+03:00')
})

test('Date integrity: Nairobi UTC+3 midnight, year transitions, and leap-year February 29', () => {
  // 2026-11-30T21:00:00.000Z is 2026-12-01 00:00:00 in Africa/Nairobi (UTC+3)
  const nairobiDay = toNairobiCalendarDay('2026-11-30T21:00:00.000Z')
  assert.deepEqual(nairobiDay, { year: 2026, month: 12, day: 1 })

  // Year boundary: due 29 Dec 2026 + 5 grace days -> grace ends 3 Jan 2027, penalties start 4 Jan 2027
  const yearEndLoan = formalLoan({ dueDate: '2026-12-29', originalDueDate: '2026-12-29', penaltyGraceDays: 5 })
  const yrSched = resolveRolloverSchedule(yearEndLoan, new Date('2027-01-03T20:00:00+03:00'))
  assert.equal(yrSched.graceEndDateIso, '2027-01-03')
  assert.equal(yrSched.penaltyCommencementDateIso, '2027-01-04')
  assert.equal(yrSched.isInGracePeriod, true)
  assert.equal(yrSched.penaltyOverdueDays, 0)

  // Leap year: due 26 Feb 2028 + 4 grace days -> 27, 28, 29 Feb, 1 Mar -> grace ends 1 Mar, penalties start 2 Mar
  const leapLoan = formalLoan({ dueDate: '2028-02-26', originalDueDate: '2028-02-26', penaltyGraceDays: 4 })
  const leapSched = resolveRolloverSchedule(leapLoan, new Date('2028-03-02T09:00:00+03:00'))
  assert.equal(leapSched.graceEndDateIso, '2028-03-01')
  assert.equal(leapSched.penaltyCommencementDateIso, '2028-03-02')
  assert.equal(leapSched.penaltyOverdueDays, 1)
})

test('Partial payments during grace period reduce eligible penalty balance; settled loans accrue zero', () => {
  const loan = formalLoan({
    principalAmount: 5000,
    agreedInterestAmount: 0,
    penaltyType: 'percentage',
    penaltyRate: 10,
    penaltyGraceDays: 5,
    dueDate: '2026-12-01',
    originalDueDate: '2026-12-01',
  })
  const partial = loanPayment({ amount: 2000, principalComponent: 2000, interestComponent: 0, penaltyComponent: 0 })

  // After grace period ends (7 Dec), 10% applies ONLY to remaining unpaid principal (3,000 -> 300, NOT 500)
  const bal = calculateAgreementBalances(loan, [partial], new Date('2026-12-07T10:00:00+03:00'))
  assert.equal(bal.remainingPrincipal, 3000)
  assert.equal(bal.eligiblePenaltyBalance, 3000)
  assert.equal(bal.suggestedPenalty, 300)
  assert.equal(bal.hasActivePenaltySuggestion, true)

  // Fully paid loan stops accruing penalties completely
  const finalPay = loanPayment({ id: 'pay-2', idempotencyKey: 'idem-2', amount: 3000, principalComponent: 3000 })
  const settledBal = calculateAgreementBalances(loan, [partial, finalPay], new Date('2026-12-20T10:00:00+03:00'))
  assert.equal(settledBal.isSettled, true)
  assert.equal(settledBal.suggestedPenalty, 0)
  assert.equal(settledBal.hasActivePenaltySuggestion, false)
})

test('Penalty suggestion decision states (Apply / Ignore) & integer-cent waterfall allocation', () => {
  const loan = formalLoan({
    principalAmount: 5000,
    agreedInterestAmount: 500,
    penaltyType: 'fixed',
    penaltyRate: 250,
    penaltyGraceDays: 0,
    dueDate: '2026-12-01',
  })

  // Before decision: suggestion is active
  const before = calculateAgreementBalances(loan, [], new Date('2026-12-05T10:00:00+03:00'))
  assert.equal(before.suggestedPenalty, 250)
  assert.equal(before.hasActivePenaltySuggestion, true)

  // If ignored: suggestion is no longer active for that amount, audit entry recorded
  const ignoredAudit = createPenaltyAuditEntry({
    id: 'aud-1',
    agreement: loan,
    payments: [],
    action: 'ignored',
    appliedAmount: 0,
    reason: 'User chose to ignore suggestion',
    authorizedBy: 'user-1',
    asOfDate: new Date('2026-12-05T10:00:00+03:00'),
  })
  assert.equal(ignoredAudit.action, 'ignored')
  assert.equal(ignoredAudit.appliedAmount, 0)
  const afterIgnore = calculateAgreementBalances(
    { ...loan, penaltyDismissedAmount: 250, penaltyDismissedAt: '2026-12-05T10:00:00+03:00' },
    [],
    new Date('2026-12-05T10:00:00+03:00')
  )
  assert.equal(afterIgnore.hasActivePenaltySuggestion, false)

  // Integer-cent waterfall precision (avoids 0.1 + 0.2 floating point drift)
  const alloc = allocateWaterfallPayment(100.3, 40.1, 30.2, 500)
  assert.equal(alloc.penaltyComponent, 40.1)
  assert.equal(alloc.interestComponent, 30.2)
  assert.equal(alloc.principalComponent, 30)
  assert.equal(alloc.excessAmount, 0)
})

test('Formal renewal preserves original due date, preserves penalties, supports auditable waivers, and never duplicates loans', () => {
  const loan = formalLoan({
    principalAmount: 5000,
    agreedInterestAmount: 500,
    penaltyAmount: 400,
    originalDueDate: '2026-12-01T12:00:00+03:00',
    dueDate: '2026-12-01T12:00:00+03:00',
    agreementVersion: 1,
  })
  const partial = loanPayment({ amount: 1500, penaltyComponent: 100, interestComponent: 400, principalComponent: 1000 })

  // Waiver without reason is rejected
  const badPreview = buildRenewalPreview(
    loan,
    [partial],
    { newDueDate: '2027-01-15', waivedPenaltyAmount: 100, waiverReason: '' },
    new Date('2026-12-09T10:00:00+03:00')
  )
  assert.equal(badPreview.valid, false)

  // Valid renewal with partial auditable waiver (waive 100 of 300 unpaid penalty) + 200 extra interest
  const result = buildAgreementRenewalUpdate({
    agreement: loan,
    payments: [partial],
    proposal: {
      newDueDate: '2027-01-15',
      revisedFrequency: 'monthly',
      additionalInterestAmount: 200,
      waivedPenaltyAmount: 100,
      waiverReason: 'Good-faith partial repayment',
      notes: 'Extended 45 days',
    },
    authorizedBy: 'user-1',
    auditId: 'aud-waive-1',
    asOfDate: new Date('2026-12-09T10:00:00+03:00'),
  })

  // Original contractual due date is NEVER overwritten
  assert.equal(result.patch.originalDueDate, '2026-12-01T12:00:00+03:00')
  assert.ok(result.patch.dueDate?.startsWith('2027-01-15'))
  assert.equal(result.patch.agreementVersion, 2)
  // Principal is never increased by penalties
  assert.equal(result.patch.principalAmount, undefined)
  // Accrued penalty (400) minus 100 waived = 300 (100 already paid + 200 preserved unpaid)
  assert.equal(result.patch.penaltyAmount, 300)
  assert.equal(result.patch.agreedInterestAmount, 700)
  assert.equal(result.renewalRecord.confirmationMode, 'single_party_record')
  assert.equal(result.renewalRecord.waivedPenaltyAmount, 100)
  assert.equal(result.waiverAuditEntry?.action, 'waived')
  assert.equal(result.patch.renewalHistory?.length, 1)

  // Casual loans cannot use formal renewal
  const casual = formalLoan({ agreementCategory: 'casual', interestType: 'none', interestRate: 0, agreedInterestAmount: 0 })
  const casualPreview = buildRenewalPreview(casual, [], { newDueDate: '2027-01-15' }, new Date('2026-12-09T10:00:00+03:00'))
  assert.equal(casualPreview.valid, false)
})

test('All four Rollover & Renewal policy combinations behave correctly in payloads', () => {
  const account = createAccount('Samuel Mutua', 'sam@example.com')
  const loan = formalLoan({ rolloverEnabled: false, renewalEnabled: false })
  const baseProfile: LendingProfile = {
    id: 'prof-1',
    userId: account.id,
    profileType: 'individual',
    defaultGracePeriodDays: 5,
    rolloverEnabled: false,
    renewalEnabled: false,
    policyVersion: 1,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  }

  const combos: Array<[boolean, boolean]> = [
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ]

  for (const [rolloverEnabled, renewalEnabled] of combos) {
    const prof = { ...baseProfile, rolloverEnabled, renewalEnabled }
    const profilePayload = buildLendingProfilePayload(account, prof)
    assert.equal(profilePayload.rolloverEnabled, rolloverEnabled)
    assert.equal(profilePayload.renewalEnabled, renewalEnabled)
    assert.equal(profilePayload.defaultGracePeriodDays, 5)

    const detailsPayload = buildAgreementDetailsPayload(account, [loan], [], { id: loan.id }, prof) as any
    // Formal renewal button availability follows policy; historical rollover snapshot on loan stays untouched
    assert.equal(detailsPayload.agreement.canRenew, renewalEnabled)
    assert.equal(detailsPayload.agreement.rolloverEnabled, false)
  }
})

test('Quiet hours (overnight & daytime) and notification snooze suppress optional reminders accurately', () => {
  // Overnight quiet window 22:00 -> 07:00
  assert.equal(isWithinQuietHours(new Date(2026, 11, 9, 23, 30), '22:00', '07:00'), true)
  assert.equal(isWithinQuietHours(new Date(2026, 11, 9, 6, 45), '22:00', '07:00'), true)
  assert.equal(isWithinQuietHours(new Date(2026, 11, 9, 7, 0), '22:00', '07:00'), false)
  assert.equal(isWithinQuietHours(new Date(2026, 11, 9, 14, 0), '22:00', '07:00'), false)

  // Snooze check
  const now = new Date('2026-12-09T12:00:00+03:00')
  assert.equal(isNotificationSnoozed(now, '2026-12-10T12:00:00+03:00'), true)
  assert.equal(isNotificationSnoozed(now, '2026-12-09T11:00:00+03:00'), false)

  assert.equal(
    shouldSuppressOptionalNotification(new Date(2026, 11, 9, 23, 0), {
      billReminders: true,
      weeklyDigest: true,
      unusualSpendAlerts: false,
      loanReminders: true,
      quietHoursEnabled: true,
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    }),
    true
  )
})
