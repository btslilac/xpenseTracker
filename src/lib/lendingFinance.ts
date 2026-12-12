import type {
  LoanAgreement,
  LoanPayment,
  LoanRenewalRecord,
  LoanRolloverRecord,
  LoanStatus,
  LendingProfile,
  PenaltyAuditAction,
  PenaltyAuditEntry,
  PenaltyChargeMode,
  PenaltyPercentageBase,
  PenaltyType,
  RepaymentFrequency,
  RolloverExtension,
} from '../types'
import { formatCurrency } from './finance'

// ---------------------------------------------------------------------------
// Integer-Cent Monetary Arithmetic & Africa/Nairobi Calendar-Day Helpers
// ---------------------------------------------------------------------------

/** Africa/Nairobi is UTC+03:00 year-round (no DST). */
const NAIROBI_OFFSET_MS = 3 * 60 * 60 * 1000
const MS_PER_DAY = 24 * 60 * 60 * 1000

export type CalendarDay = {
  year: number
  month: number // 1-12
  day: number   // 1-31
}

export function toCents(amount: number): number {
  const n = Number(amount)
  if (!Number.isFinite(n)) return 0
  return Math.round(n * 100)
}

export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0
  return Math.round(cents) / 100
}

/**
 * Parses a date or ISO string into a calendar day in Africa/Nairobi (UTC+3).
 * Plain YYYY-MM-DD strings are parsed literally without timezone shifts.
 */
export function toNairobiCalendarDay(input?: string | Date | null): CalendarDay | null {
  if (!input) return null
  if (typeof input === 'string') {
    const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.trim())
    if (plain) {
      return { year: Number(plain[1]), month: Number(plain[2]), day: Number(plain[3]) }
    }
  }
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return null
  const shifted = new Date(date.getTime() + NAIROBI_OFFSET_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  }
}

export function addCalendarDays(base: CalendarDay, offsetDays: number): CalendarDay {
  const utc = new Date(Date.UTC(base.year, base.month - 1, base.day + Math.trunc(offsetDays)))
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  }
}

export function addCalendarMonths(base: CalendarDay, offsetMonths: number): CalendarDay {
  const totalMonths = base.year * 12 + (base.month - 1) + Math.trunc(offsetMonths)
  const targetYear = Math.floor(totalMonths / 12)
  const targetMonthZero = ((totalMonths % 12) + 12) % 12
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonthZero + 1, 0)).getUTCDate()
  return {
    year: targetYear,
    month: targetMonthZero + 1,
    day: Math.min(base.day, daysInTargetMonth),
  }
}

/**
 * Computes the next active due date when a manual penalty triggers a rollover
 * (+1 week = +7 calendar days, +1 month = +1 calendar month with month-end clamping).
 * Never alters the original contractual due date.
 */
export function computeRolledDueDate(
  baseDueDate: string | Date | undefined,
  extension: RolloverExtension,
  fallbackDate: Date = new Date()
): CalendarDay {
  const baseDay = toNairobiCalendarDay(baseDueDate) || toNairobiCalendarDay(fallbackDate)!
  if (extension === '1_month') {
    return addCalendarMonths(baseDay, 1)
  }
  return addCalendarDays(baseDay, 7)
}

export function diffCalendarDays(from: CalendarDay, to: CalendarDay): number {
  const a = Date.UTC(from.year, from.month - 1, from.day)
  const b = Date.UTC(to.year, to.month - 1, to.day)
  return Math.round((b - a) / MS_PER_DAY)
}

export function formatCalendarDayIso(day: CalendarDay): string {
  return `${day.year}-${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`
}

const dtfUtcDayDisplay = new Intl.DateTimeFormat('en-KE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function formatCalendarDayDisplay(day: CalendarDay | null): string {
  if (!day) return 'Flexible / None'
  const utcMidday = new Date(Date.UTC(day.year, day.month - 1, day.day, 12, 0, 0))
  return dtfUtcDayDisplay.format(utcMidday)
}

export type RolloverSchedule = {
  originalDueDateIso?: string
  activeDueDateIso?: string
  graceDays: number
  rolloverEnabled: boolean
  graceEndDateIso?: string
  penaltyCommencementDateIso?: string
  isInGracePeriod: boolean
  daysPastDue: number
  penaltyOverdueDays: number
}

/**
 * Resolves the exact calendar-day rollover & penalty schedule without ever mutating
 * the original contractual due date.
 *
 * Example: Due 1 Dec + 5 grace days -> Grace days 2..6 Dec (graceEndDate = 6 Dec)
 * -> Penalties commence 7 Dec (penaltyOverdueDays = 1 on 7 Dec).
 */
