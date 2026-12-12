import type {
  Account,
  LendingProfile,
  LoanAgreement,
  LoanPayment,
} from '../../types'
import {
  calculateAgreementBalances,
  calculateLendingSummary,
  formatCalendarDayDisplay,
  formatStatusBadge,
  indexPaymentsByAgreement,
  isCasualAgreement,
  toNairobiCalendarDay,
} from '../../lib/lendingFinance'
import {
  formatCurrency,
  formatShortMonthDay,
  formatShortMonthDayYear,
} from '../../lib/finance'

let lendingDashboardCache: {
  agreements: LoanAgreement[]
  payments: LoanPayment[]
  profile: LendingProfile | null | undefined
  currency: string
  hideSettledLoans: boolean
  fullName: string
  dayKey: string
  result: Record<string, any>
} | null = null

let lendingAgreementsBaseCache: {
  agreements: LoanAgreement[]
  payments: LoanPayment[]
  currency: string
  dayKey: string
  formattedAgreements: Array<Record<string, any>>
  settledCount: number
} | null = null

let lendingAnalyticsCache: {
  agreements: LoanAgreement[]
  payments: LoanPayment[]
  currency: string
  dayKey: string
  result: Record<string, any>
} | null = null

export function buildLendingDashboardPayload(
  account?: Account,
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = [],
  profile?: LendingProfile | null
) {
  const currency = account?.settings.currency || 'KES'
  const hideSettledLoans = account?.settings.lending?.hideSettledLoans ?? false
  const fullName = account?.settings.fullName || ''
  const now = new Date()
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`

  if (
    lendingDashboardCache &&
    lendingDashboardCache.agreements === agreements &&
    lendingDashboardCache.payments === payments &&
    lendingDashboardCache.profile === profile &&
    lendingDashboardCache.currency === currency &&
    lendingDashboardCache.hideSettledLoans === hideSettledLoans &&
    lendingDashboardCache.fullName === fullName &&
    lendingDashboardCache.dayKey === dayKey
  ) {
    return lendingDashboardCache.result
  }

  const paymentsByAgreement = indexPaymentsByAgreement(payments)
  const summary = calculateLendingSummary(agreements, payments)

  const mappedAll = agreements
    .map((agreement) => {
      const agrPayments = paymentsByAgreement.get(agreement.id) ?? []
      const balances = calculateAgreementBalances(agreement, agrPayments, now)
      const isSettledRecord = Boolean(agreement.archivedAt) || agreement.status === 'settled' || balances.isSettled
      const badge = formatStatusBadge(balances.derivedStatus)
      const isCasual = isCasualAgreement(agreement)
      return {
        id: agreement.id,
        reference: agreement.agreementReference,
        direction: agreement.direction,
        agreementCategory: isCasual ? 'casual' : 'formal',
        relationship: agreement.relationship || (isCasual ? 'Friend' : null),
        counterparty: agreement.counterpartyName,
        remainingFormatted: formatCurrency(balances.totalRemaining, currency),
        principalFormatted: formatCurrency(balances.principalAmount, currency),
        interestRateFormatted: agreement.interestRate ? `${agreement.interestRate}%` : null,
        dueDateFormatted: agreement.dueDate ? formatShortMonthDay(new Date(agreement.dueDate)) : 'No due date',
        progress: balances.progressPercent,
        status: balances.derivedStatus,
        isSettled: isSettledRecord,
        isArchived: Boolean(agreement.archivedAt),
        statusLabel: badge.label,
        statusBg: badge.bg,
        statusText: badge.text,
      }
    })
    .sort((a, b) => Number(a.isSettled) - Number(b.isSettled))

  const visibleList = hideSettledLoans ? mappedAll.filter((a) => !a.isSettled) : mappedAll

  const activeAgreements = [
    ...visibleList.filter((a) => a.agreementCategory === 'casual').slice(0, 10),
    ...visibleList.filter((a) => a.agreementCategory === 'formal').slice(0, 10),
  ]

  const result = {
    currency,
    hideSettledLoans,
    settledCount: summary.settledAgreementsCount,
    profileName: profile?.companyName || profile?.ownerName || account?.settings.fullName || 'Financier',
    summary: {
      lentRemaining: formatCurrency(summary.totalLentRemaining, currency),
      lentPrincipal: formatCurrency(summary.totalLentPrincipal, currency),
      borrowedRemaining: formatCurrency(summary.totalBorrowedRemaining, currency),
      borrowedPrincipal: formatCurrency(summary.totalBorrowedPrincipal, currency),
      receivedMonth: formatCurrency(summary.repaymentsReceivedThisMonth, currency),
      repaidMonth: formatCurrency(summary.repaymentsMadeThisMonth, currency),
      overdueCount: summary.overdueCount,
      penaltiesReceived: formatCurrency(summary.penaltiesReceivedTotal, currency),
      penaltiesPaid: formatCurrency(summary.penaltiesPaidTotal, currency),
      casual: {
        lentRemaining: formatCurrency(summary.casual.lentRemaining, currency),
        lentPrincipal: formatCurrency(summary.casual.lentPrincipal, currency),
        borrowedRemaining: formatCurrency(summary.casual.borrowedRemaining, currency),
        borrowedPrincipal: formatCurrency(summary.casual.borrowedPrincipal, currency),
        activeCount: summary.casual.activeCount,
      },
      formal: {
        lentRemaining: formatCurrency(summary.formal.lentRemaining, currency),
        lentPrincipal: formatCurrency(summary.formal.lentPrincipal, currency),
        borrowedRemaining: formatCurrency(summary.formal.borrowedRemaining, currency),
        borrowedPrincipal: formatCurrency(summary.formal.borrowedPrincipal, currency),
        activeCount: summary.formal.activeCount,
      },
    },
    activeAgreements,
    allAgreementsForToggle: [
      ...mappedAll.filter((a) => a.agreementCategory === 'casual').slice(0, 12),
      ...mappedAll.filter((a) => a.agreementCategory === 'formal').slice(0, 12),
    ],
  }

  lendingDashboardCache = {
    agreements,
    payments,
    profile,
    currency,
    hideSettledLoans,
    fullName,
    dayKey,
    result,
  }

  return result
}

export function buildLendingAgreementsPayload(
  account?: Account,
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = [],
  params?: Record<string, string>
) {
  const currency = account?.settings.currency || 'KES'
  const hideSettledLoans = account?.settings.lending?.hideSettledLoans ?? false
  const initialDirection = params?.direction === 'borrowed' ? 'borrowed' : 'lent'
  const initialCategory = params?.category || 'all'
  const initialFilter = params?.filter || 'all'
  const now = new Date()
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`

  if (
    !lendingAgreementsBaseCache ||
    lendingAgreementsBaseCache.agreements !== agreements ||
    lendingAgreementsBaseCache.payments !== payments ||
    lendingAgreementsBaseCache.currency !== currency ||
    lendingAgreementsBaseCache.dayKey !== dayKey
  ) {
    const paymentsByAgreement = indexPaymentsByAgreement(payments)
    let settledCount = 0
    const formattedAgreements = agreements.map((agreement) => {
      const agrPayments = paymentsByAgreement.get(agreement.id) ?? []
      const balances = calculateAgreementBalances(agreement, agrPayments, now)
      const badge = formatStatusBadge(balances.derivedStatus)
      const isCasual = isCasualAgreement(agreement)
      const isSettledRecord = Boolean(agreement.archivedAt) || agreement.status === 'settled' || balances.isSettled
      if (isSettledRecord) settledCount++
      return {
        id: agreement.id,
        reference: agreement.agreementReference,
        direction: agreement.direction,
        agreementCategory: isCasual ? 'casual' : 'formal',
        relationship: agreement.relationship || (isCasual ? 'Friend' : null),
        counterparty: agreement.counterpartyName,
        counterpartyPhone: agreement.counterpartyPhone || '',
        principalAmount: balances.principalAmount,
        principalFormatted: formatCurrency(balances.principalAmount, currency),
        remainingAmount: balances.totalRemaining,
        remainingFormatted: formatCurrency(balances.totalRemaining, currency),
        penaltyAmount: balances.penaltyAmount,
        penaltyFormatted: formatCurrency(balances.penaltyAmount, currency),
        remainingPenalty: balances.remainingPenalty,
        remainingPenaltyFormatted: formatCurrency(balances.remainingPenalty, currency),
        paidAmount: balances.totalPaid,
        paidFormatted: formatCurrency(balances.totalPaid, currency),
        dueDateFormatted: agreement.dueDate ? formatShortMonthDayYear(new Date(agreement.dueDate)) : 'No due date',
        agreementDateFormatted: formatShortMonthDayYear(new Date(agreement.agreementDate)),
        progress: balances.progressPercent,
        status: balances.derivedStatus,
        isSettled: isSettledRecord,
        isArchived: Boolean(agreement.archivedAt),
        statusLabel: badge.label,
        statusBg: badge.bg,
        statusText: badge.text,
      }
    })
    lendingAgreementsBaseCache = {
      agreements,
      payments,
      currency,
      dayKey,
      formattedAgreements,
      settledCount,
    }
  }

  return {
    currency,
    hideSettledLoans,
    settledCount: lendingAgreementsBaseCache.settledCount,
    initialDirection,
    initialCategory,
    initialFilter,
    agreements: lendingAgreementsBaseCache.formattedAgreements,
  }
}

