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
  isCasualAgreement,
  toNairobiCalendarDay,
} from '../../lib/lendingFinance'
import { formatCurrency } from '../../lib/finance'

export function buildLendingDashboardPayload(
  account?: Account,
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = [],
  profile?: LendingProfile | null
) {
  const currency = account?.settings.currency || 'KES'
  const hideSettledLoans = account?.settings.lending?.hideSettledLoans ?? false
  const summary = calculateLendingSummary(agreements, payments)

  const mappedAll = agreements
    .map((agreement) => {
      const balances = calculateAgreementBalances(agreement, payments)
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
        dueDateFormatted: agreement.dueDate ? new Date(agreement.dueDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) : 'No due date',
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

  return {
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

  const formattedAgreements = agreements.map((agreement) => {
    const balances = calculateAgreementBalances(agreement, payments)
    const badge = formatStatusBadge(balances.derivedStatus)
    const isCasual = isCasualAgreement(agreement)
    const isSettledRecord = Boolean(agreement.archivedAt) || agreement.status === 'settled' || balances.isSettled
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
      dueDateFormatted: agreement.dueDate ? new Date(agreement.dueDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : 'No due date',
      agreementDateFormatted: new Date(agreement.agreementDate).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
      progress: balances.progressPercent,
      status: balances.derivedStatus,
      isSettled: isSettledRecord,
      isArchived: Boolean(agreement.archivedAt),
      statusLabel: badge.label,
      statusBg: badge.bg,
      statusText: badge.text,
    }
  })

  return {
    currency,
    hideSettledLoans,
    settledCount: formattedAgreements.filter((a) => a.isSettled).length,
    initialDirection,
    initialCategory,
    initialFilter,
    agreements: formattedAgreements,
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
  const summary = calculateLendingSummary(agreements, payments)

  return {
    currency,
    lentRemaining: formatCurrency(summary.totalLentRemaining, currency),
    lentPrincipal: formatCurrency(summary.totalLentPrincipal, currency),
    borrowedRemaining: formatCurrency(summary.totalBorrowedRemaining, currency),
    borrowedPrincipal: formatCurrency(summary.totalBorrowedPrincipal, currency),
    interestReceived: formatCurrency(summary.interestReceivedTotal, currency),
    interestPaid: formatCurrency(summary.interestPaidTotal, currency),
    penaltiesReceived: formatCurrency(summary.penaltiesReceivedTotal, currency),
    penaltiesPaid: formatCurrency(summary.penaltiesPaidTotal, currency),
    activeCount: summary.activeAgreementsCount,
    settledCount: summary.settledAgreementsCount,
    overdueCount: summary.overdueCount,
  }
}