export function resolveRolloverSchedule(
  agreement: Pick<LoanAgreement, 'dueDate' | 'originalDueDate' | 'penaltyGraceDays' | 'rolloverEnabled' | 'agreementCategory' | 'interestType' | 'interestRate'>,
  asOfDate: Date = new Date()
): RolloverSchedule {
  const activeDay = toNairobiCalendarDay(agreement.dueDate)
  const originalDay = toNairobiCalendarDay(agreement.originalDueDate || agreement.dueDate)
  const asOfDay = toNairobiCalendarDay(asOfDate)

  const isCasual = isCasualAgreement(agreement as LoanAgreement)
  const rolloverEnabled = !isCasual && Boolean(agreement.rolloverEnabled)
  const rawGraceDays = Math.max(0, Math.floor(Number(agreement.penaltyGraceDays) || 0))
  const graceDays = isCasual ? 0 : rawGraceDays

  if (!activeDay || !asOfDay) {
    return {
      originalDueDateIso: originalDay ? formatCalendarDayIso(originalDay) : undefined,
      activeDueDateIso: activeDay ? formatCalendarDayIso(activeDay) : undefined,
      graceDays,
      rolloverEnabled,
      isInGracePeriod: false,
      daysPastDue: 0,
      penaltyOverdueDays: 0,
    }
  }

  const graceEndDay = addCalendarDays(activeDay, graceDays)
  const commencementDay = addCalendarDays(activeDay, graceDays + 1)
  const daysPastDue = Math.max(0, diffCalendarDays(activeDay, asOfDay))
  const penaltyOverdueDays = Math.max(0, diffCalendarDays(graceEndDay, asOfDay))
  const isInGracePeriod = graceDays > 0 && daysPastDue >= 1 && daysPastDue <= graceDays

  return {
    originalDueDateIso: originalDay ? formatCalendarDayIso(originalDay) : undefined,
    activeDueDateIso: formatCalendarDayIso(activeDay),
    graceDays,
    rolloverEnabled,
    graceEndDateIso: formatCalendarDayIso(graceEndDay),
    penaltyCommencementDateIso: formatCalendarDayIso(commencementDay),
    isInGracePeriod,
    daysPastDue,
    penaltyOverdueDays,
  }
}

export type AgreementBalance = {
  principalAmount: number
  agreedInterestAmount: number
  penaltyAmount: number
  totalObligation: number
  principalPaid: number
  interestPaid: number
  penaltyPaid: number
  totalPaid: number
  remainingPrincipal: number
  remainingInterest: number
  remainingPenalty: number
  totalRemaining: number
  progressPercent: number
  isOverdue: boolean
  isSettled: boolean
  derivedStatus: LoanStatus
  overdueDays: number
  suggestedPenalty: number
  originalDueDateIso?: string
  graceEndDateIso?: string
  penaltyCommencementDateIso?: string
  isInGracePeriod: boolean
  penaltyOverdueDays: number
  eligiblePenaltyBalance: number
  hasActivePenaltySuggestion: boolean
}

export type CategoryLendingSummary = {
  lentRemaining: number
  lentPrincipal: number
  borrowedRemaining: number
  borrowedPrincipal: number
  activeCount: number
}

export type LendingWorkspaceSummary = {
  totalLentPrincipal: number
  totalLentRemaining: number
  totalBorrowedPrincipal: number
  totalBorrowedRemaining: number
  repaymentsReceivedThisMonth: number
  repaymentsMadeThisMonth: number
  interestReceivedTotal: number
  interestPaidTotal: number
  penaltiesReceivedTotal: number
  penaltiesPaidTotal: number
  overdueCount: number
  activeAgreementsCount: number
  settledAgreementsCount: number
  casual: CategoryLendingSummary
  formal: CategoryLendingSummary
}

export function isCasualAgreement(agreement: LoanAgreement): boolean {
  if (agreement.agreementCategory === 'casual') return true
  if (agreement.agreementCategory === 'formal') return false
  return !agreement.interestRate || Number(agreement.interestRate) === 0 || agreement.interestType === 'none'
}