export function buildAgreementDetailsPayload(
  account?: Account,
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = [],
  params?: Record<string, string>,
  profile?: LendingProfile | null
) {
  const currency = account?.settings.currency || 'KES'
  const hideSettledLoans = account?.settings.lending?.hideSettledLoans ?? false
  const agreementId = params?.id
  const agreement = agreements.find((a) => a.id === agreementId)

  if (!agreement) {
    return { notFound: true, currency }
  }

  const balances = calculateAgreementBalances(agreement, payments)
  const badge = formatStatusBadge(balances.derivedStatus)
  const isCasual = isCasualAgreement(agreement)

  const agreementPayments = payments
    .filter((p) => p.agreementId === agreement.id)
    .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime())
    .map((payment) => ({
      id: payment.id,
      amountFormatted: formatCurrency(payment.amount, currency),
      principalFormatted: formatCurrency(payment.principalComponent, currency),
      interestFormatted: formatCurrency(payment.interestComponent, currency),
      penaltyFormatted: formatCurrency(payment.penaltyComponent || 0, currency),
      dateFormatted: new Date(payment.paymentDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
      paymentMethod: payment.paymentMethod,
      referenceNumber: payment.referenceNumber || '',
      notes: payment.notes || '',
    }))

  return {
    currency,
    hideSettledLoans,
    agreement: {
      id: agreement.id,
      isArchived: Boolean(agreement.archivedAt),
      isSettled: Boolean(agreement.archivedAt) || agreement.status === 'settled' || balances.isSettled,
      reference: agreement.agreementReference,
      direction: agreement.direction,
      agreementCategory: agreement.agreementCategory || (isCasual ? 'casual' : 'formal'),
      relationship: agreement.relationship || (isCasual ? 'Friend' : null),
      counterparty: agreement.counterpartyName,
      counterpartyPhone: agreement.counterpartyPhone || '',
      counterpartyEmail: agreement.counterpartyEmail || '',
      principalAmount: balances.principalAmount,
      agreedInterestAmount: balances.agreedInterestAmount,
      fullAmount: balances.principalAmount + balances.agreedInterestAmount,
      eligibleFullAmount: balances.remainingPrincipal + balances.remainingInterest,
      principalFormatted: formatCurrency(balances.principalAmount, currency),
      interestFormatted: formatCurrency(balances.agreedInterestAmount, currency),
      penaltyFormatted: formatCurrency(balances.penaltyAmount, currency),
      principalPaidFormatted: formatCurrency(balances.principalPaid, currency),
      interestPaidFormatted: formatCurrency(balances.interestPaid, currency),
      penaltyPaidFormatted: formatCurrency(balances.penaltyPaid, currency),
      remainingFormatted: formatCurrency(balances.totalRemaining, currency),
      remainingPrincipal: balances.remainingPrincipal,
      remainingInterest: balances.remainingInterest,
      remainingPenalty: balances.remainingPenalty,
      remainingPrincipalFormatted: formatCurrency(balances.remainingPrincipal, currency),
      remainingInterestFormatted: formatCurrency(balances.remainingInterest, currency),
      remainingPenaltyFormatted: formatCurrency(balances.remainingPenalty, currency),
      eligiblePenaltyBalance: balances.eligiblePenaltyBalance,
      eligiblePenaltyBalanceFormatted: formatCurrency(balances.eligiblePenaltyBalance, currency),
      totalPaidFormatted: formatCurrency(balances.totalPaid, currency),
      totalObligationFormatted: formatCurrency(balances.totalObligation, currency),
      penaltyType: agreement.penaltyType || 'none',
      penaltyRate: agreement.penaltyRate || 0,
      penaltyGraceDays: agreement.penaltyGraceDays || 0,
      penaltyAmount: agreement.penaltyAmount || 0,
      suggestedPenalty: balances.suggestedPenalty,
      suggestedPenaltyFormatted: formatCurrency(balances.suggestedPenalty, currency),
      hasActivePenaltySuggestion: balances.hasActivePenaltySuggestion,
      penaltyDismissedAt: agreement.penaltyDismissedAt || null,
      penaltyDismissedAmount: agreement.penaltyDismissedAmount ?? null,
      overdueDays: balances.overdueDays,
      penaltyOverdueDays: balances.penaltyOverdueDays,
      isInGracePeriod: balances.isInGracePeriod,
      isOverdue: balances.isOverdue,
      rolloverEnabled: Boolean(agreement.rolloverEnabled),
      renewalEnabled: !isCasual && Boolean(agreement.renewalEnabled || profile?.renewalEnabled),
      canRenew: !isCasual && !balances.isSettled && !agreement.archivedAt && Boolean(agreement.renewalEnabled || profile?.renewalEnabled),
      agreementVersion: agreement.agreementVersion || 1,
      policyVersion: agreement.policyVersion || 1,
      originalDueDateIso: balances.originalDueDateIso || '',
      dueDateIso: toNairobiCalendarDay(agreement.dueDate)
        ? `${toNairobiCalendarDay(agreement.dueDate)!.year}-${String(toNairobiCalendarDay(agreement.dueDate)!.month).padStart(2, '0')}-${String(toNairobiCalendarDay(agreement.dueDate)!.day).padStart(2, '0')}`
        : '',
      originalDueDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(agreement.originalDueDate || agreement.dueDate)),
      graceEndDateFormatted: balances.graceEndDateIso ? formatCalendarDayDisplay(toNairobiCalendarDay(balances.graceEndDateIso)) : '',
      penaltyCommencementFormatted: balances.penaltyCommencementDateIso ? formatCalendarDayDisplay(toNairobiCalendarDay(balances.penaltyCommencementDateIso)) : '',
      rolloverHistory: (agreement.rolloverHistory || []).map((rec) => ({
        id: rec.id,
        effectiveDate: rec.effectiveDate,
        effectiveDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(rec.effectiveDate)),
        previousDueDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(rec.previousDueDate)),
        newDueDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(rec.newDueDate)),
        extension: rec.extension,
        extensionLabel: rec.extension === '1_month' ? '+1 Month' : '+1 Week',
        daysInput: rec.daysInput,
        chargeMode: rec.chargeMode,
        percentageBase: rec.percentageBase || null,
        rateOrFee: rec.rateOrFee,
        calculatedPenalty: rec.calculatedPenalty,
        calculatedPenaltyFormatted: formatCurrency(rec.calculatedPenalty, currency),
        calculationSummary: rec.calculationSummary,
        reason: rec.reason || '',
        isBackdated: Boolean(rec.isBackdated),
        recordedAtFormatted: new Date(rec.recordedAt).toLocaleString('en-KE', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      })),
      renewalHistory: (agreement.renewalHistory || []).map((rec) => ({
        version: rec.version,
        renewedAtFormatted: new Date(rec.renewedAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
        previousDueDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(rec.previousDueDate)),
        newDueDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(rec.newDueDate)),
        remainingPrincipalFormatted: formatCurrency(rec.remainingPrincipalAtRenewal, currency),
        accruedPenaltyFormatted: formatCurrency(rec.accruedPenaltyAtRenewal, currency),
        waivedPenaltyFormatted: rec.waivedPenaltyAmount > 0 ? formatCurrency(rec.waivedPenaltyAmount, currency) : '',
        waiverReason: rec.waiverReason || '',
        additionalInterestFormatted: rec.additionalInterestAmount > 0 ? formatCurrency(rec.additionalInterestAmount, currency) : '',
        notes: rec.notes || '',
      })),
      penaltyAuditLog: (agreement.penaltyAuditLog || []).slice(-10).reverse().map((entry) => ({
        action: entry.action,
        appliedFormatted: formatCurrency(entry.appliedAmount, currency),
        previousFormatted: formatCurrency(entry.previousAmount, currency),
        calculationDate: entry.calculationDate,
        effectiveDateFormatted: entry.effectiveDate
          ? formatCalendarDayDisplay(toNairobiCalendarDay(entry.effectiveDate))
          : '',
        isBackdated: Boolean(entry.isBackdated),
        recordedAtFormatted: entry.recordedAt
          ? new Date(entry.recordedAt).toLocaleString('en-KE', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : '',
        reason: entry.reason || '',
        createdAtFormatted: new Date(entry.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
      })),
      progress: balances.progressPercent,
      status: balances.derivedStatus,
      statusLabel: badge.label,
      statusBg: badge.bg,
      statusText: badge.text,
      agreementDateFormatted: new Date(agreement.agreementDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
      dueDateFormatted: formatCalendarDayDisplay(toNairobiCalendarDay(agreement.dueDate)),
      frequencyRaw: agreement.repaymentFrequency || 'one_time',
      frequency: (agreement.repaymentFrequency || 'one_time').replace('_', ' ').toUpperCase(),
      notes: agreement.notes || '',
      currency: currency === 'KES' ? 'KSh' : currency,
    },
    payments: agreementPayments,
  }
}

export function buildRecordPaymentPayload(
  account?: Account,
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = [],
  params?: Record<string, string>
) {
  const currency = account?.settings.currency || 'KES'
  const hideSettledLoans = account?.settings.lending?.hideSettledLoans ?? false
  const agreementId = params?.id
  const agreement = agreements.find((a) => a.id === agreementId)

  if (!agreement) {
    return { notFound: true, currency }
  }

  const balances = calculateAgreementBalances(agreement, payments)

  return {
    currency,
    defaultPaymentMethod: account?.settings.defaultPaymentMethod || 'MPESA',
    mpesaNumber: account?.settings.mpesaNumber || '',
    agreementId: agreement.id,
    reference: agreement.agreementReference,
    counterparty: agreement.counterpartyName,
    direction: agreement.direction,
    remainingAmount: balances.totalRemaining,
    remainingPrincipal: balances.remainingPrincipal,
    remainingInterest: balances.remainingInterest,
    remainingPenalty: balances.remainingPenalty,
    penaltyAmount: balances.penaltyAmount,
    penaltyPaid: balances.penaltyPaid,
    remainingFormatted: formatCurrency(balances.totalRemaining, currency),
    remainingPrincipalFormatted: formatCurrency(balances.remainingPrincipal, currency),
    remainingInterestFormatted: formatCurrency(balances.remainingInterest, currency),
    remainingPenaltyFormatted: formatCurrency(balances.remainingPenalty, currency),
  }
}