export function generateAgreementReference(direction: 'lent' | 'borrowed'): string {
  const prefix = direction === 'lent' ? 'LND' : 'BRW'
  const year = new Date().getFullYear().toString().slice(-2)
  const random = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}-${year}-${random}`
}

export function generatePaymentIdempotencyKey(agreementId: string, timestamp: number): string {
  return `pay_${agreementId}_${timestamp}_${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Assessed penalty is applied explicitly by the user/financier.
 * Returns the exact penalty amount currently assessed on this agreement.
 */
export function calculateAssessedPenalty(agreement: LoanAgreement): number {
  return fromCents(Math.max(0, toCents(Number(agreement.penaltyAmount) || 0)))
}

/**
 * Calculates deterministic suggested penalty using calendar-day rollover rules
 * and integer-cent arithmetic on the eligible remaining unpaid principal only.
 * Never charges penalties on already-paid amounts or settled agreements.
 */
export function calculateSuggestedPenalty(
  agreement: LoanAgreement,
  asOfDate: Date = new Date(),
  payments: LoanPayment[] = []
): number {
  if (
    !agreement.dueDate ||
    !agreement.penaltyType ||
    agreement.penaltyType === 'none' ||
    agreement.archivedAt ||
    agreement.status === 'settled' ||
    agreement.status === 'cancelled' ||
    agreement.status === 'written_off' ||
    isCasualAgreement(agreement)
  ) {
    return 0
  }

  const schedule = resolveRolloverSchedule(agreement, asOfDate)
  if (schedule.penaltyOverdueDays <= 0) {
    // Within original/active due date or configured grace period: no penalty suggested
    return 0
  }

  const agreementPayments = payments.filter((p) => p.agreementId === agreement.id)
  const principalCents = Math.max(0, toCents(agreement.principalAmount))
  const principalPaidCents = agreementPayments.reduce(
    (sum, p) => sum + Math.max(0, toCents(p.principalComponent)),
    0
  )
  const eligiblePrincipalCents = Math.max(0, principalCents - principalPaidCents)
  if (eligiblePrincipalCents <= 0) {
    // Principal fully settled: stop accruing penalties
    return 0
  }

  const rate = Math.max(0, Number(agreement.penaltyRate) || 0)
  let penaltyCents = 0

  if (agreement.penaltyType === 'fixed') {
    penaltyCents = toCents(rate)
  } else if (agreement.penaltyType === 'percentage') {
    penaltyCents = Math.round((eligiblePrincipalCents * rate) / 100)
  } else if (agreement.penaltyType === 'daily') {
    penaltyCents = Math.round(schedule.penaltyOverdueDays * toCents(rate))
  }

  return fromCents(Math.max(0, penaltyCents))
}

export function createPenaltyAuditEntry(params: {
  id: string
  agreement: LoanAgreement
  payments: LoanPayment[]
  action: PenaltyAuditAction
  appliedAmount: number
  reason?: string
  authorizedBy: string
  asOfDate?: Date
}): PenaltyAuditEntry {
  const now = params.asOfDate ?? new Date()
  const schedule = resolveRolloverSchedule(params.agreement, now)
  const agreementPayments = params.payments.filter((p) => p.agreementId === params.agreement.id)
  const principalCents = Math.max(0, toCents(params.agreement.principalAmount))
  const principalPaidCents = agreementPayments.reduce(
    (sum, p) => sum + Math.max(0, toCents(p.principalComponent)),
    0
  )
  const eligibleBalance = fromCents(Math.max(0, principalCents - principalPaidCents))
  const calcDay = toNairobiCalendarDay(now)

  return {
    id: params.id,
    agreementId: params.agreement.id,
    agreementVersion: params.agreement.agreementVersion || 1,
    originalDueDate: schedule.originalDueDateIso,
    graceDays: schedule.graceDays,
    penaltyCommencementDate: schedule.penaltyCommencementDateIso,
    eligibleBalance,
    calculationDate: calcDay ? formatCalendarDayIso(calcDay) : now.toISOString().slice(0, 10),
    previousAmount: calculateAssessedPenalty(params.agreement),
    appliedAmount: fromCents(Math.max(0, toCents(params.appliedAmount))),
    action: params.action,
    reason: params.reason?.trim() || undefined,
    authorizedBy: params.authorizedBy,
    policyVersion: params.agreement.policyVersion || 1,
    createdAt: now.toISOString(),
  }
}

export type AddPenaltyRolloverInput = {
  chargeMode: PenaltyChargeMode
  percentageBase?: PenaltyPercentageBase
  rateOrFee: number
  daysInput: number
  extension: RolloverExtension
  /** Optional YYYY-MM-DD effective date (may be backdated if forgotten) */
  effectiveDate?: string
  reason?: string
}

export type PenaltyRolloverCalculation = {
  chargeMode: PenaltyChargeMode
  percentageBase?: PenaltyPercentageBase
  baseAmount: number
  rateOrFee: number
  daysInput: number
  extension: RolloverExtension
  calculatedPenalty: number
  totalPenaltyAfter: number
  previousDueDateIso?: string
  originalDueDateIso?: string
  newDueDateIso: string
  effectiveDateIso: string
  isBackdated: boolean
  calculationSummary: string
  valid: boolean
  validationError?: string
}

/**
 * Deterministically calculates a manual penalty + rollover extension in integer cents.
 * - Fixed fee: exact KES amount entered.
 * - Percentage: % of either eligible unpaid Principal or eligible unpaid Full Amount (Principal + Interest).
 * - Rollover: pushes active due date forward by +1 week or +1 month while leaving originalDueDate untouched.
 * - Backdating: accepts an effectiveDate <= today (Africa/Nairobi) and flags isBackdated for internal audit only.
 */
export function computePenaltyRolloverCalculation(
  agreement: LoanAgreement,
  payments: LoanPayment[],
  input: AddPenaltyRolloverInput,
  asOfDate: Date = new Date()
): PenaltyRolloverCalculation {
  const balances = calculateAgreementBalances(agreement, payments, asOfDate)
  const currency = agreement.currencyCode || 'KES'
  const chargeMode: PenaltyChargeMode = input.chargeMode === 'percentage' ? 'percentage' : 'fixed'
  const percentageBase: PenaltyPercentageBase | undefined =
    chargeMode === 'percentage'
      ? (input.percentageBase === 'full_amount' ? 'full_amount' : 'principal')
      : undefined
  const extension: RolloverExtension = input.extension === '1_month' ? '1_month' : '1_week'
  const rateOrFee = Number(input.rateOrFee) || 0
  const daysInput = Math.floor(Number(input.daysInput) || 0)

  const todayDay = toNairobiCalendarDay(asOfDate)!
  const todayIso = formatCalendarDayIso(todayDay)
  const effectiveDay = input.effectiveDate ? toNairobiCalendarDay(input.effectiveDate) : todayDay
  const effectiveDateIso = effectiveDay ? formatCalendarDayIso(effectiveDay) : todayIso
  const isBackdated = Boolean(effectiveDay && diffCalendarDays(effectiveDay, todayDay) > 0)

  const originalDueDay = toNairobiCalendarDay(agreement.originalDueDate || agreement.dueDate)
  const previousDueDay = toNairobiCalendarDay(agreement.dueDate)
  const newDueDay = computeRolledDueDate(effectiveDateIso, extension, asOfDate)

  // Eligible base amounts (never charge on already-paid portions; fall back to agreed amounts only if unpaid balance is 0)
  const unpaidPrincipalCents = Math.max(0, toCents(balances.remainingPrincipal))
  const unpaidFullCents = Math.max(0, toCents(balances.remainingPrincipal) + toCents(balances.remainingInterest))
  const baseCents =
    chargeMode === 'percentage'
      ? (percentageBase === 'full_amount'
          ? (unpaidFullCents > 0 ? unpaidFullCents : toCents(balances.principalAmount) + toCents(balances.agreedInterestAmount))
          : (unpaidPrincipalCents > 0 ? unpaidPrincipalCents : toCents(balances.principalAmount)))
      : 0

  let calculatedPenaltyCents = 0
  if (chargeMode === 'fixed') {
    calculatedPenaltyCents = Math.max(0, toCents(rateOrFee))
  } else {
    calculatedPenaltyCents = Math.max(0, Math.round((baseCents * rateOrFee) / 100))
  }

  const prevPenaltyCents = toCents(calculateAssessedPenalty(agreement))
  const totalPenaltyAfterCents = prevPenaltyCents + calculatedPenaltyCents

  let validationError: string | undefined
  if (balances.isSettled || agreement.archivedAt) {
    validationError = 'Settled or archived agreements cannot receive new penalties.'
  } else if (!Number.isFinite(rateOrFee) || rateOrFee <= 0) {
    validationError = chargeMode === 'percentage'
      ? 'Enter a penalty percentage greater than 0.'
      : 'Enter a fixed penalty fee greater than 0.'
  } else if (chargeMode === 'percentage' && rateOrFee > 100) {
    validationError = 'Penalty percentage cannot exceed 100%.'
  } else if (!Number.isFinite(daysInput) || daysInput < 1 || daysInput > 3650) {
    validationError = 'Enter overdue days of at least 1 day.'
  } else if (input.effectiveDate && !effectiveDay) {
    validationError = 'Enter a valid effective penalty date.'
  } else if (effectiveDay && diffCalendarDays(todayDay, effectiveDay) > 0) {
    validationError = 'Effective penalty date cannot be in the future.'
  }

  const extLabel = extension === '1_month' ? '1 month' : '1 week'
  const baseLabel = percentageBase === 'full_amount' ? 'Full Amount' : 'Principal'
  const calculatedPenalty = fromCents(calculatedPenaltyCents)
  const baseAmount = fromCents(baseCents)
  const calculationSummary =
    chargeMode === 'fixed'
      ? `Fixed fee of ${formatCurrency(calculatedPenalty, currency)} (${daysInput}d overdue) • Rolled over +${extLabel}`
      : `${rateOrFee}% of ${baseLabel} (${formatCurrency(baseAmount, currency)}) = ${formatCurrency(calculatedPenalty, currency)} (${daysInput}d overdue) • Rolled over +${extLabel}`

  return {
    chargeMode,
    percentageBase,
    baseAmount,
    rateOrFee,
    daysInput,
    extension,
    calculatedPenalty,
    totalPenaltyAfter: fromCents(totalPenaltyAfterCents),
    previousDueDateIso: previousDueDay ? formatCalendarDayIso(previousDueDay) : undefined,
    originalDueDateIso: originalDueDay ? formatCalendarDayIso(originalDueDay) : undefined,
    newDueDateIso: formatCalendarDayIso(newDueDay),
    effectiveDateIso,
    isBackdated,
    calculationSummary,
    valid: !validationError,
    validationError,
  }
}

/**
 * Builds the immutable-original-due-date agreement patch, rollover record, and
 * private internal audit trail entry when adding a penalty with rollover.
 */
export function buildPenaltyRolloverUpdate(params: {
  agreement: LoanAgreement
  payments: LoanPayment[]
  input: AddPenaltyRolloverInput
  authorizedBy: string
  rolloverId: string
  auditId: string
  asOfDate?: Date
}): {
  calculation: PenaltyRolloverCalculation
  patch: Partial<LoanAgreement>
  rolloverRecord: LoanRolloverRecord
  auditEntry: PenaltyAuditEntry
} {
  const now = params.asOfDate ?? new Date()
  const nowIso = now.toISOString()
  const calculation = computePenaltyRolloverCalculation(
    params.agreement,
    params.payments,
    params.input,
    now
  )
  if (!calculation.valid) {
    throw new Error(calculation.validationError || 'Invalid penalty rollover input')
  }

  const rolloverRecord: LoanRolloverRecord = {
    id: params.rolloverId,
    effectiveDate: calculation.effectiveDateIso,
    previousDueDate: calculation.previousDueDateIso,
    newDueDate: calculation.newDueDateIso,
    originalDueDate: calculation.originalDueDateIso,
    extension: calculation.extension,
    daysInput: calculation.daysInput,
    chargeMode: calculation.chargeMode,
    percentageBase: calculation.percentageBase,
    rateOrFee: calculation.rateOrFee,
    calculatedPenalty: calculation.calculatedPenalty,
    calculationSummary: calculation.calculationSummary,
    reason: params.input.reason?.trim() || undefined,
    recordedAt: nowIso,
    isBackdated: calculation.isBackdated,
    authorizedBy: params.authorizedBy,
  }

  const baseAudit = createPenaltyAuditEntry({
    id: params.auditId,
    agreement: params.agreement,
    payments: params.payments,
    action: 'rollover_applied',
    appliedAmount: calculation.totalPenaltyAfter,
    reason: params.input.reason?.trim()
      ? `${calculation.calculationSummary} — ${params.input.reason.trim()}`
      : calculation.calculationSummary,
    authorizedBy: params.authorizedBy,
    asOfDate: now,
  })

  const auditEntry: PenaltyAuditEntry = {
    ...baseAudit,
    effectiveDate: calculation.effectiveDateIso,
    recordedAt: nowIso,
    isBackdated: calculation.isBackdated,
    chargeMode: calculation.chargeMode,
    percentageBase: calculation.percentageBase,
    rateOrFee: calculation.rateOrFee,
    daysInput: calculation.daysInput,
    rolloverExtension: calculation.extension,
    newDueDate: calculation.newDueDateIso,
  }

  const existingRollovers = Array.isArray(params.agreement.rolloverHistory)
    ? params.agreement.rolloverHistory
    : []
  const existingAudit = Array.isArray(params.agreement.penaltyAuditLog)
    ? params.agreement.penaltyAuditLog
    : []

  // Store new rolled-over active due date as Nairobi midday ISO to prevent UTC day shifts
  const nextDueDateIsoTimestamp = `${calculation.newDueDateIso}T12:00:00+03:00`
  const balances = calculateAgreementBalances(params.agreement, params.payments, now)

  const patch: Partial<LoanAgreement> = {
    // Original contractual due date is NEVER overwritten
    originalDueDate: params.agreement.originalDueDate || params.agreement.dueDate,
    dueDate: nextDueDateIsoTimestamp,
    penaltyAmount: calculation.totalPenaltyAfter,
    rolloverHistory: [...existingRollovers, rolloverRecord],
    penaltyAuditLog: [...existingAudit, auditEntry],
    penaltyDismissedAt: undefined,
    penaltyDismissedAmount: undefined,
    status: balances.totalPaid > 0 ? 'partially_repaid' : 'active',
  }

  return { calculation, patch, rolloverRecord, auditEntry }
}

export type RenewalProposalInput = {
  newDueDate: string
  revisedFrequency?: RepaymentFrequency
  additionalInterestAmount?: number
  waivedPenaltyAmount?: number
  waiverReason?: string
  notes?: string
}

export type RenewalFinancialPreview = {
  originalPrincipal: number
  totalPaid: number
  remainingPrincipal: number
  remainingInterest: number
  accruedPenalty: number
  remainingPenalty: number
  waivedPenaltyAmount: number
  preservedPenaltyAfterWaiver: number
  additionalInterestAmount: number
  totalExpectedRepayment: number
  originalDueDateIso?: string
  previousDueDateIso?: string
  newDueDateIso: string
  nextVersion: number
  valid: boolean
  validationError?: string
}

export function buildRenewalPreview(
  agreement: LoanAgreement,
  payments: LoanPayment[],
  proposal: RenewalProposalInput,
  asOfDate: Date = new Date()
): RenewalFinancialPreview {
  const balances = calculateAgreementBalances(agreement, payments, asOfDate)
  const remainingPrincipalCents = toCents(balances.remainingPrincipal)
  const remainingInterestCents = toCents(balances.remainingInterest)
  const remainingPenaltyCents = toCents(balances.remainingPenalty)

  const requestedWaiverCents = Math.max(0, toCents(proposal.waivedPenaltyAmount || 0))
  const waivedPenaltyCents = Math.min(requestedWaiverCents, remainingPenaltyCents)
  const preservedPenaltyCents = Math.max(0, remainingPenaltyCents - waivedPenaltyCents)
  const additionalInterestCents = Math.max(0, toCents(proposal.additionalInterestAmount || 0))
  const totalExpectedCents =
    remainingPrincipalCents + remainingInterestCents + additionalInterestCents + preservedPenaltyCents

  const newDueDay = toNairobiCalendarDay(proposal.newDueDate)
  const asOfDay = toNairobiCalendarDay(asOfDate)
  const prevDueDay = toNairobiCalendarDay(agreement.dueDate)
  const originalDueDay = toNairobiCalendarDay(agreement.originalDueDate || agreement.dueDate)

  let validationError: string | undefined
  if (isCasualAgreement(agreement)) {
    validationError = 'Formal renewal applies to Loan Agreements, not Casual records.'
  } else if (balances.isSettled) {
    validationError = 'Settled agreements cannot be renewed.'
  } else if (!newDueDay) {
    validationError = 'Select a valid new agreed due date.'
  } else if (asOfDay && diffCalendarDays(asOfDay, newDueDay) <= 0) {
    validationError = 'New due date must be after today.'
  } else if (prevDueDay && diffCalendarDays(prevDueDay, newDueDay) <= 0) {
    validationError = 'New due date must be later than the current due date.'
  } else if (requestedWaiverCents > remainingPenaltyCents) {
    validationError = 'Waiver cannot exceed the remaining unpaid penalty.'
  } else if (waivedPenaltyCents > 0 && !String(proposal.waiverReason || '').trim()) {
    validationError = 'Please provide a reason for the penalty waiver.'
  }

  return {
    originalPrincipal: balances.principalAmount,
    totalPaid: balances.totalPaid,
    remainingPrincipal: balances.remainingPrincipal,
    remainingInterest: balances.remainingInterest,
    accruedPenalty: balances.penaltyAmount,
    remainingPenalty: balances.remainingPenalty,
    waivedPenaltyAmount: fromCents(waivedPenaltyCents),
    preservedPenaltyAfterWaiver: fromCents(preservedPenaltyCents),
    additionalInterestAmount: fromCents(additionalInterestCents),
    totalExpectedRepayment: fromCents(totalExpectedCents),
    originalDueDateIso: originalDueDay ? formatCalendarDayIso(originalDueDay) : undefined,
    previousDueDateIso: prevDueDay ? formatCalendarDayIso(prevDueDay) : undefined,
    newDueDateIso: newDueDay ? formatCalendarDayIso(newDueDay) : '',
    nextVersion: (agreement.agreementVersion || 1) + 1,
    valid: !validationError,
    validationError,
  }
}

/**
 * Produces the updated agreement patch & audit artifacts for an explicit renewal.
 * - Never duplicates the agreement.
 * - Never overwrites `originalDueDate`.
 * - Never auto-capitalizes penalties into principal.
 * - Preserves accrued penalties unless explicitly waived with an auditable reason.
 */
export function buildAgreementRenewalUpdate(params: {
  agreement: LoanAgreement
  payments: LoanPayment[]
  proposal: RenewalProposalInput
  authorizedBy: string
  auditId: string
  asOfDate?: Date
}): {
  preview: RenewalFinancialPreview
  patch: Partial<LoanAgreement>
  renewalRecord: LoanRenewalRecord
  waiverAuditEntry?: PenaltyAuditEntry
} {
  const now = params.asOfDate ?? new Date()
  const preview = buildRenewalPreview(params.agreement, params.payments, params.proposal, now)
  if (!preview.valid) {
    throw new Error(preview.validationError || 'Invalid renewal parameters')
  }

  const prevPenaltyCents = toCents(calculateAssessedPenalty(params.agreement))
  const waivedCents = toCents(preview.waivedPenaltyAmount)
  const nextPenaltyAmount = fromCents(Math.max(0, prevPenaltyCents - waivedCents))
  const nextAgreedInterest = fromCents(
    toCents(params.agreement.agreedInterestAmount) + toCents(preview.additionalInterestAmount)
  )
  const revisedFrequency = params.proposal.revisedFrequency || params.agreement.repaymentFrequency

  const renewalRecord: LoanRenewalRecord = {
    version: preview.nextVersion,
    renewedAt: now.toISOString(),
    effectiveDate: formatCalendarDayIso(toNairobiCalendarDay(now)!),
    previousDueDate: preview.previousDueDateIso,
    newDueDate: preview.newDueDateIso,
    originalDueDate: preview.originalDueDateIso,
    previousPrincipal: preview.originalPrincipal,
    remainingPrincipalAtRenewal: preview.remainingPrincipal,
    remainingInterestAtRenewal: preview.remainingInterest,
    accruedPenaltyAtRenewal: preview.accruedPenalty,
    waivedPenaltyAmount: preview.waivedPenaltyAmount,
    waiverReason: preview.waivedPenaltyAmount > 0 ? params.proposal.waiverReason?.trim() : undefined,
    additionalInterestAmount: preview.additionalInterestAmount,
    revisedFrequency,
    notes: params.proposal.notes?.trim() || undefined,
    confirmationMode: 'single_party_record',
    authorizedBy: params.authorizedBy,
    policyVersion: params.agreement.policyVersion || 1,
  }

  let waiverAuditEntry: PenaltyAuditEntry | undefined
  const existingAudit = Array.isArray(params.agreement.penaltyAuditLog)
    ? params.agreement.penaltyAuditLog
    : []
  const nextAudit = [...existingAudit]

  if (preview.waivedPenaltyAmount > 0) {
    waiverAuditEntry = createPenaltyAuditEntry({
      id: params.auditId,
      agreement: params.agreement,
      payments: params.payments,
      action: 'waived',
      appliedAmount: nextPenaltyAmount,
      reason: `Renewal v${preview.nextVersion} waiver: ${params.proposal.waiverReason?.trim()}`,
      authorizedBy: params.authorizedBy,
      asOfDate: now,
    })
    nextAudit.push(waiverAuditEntry)
  }

  const existingHistory = Array.isArray(params.agreement.renewalHistory)
    ? params.agreement.renewalHistory
    : []

  // Store new due date as Nairobi midday ISO to avoid any timezone boundary shift
  const newDueIsoTimestamp = `${preview.newDueDateIso}T12:00:00+03:00`

  const patch: Partial<LoanAgreement> = {
    originalDueDate: params.agreement.originalDueDate || params.agreement.dueDate,
    dueDate: newDueIsoTimestamp,
    repaymentFrequency: revisedFrequency,
    agreedInterestAmount: nextAgreedInterest,
    penaltyAmount: nextPenaltyAmount,
    agreementVersion: preview.nextVersion,
    renewalHistory: [...existingHistory, renewalRecord],
    penaltyAuditLog: nextAudit,
    penaltyDismissedAt: undefined,
    penaltyDismissedAmount: undefined,
    status: preview.totalPaid > 0 ? 'partially_repaid' : 'active',
  }

  return { preview, patch, renewalRecord, waiverAuditEntry }
}

/**
 * Waterfall Repayment Allocation (integer-cent accurate):
 * 1. Penalties FIRST
 * 2. Interest SECOND
 * 3. Principal LAST
 */
export function allocateWaterfallPayment(
  paymentAmount: number,
  remainingPenalty: number,
  remainingInterest: number,
  remainingPrincipal: number
): {
  penaltyComponent: number
  interestComponent: number
  principalComponent: number
  excessAmount: number
} {
  let remainingCents = Math.max(0, toCents(paymentAmount))

  // 1. Penalties FIRST
  const penaltyCents = Math.min(remainingCents, Math.max(0, toCents(remainingPenalty)))
  remainingCents -= penaltyCents

  // 2. Interest SECOND
  const interestCents = Math.min(remainingCents, Math.max(0, toCents(remainingInterest)))
  remainingCents -= interestCents

  // 3. Principal LAST
  const principalCents = Math.min(remainingCents, Math.max(0, toCents(remainingPrincipal)))
  remainingCents -= principalCents

  return {
    penaltyComponent: fromCents(penaltyCents),
    interestComponent: fromCents(interestCents),
    principalComponent: fromCents(principalCents),
    excessAmount: fromCents(remainingCents),
  }
}

export function calculateAgreementBalances(
  agreement: LoanAgreement,
  payments: LoanPayment[],
  asOfDate: Date = new Date()
): AgreementBalance {
  const agreementPayments = payments.filter((p) => p.agreementId === agreement.id)

  const penaltyPaidCents = agreementPayments.reduce((sum, p) => sum + Math.max(0, toCents(p.penaltyComponent)), 0)
  const interestPaidCents = agreementPayments.reduce((sum, p) => sum + Math.max(0, toCents(p.interestComponent)), 0)
  const principalPaidCents = agreementPayments.reduce((sum, p) => sum + Math.max(0, toCents(p.principalComponent)), 0)
  const totalPaidCents = penaltyPaidCents + interestPaidCents + principalPaidCents

  const principalCents = Math.max(0, toCents(agreement.principalAmount))
  const agreedInterestCents = Math.max(0, toCents(agreement.agreedInterestAmount))

  const schedule = resolveRolloverSchedule(agreement, asOfDate)
  const isOverdue = schedule.daysPastDue > 0
  const overdueDays = schedule.daysPastDue

  const penaltyAmount = calculateAssessedPenalty(agreement)
  const penaltyCents = toCents(penaltyAmount)
  const suggestedPenalty = calculateSuggestedPenalty(agreement, asOfDate, payments)
  const totalObligationCents = principalCents + agreedInterestCents + penaltyCents

  const remainingPenaltyCents = Math.max(0, penaltyCents - penaltyPaidCents)
  const remainingInterestCents = Math.max(0, agreedInterestCents - interestPaidCents)
  const remainingPrincipalCents = Math.max(0, principalCents - principalPaidCents)
  const totalRemainingCents = remainingPenaltyCents + remainingInterestCents + remainingPrincipalCents

  const progressPercent = totalObligationCents > 0
    ? Math.min(100, Math.round((totalPaidCents / totalObligationCents) * 100))
    : 100

  const isSettled = totalRemainingCents <= 0 || Boolean(agreement.archivedAt)

  const dismissedAmtCents = agreement.penaltyDismissedAmount !== undefined
    ? toCents(agreement.penaltyDismissedAmount)
    : -1
  const suggestedCents = toCents(suggestedPenalty)
  const hasActivePenaltySuggestion =
    !isSettled &&
    suggestedCents > 0 &&
    penaltyCents <= 0 &&
    dismissedAmtCents !== suggestedCents

  // Derive Status using calendar-day comparisons
  let derivedStatus: LoanStatus = agreement.status
  if (agreement.archivedAt || isSettled) {
    derivedStatus = 'settled'
  } else if (isOverdue) {
    derivedStatus = 'overdue'
  } else if (agreement.dueDate) {
    const dueDay = toNairobiCalendarDay(agreement.dueDate)
    const todayDay = toNairobiCalendarDay(asOfDate)
    const diffDays = dueDay && todayDay ? diffCalendarDays(todayDay, dueDay) : 999
    if (diffDays >= 0 && diffDays <= 3) {
      derivedStatus = 'due_soon'
    } else if (totalPaidCents > 0) {
      derivedStatus = 'partially_repaid'
    } else {
      derivedStatus = 'active'
    }
  } else if (totalPaidCents > 0) {
    derivedStatus = 'partially_repaid'
  } else {
    derivedStatus = 'active'
  }

  return {
    principalAmount: fromCents(principalCents),
    agreedInterestAmount: fromCents(agreedInterestCents),
    penaltyAmount,
    totalObligation: fromCents(totalObligationCents),
    principalPaid: fromCents(principalPaidCents),
    interestPaid: fromCents(interestPaidCents),
    penaltyPaid: fromCents(penaltyPaidCents),
    totalPaid: fromCents(totalPaidCents),
    remainingPrincipal: fromCents(remainingPrincipalCents),
    remainingInterest: fromCents(remainingInterestCents),
    remainingPenalty: fromCents(remainingPenaltyCents),
    totalRemaining: fromCents(totalRemainingCents),
    progressPercent,
    isOverdue,
    isSettled,
    derivedStatus,
    overdueDays,
    suggestedPenalty,
    originalDueDateIso: schedule.originalDueDateIso,
    graceEndDateIso: schedule.graceEndDateIso,
    penaltyCommencementDateIso: schedule.penaltyCommencementDateIso,
    isInGracePeriod: schedule.isInGracePeriod,
    penaltyOverdueDays: schedule.penaltyOverdueDays,
    eligiblePenaltyBalance: fromCents(remainingPrincipalCents),
    hasActivePenaltySuggestion,
  }
}

export function indexPaymentsByAgreement(payments: LoanPayment[]): Map<string, LoanPayment[]> {
  const map = new Map<string, LoanPayment[]>()
  for (let i = 0; i < payments.length; i++) {
    const p = payments[i]
    const list = map.get(p.agreementId)
    if (list) list.push(p)
    else map.set(p.agreementId, [p])
  }
  return map
}

export function calculateLendingSummary(
  agreements: LoanAgreement[],
  payments: LoanPayment[]
): LendingWorkspaceSummary {
  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()
  const paymentsByAgr = indexPaymentsByAgreement(payments)
  const agreementById = new Map<string, LoanAgreement>()
  for (let i = 0; i < agreements.length; i++) {
    agreementById.set(agreements[i].id, agreements[i])
  }

  let totalLentPrincipal = 0
  let totalLentRemaining = 0
  let totalBorrowedPrincipal = 0
  let totalBorrowedRemaining = 0
  let repaymentsReceivedThisMonth = 0
  let repaymentsMadeThisMonth = 0
  let interestReceivedTotal = 0
  let interestPaidTotal = 0
  let penaltiesReceivedTotal = 0
  let penaltiesPaidTotal = 0
  let overdueCount = 0
  let activeAgreementsCount = 0
  let settledAgreementsCount = 0

  const casual = {
    lentRemaining: 0,
    lentPrincipal: 0,
    borrowedRemaining: 0,
    borrowedPrincipal: 0,
    activeCount: 0,
  }

  const formal = {
    lentRemaining: 0,
    lentPrincipal: 0,
    borrowedRemaining: 0,
    borrowedPrincipal: 0,
    activeCount: 0,
  }

  for (const agreement of agreements) {
    const agrPayments = paymentsByAgr.get(agreement.id) ?? []
    const balances = calculateAgreementBalances(agreement, agrPayments, now)
    const isCasual = isCasualAgreement(agreement)
    const targetCat = isCasual ? casual : formal

    if (balances.isSettled) {
      settledAgreementsCount++
    } else {
      activeAgreementsCount++
      targetCat.activeCount++
    }

    if (balances.isOverdue && !balances.isSettled) {
      overdueCount++
    }

    if (agreement.direction === 'lent') {
      totalLentPrincipal += balances.principalAmount
      targetCat.lentPrincipal += balances.principalAmount
      if (!balances.isSettled) {
        totalLentRemaining += balances.totalRemaining
        targetCat.lentRemaining += balances.totalRemaining
      }
      interestReceivedTotal += balances.interestPaid
      penaltiesReceivedTotal += balances.penaltyPaid
    } else {
      totalBorrowedPrincipal += balances.principalAmount
      targetCat.borrowedPrincipal += balances.principalAmount
      if (!balances.isSettled) {
        totalBorrowedRemaining += balances.totalRemaining
        targetCat.borrowedRemaining += balances.totalRemaining
      }
      interestPaidTotal += balances.interestPaid
      penaltiesPaidTotal += balances.penaltyPaid
    }
  }

  // Monthly payment activity (O(P) lookup via agreementById Map)
  for (const payment of payments) {
    const agreement = agreementById.get(payment.agreementId)
    if (!agreement) continue
    const payDate = new Date(payment.paymentDate)
    const isThisMonth = payDate.getMonth() === currentMonth && payDate.getFullYear() === currentYear

    if (isThisMonth) {
      if (agreement.direction === 'lent') {
        repaymentsReceivedThisMonth += Number(payment.amount) || 0
      } else {
        repaymentsMadeThisMonth += Number(payment.amount) || 0
      }
    }
  }

  return {
    totalLentPrincipal,
    totalLentRemaining,
    totalBorrowedPrincipal,
    totalBorrowedRemaining,
    repaymentsReceivedThisMonth,
    repaymentsMadeThisMonth,
    interestReceivedTotal,
    interestPaidTotal,
    penaltiesReceivedTotal,
    penaltiesPaidTotal,
    overdueCount,
    activeAgreementsCount,
    settledAgreementsCount,
    casual,
    formal,
  }
}

export function formatStatusBadge(status: LoanStatus): { label: string; bg: string; text: string } {
  switch (status) {
    case 'active':
      return { label: 'Active', bg: 'bg-emerald-100 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300' }
    case 'due_soon':
      return { label: 'Due Soon', bg: 'bg-amber-100 dark:bg-amber-950/60', text: 'text-amber-700 dark:text-amber-300' }
    case 'partially_repaid':
      return { label: 'Partial', bg: 'bg-blue-100 dark:bg-blue-950/60', text: 'text-blue-700 dark:text-blue-300' }
    case 'overdue':
      return { label: 'Overdue', bg: 'bg-rose-100 dark:bg-rose-950/60', text: 'text-rose-700 dark:text-rose-300' }
    case 'settled':
      return { label: 'Settled', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-400' }
    case 'cancelled':
      return { label: 'Cancelled', bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-500 dark:text-slate-400' }
    case 'written_off':
      return { label: 'Written Off', bg: 'bg-red-100 dark:bg-red-950/60', text: 'text-red-700 dark:text-red-300' }
    default:
      return { label: status, bg: 'bg-slate-100', text: 'text-slate-700' }
  }
}