export function buildLendingProfilePayload(
  account?: Account,
  profile?: LendingProfile | null
) {
  return {
    profileType: profile?.profileType || 'individual',
    ownerName: profile?.ownerName || account?.settings.fullName || '',
    companyName: profile?.companyName || '',
    mobileNumber: profile?.mobileNumber || account?.settings.phoneNumber || '',
    emailAddress: profile?.emailAddress || account?.settings.email || '',
    officeAddress: profile?.officeAddress || '',
    businessIdentifier: profile?.businessIdentifier || '',
    defaultGracePeriodDays: Number(profile?.defaultGracePeriodDays) || 0,
    rolloverEnabled: Boolean(profile?.rolloverEnabled),
    renewalEnabled: Boolean(profile?.renewalEnabled),
    policyVersion: Number(profile?.policyVersion) || 1,
  }
}

export function buildLendingAnalyticsPayload(
  account?: Account,
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = []
) {
  const currency = account?.settings.currency || 'KES'
  const now = new Date()
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`

  if (
    lendingAnalyticsCache &&
    lendingAnalyticsCache.agreements === agreements &&
    lendingAnalyticsCache.payments === payments &&
    lendingAnalyticsCache.currency === currency &&
    lendingAnalyticsCache.dayKey === dayKey
  ) {
    return lendingAnalyticsCache.result
  }

  const summary = calculateLendingSummary(agreements, payments)
  const netRaw = summary.totalLentRemaining - summary.totalBorrowedRemaining
  const totalExposure = summary.totalLentRemaining + summary.totalBorrowedRemaining
  const receivablesSharePct = totalExposure > 0
    ? Math.round((summary.totalLentRemaining / totalExposure) * 100)
    : 50
  const payablesSharePct = totalExposure > 0 ? 100 - receivablesSharePct : 50

  // Recovery & repayment fulfillment percentages
  const agrById = new Map<string, LoanAgreement>()
  for (let i = 0; i < agreements.length; i++) {
    agrById.set(agreements[i].id, agreements[i])
  }

  let totalLentCollected = 0
  let totalBorrowedRepaid = 0

  // Build 6-month lending & repayment cash-flow series (fixed 6 buckets -> stable chart geometry)
  const monthShortNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const buckets: Array<{
    key: string
    year: number
    month: number
    label: string
    disbursedOrBorrowed: number
    repaymentsFlow: number
    repaymentsReceived: number
    repaymentsMade: number
  }> = []
  const bucketByKey = new Map<string, (typeof buckets)[number]>()

  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const bucket = {
      key,
      year: d.getFullYear(),
      month: d.getMonth(),
      label: monthShortNames[d.getMonth()],
      disbursedOrBorrowed: 0,
      repaymentsFlow: 0,
      repaymentsReceived: 0,
      repaymentsMade: 0,
    }
    buckets.push(bucket)
    bucketByKey.set(key, bucket)
  }

  for (let i = 0; i < agreements.length; i++) {
    const agr = agreements[i]
    const d = new Date(agr.agreementDate)
    const b = bucketByKey.get(`${d.getFullYear()}-${d.getMonth()}`)
    if (b) {
      b.disbursedOrBorrowed += Number(agr.principalAmount) || 0
    }
  }

  for (let i = 0; i < payments.length; i++) {
    const pay = payments[i]
    const agr = agrById.get(pay.agreementId)
    const amt = Number(pay.amount) || 0
    if (agr) {
      if (agr.direction === 'lent') totalLentCollected += amt
      else totalBorrowedRepaid += amt
    }
    const d = new Date(pay.paymentDate)
    const b = bucketByKey.get(`${d.getFullYear()}-${d.getMonth()}`)
    if (b) {
      b.repaymentsFlow += amt
      if (agr?.direction === 'lent') b.repaymentsReceived += amt
      else b.repaymentsMade += amt
    }
  }

  const lentCollectionPct = summary.totalLentPrincipal > 0
    ? Math.min(100, Math.round((totalLentCollected / summary.totalLentPrincipal) * 100))
    : 0
  const borrowedRepaidPct = summary.totalBorrowedPrincipal > 0
    ? Math.min(100, Math.round((totalBorrowedRepaid / summary.totalBorrowedPrincipal) * 100))
    : 0

  const maxMonthlyValue = Math.max(
    1,
    ...buckets.map((b) => Math.max(b.disbursedOrBorrowed, b.repaymentsFlow)),
  )
  const hasChartActivity = buckets.some((b) => b.disbursedOrBorrowed > 0 || b.repaymentsFlow > 0)

  const result = {
    currency,
    hasAgreements: agreements.length > 0,
    totalAgreementsCount: agreements.length,
    lentRemaining: formatCurrency(summary.totalLentRemaining, currency),
    lentRemainingRaw: summary.totalLentRemaining,
    lentPrincipal: formatCurrency(summary.totalLentPrincipal, currency),
    lentCollected: formatCurrency(totalLentCollected, currency),
    lentCollectionPct,
    borrowedRemaining: formatCurrency(summary.totalBorrowedRemaining, currency),
    borrowedRemainingRaw: summary.totalBorrowedRemaining,
    borrowedPrincipal: formatCurrency(summary.totalBorrowedPrincipal, currency),
    borrowedRepaid: formatCurrency(totalBorrowedRepaid, currency),
    borrowedRepaidPct,
    netPosition: `${netRaw < 0 ? '-' : netRaw > 0 ? '+' : ''}${formatCurrency(Math.abs(netRaw), currency)}`,
    netPositionRaw: netRaw,
    receivablesSharePct,
    payablesSharePct,
    receivedThisMonth: formatCurrency(summary.repaymentsReceivedThisMonth, currency),
    repaidThisMonth: formatCurrency(summary.repaymentsMadeThisMonth, currency),
    interestReceived: formatCurrency(summary.interestReceivedTotal, currency),
    interestPaid: formatCurrency(summary.interestPaidTotal, currency),
    penaltiesReceived: formatCurrency(summary.penaltiesReceivedTotal, currency),
    penaltiesPaid: formatCurrency(summary.penaltiesPaidTotal, currency),
    activeCount: summary.activeAgreementsCount,
    settledCount: summary.settledAgreementsCount,
    overdueCount: summary.overdueCount,
    casual: {
      activeCount: summary.casual.activeCount,
      lentRemaining: formatCurrency(summary.casual.lentRemaining, currency),
      borrowedRemaining: formatCurrency(summary.casual.borrowedRemaining, currency),
    },
    formal: {
      activeCount: summary.formal.activeCount,
      lentRemaining: formatCurrency(summary.formal.lentRemaining, currency),
      borrowedRemaining: formatCurrency(summary.formal.borrowedRemaining, currency),
    },
    hasChartActivity,
    monthlySeries: buckets.map((b) => ({
      label: b.label,
      principalPct: Math.round((b.disbursedOrBorrowed / maxMonthlyValue) * 100),
      repaymentPct: Math.round((b.repaymentsFlow / maxMonthlyValue) * 100),
      principalFormatted: formatCurrency(b.disbursedOrBorrowed, currency),
      repaymentFormatted: formatCurrency(b.repaymentsFlow, currency),
      receivedFormatted: formatCurrency(b.repaymentsReceived, currency),
      madeFormatted: formatCurrency(b.repaymentsMade, currency),
    })),
  }

  lendingAnalyticsCache = {
    agreements,
    payments,
    currency,
    dayKey,
    result,
  }

  return result
}
