import {
  buildCategoryBreakdownForTransactions,
  findCategory,
  formatCurrency,
  formatShortMonthDay,
  getAccountSummary,
  getCurrentMonthTransactions,
  getCurrentWeekTransactions,
  getPreviousWeekTransactions,
  getRecentTransactions,
} from '../../lib/finance'
import { getCategoryAppearance } from '../../lib/categoryAppearance'
import {
  calculateAgreementBalances,
  calculateLendingSummary,
  formatStatusBadge,
  indexPaymentsByAgreement,
  isCasualAgreement,
} from '../../lib/lendingFinance'
import { DEFAULT_COMIC_AVATAR } from '../../lib/avatars'
import type { Account, LoanAgreement, LoanPayment } from '../../types'
import type { LendingPayloadContext } from '../routeConfig'

function splitGraphemes(text: string): string[] {
  try {
    const Seg = (Intl as any)?.Segmenter
    if (typeof Seg === 'function') {
      return Array.from(new Seg('en', { granularity: 'grapheme' }).segment(text), (s: any) => s.segment)
    }
  } catch { }
  return Array.from(text)
}

/**
 * Extracts the first/calling name from a full name string, preserving any emojis
 * that might prefix or suffix the name (e.g. "Alex 🚀", "🦁 Leo", "Sarah 🌸 Connor").
 */
export function extractFirstName(fullName?: string | null): string {
  if (!fullName) return ''
  const trimmed = fullName.trim()
  if (!trimmed) return ''
  const words = trimmed.split(/\s+/)
  if (words.length === 1) return words[0]

  const isEmoji = (w: string) => {
    try {
      const normalized = splitGraphemes(w).join('')
      return /^[\p{Extended_Pictographic}\p{Emoji_Presentation}\u200d\ufe0f]+$/u.test(normalized)
    } catch {
      return false
    }
  }

  // Handle two-token names where one token is pure emoji (e.g., "Alex 🚀" or "🦁 Leo")
  if (words.length === 2 && (isEmoji(words[0]) || isEmoji(words[1]))) {
    return words.join(' ')
  }

  let result = words[0]
  let nextIdx = 1
  if (isEmoji(result) && words[nextIdx]) {
    result += ' ' + words[nextIdx]
    nextIdx++
  }
  if (words[nextIdx] && isEmoji(words[nextIdx])) {
    result += ' ' + words[nextIdx]
  }
  return result
}

let dashboardCache: {
  account: Account
  agreements: LoanAgreement[]
  payments: LoanPayment[]
  dayKey: string
  basePayload: Record<string, any>
} | null = null

export function buildDashboardPayload(
  account?: Account,
  params?: Record<string, string>,
  lending?: LendingPayloadContext
) {
  if (!account) {
    return {}
  }

  const now = new Date()
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`
  const lendingAgreements = lending?.agreements || []
  const lendingPayments = lending?.payments || []

  const requestedWorkspace = params?.workspace || 'expenses'

  if (
    dashboardCache &&
    dashboardCache.account === account &&
    dashboardCache.agreements === lendingAgreements &&
    dashboardCache.payments === lendingPayments &&
    dashboardCache.dayKey === dayKey
  ) {
    if (dashboardCache.basePayload.preferredWorkspace === requestedWorkspace) {
      return dashboardCache.basePayload
    }
    return {
      ...dashboardCache.basePayload,
      preferredWorkspace: requestedWorkspace,
    }
  }

  const summary = getAccountSummary(account)
  const currency = account.settings.currency || 'KES'
  const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevM = previousMonthDate.getMonth()
  const prevY = previousMonthDate.getFullYear()
  let previousMonthExpense = 0
  for (let i = 0; i < account.transactions.length; i++) {
    const transaction = account.transactions[i]
    if (transaction.type !== 'expense') continue
    const date = new Date(transaction.date)
    if (date.getMonth() === prevM && date.getFullYear() === prevY) {
      previousMonthExpense += transaction.amount
    }
  }
  const expenseDeltaPercent = previousMonthExpense > 0
    ? Math.round(((summary.expenses - previousMonthExpense) / previousMonthExpense) * 100)
    : null

  const recentTransactions = getRecentTransactions(account, 5).map((transaction) => {
    const category = findCategory(account, transaction.categoryId)
    const appearance = getCategoryAppearance({
      name: category?.name,
      icon: category?.icon,
      color: category?.color,
      type: category?.type ?? transaction.type,
    })
    const txDate = new Date(transaction.date)
    const diffDays = Math.floor((now.getTime() - txDate.getTime()) / (24 * 60 * 60 * 1000))
    const dateLabel =
      diffDays === 0 ? 'Today' : diffDays === 1 ? 'Yesterday' : formatShortMonthDay(txDate)

    return {
      id: transaction.id,
      title: transaction.note || category?.name || 'Transaction',
      categoryName: category?.name ?? 'Uncategorized',
      paymentMethod: transaction.paymentMethod || 'MPESA',
      dateLabel,
      fullDate: txDate.toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
      subtitle: `${category?.name ?? 'Uncategorized'} • ${dateLabel}`,
      amount: `${transaction.type === 'expense' ? '-' : '+'}${formatCurrency(transaction.amount, currency)}`,
      rawAmount: transaction.amount,
      kind: transaction.type,
      icon: appearance.icon,
      background: appearance.background,
      foreground: appearance.foreground,
    }
  })

  const currentMonthTransactions = getCurrentMonthTransactions(account)
  const allBreakdown = buildCategoryBreakdownForTransactions(account, currentMonthTransactions)
  const totalBreakdownRaw = allBreakdown.reduce((sum, item) => sum + item.value, 0)
  const breakdown = allBreakdown.slice(0, 3)

  const budgetConfigured = Boolean(account.settings.budgetConfigured)
  const monthlyBudget = Math.max(0, Number(account.settings.monthlyBudget) || 0)
  const hasActiveBudget = budgetConfigured && monthlyBudget > 0
  const rawRemaining = hasActiveBudget ? monthlyBudget - summary.expenses : 0
  const isOverBudget = hasActiveBudget && summary.expenses > monthlyBudget
  const overBudgetAmount = isOverBudget ? summary.expenses - monthlyBudget : 0
  const percentUsed = hasActiveBudget ? Math.round((summary.expenses / monthlyBudget) * 100) : 0
  const budgetStatus: 'unconfigured' | 'healthy' | 'approaching' | 'exceeded' = !hasActiveBudget
    ? 'unconfigured'
    : isOverBudget
      ? 'exceeded'
      : percentUsed >= 75
        ? 'approaching'
        : 'healthy'

  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const monthElapsedPct = Math.round((now.getDate() / Math.max(1, daysInMonth)) * 100)
  const budgetPaceText =
    hasActiveBudget && summary.expenses > 0
      ? isOverBudget
        ? `Exceeded monthly budget by ${formatCurrency(overBudgetAmount, currency)} (${percentUsed}% used).`
        : percentUsed > monthElapsedPct + 12
          ? `Spending pace is ${percentUsed}% of budget (${monthElapsedPct}% through the month).`
          : `${formatCurrency(rawRemaining, currency)} remaining (${percentUsed}% used, ${monthElapsedPct}% through month).`
      : null

  const firstName = extractFirstName(account.settings.fullName)
  const greeting = firstName ? `Welcome, ${firstName}!` : 'Welcome!'

  const hideSettledLoans = account.settings.lending?.hideSettledLoans ?? false
  const paymentsByAgreement = indexPaymentsByAgreement(lendingPayments)
  const lendingSummary = calculateLendingSummary(lendingAgreements, lendingPayments)

  // Single O(A + P) pass computes both mappedAgreements and upcomingRepayments without recalculating balances
  const upcomingWindowEnd = now.getTime() + 7 * 24 * 60 * 60 * 1000
  const upcomingRepayments: Array<{
    id: string
    counterparty: string
    direction: 'lent' | 'borrowed'
    remainingFormatted: string
    dueLabel: string
    isOverdue: boolean
  }> = []

  const mappedAgreements = lendingAgreements
    .map((agreement) => {
      const agrPayments = paymentsByAgreement.get(agreement.id) ?? []
      const balances = calculateAgreementBalances(agreement, agrPayments, now)
      const isSettledRecord = Boolean(agreement.archivedAt) || agreement.status === 'settled' || balances.isSettled
      const badge = formatStatusBadge(balances.derivedStatus)
      const casual = isCasualAgreement(agreement)
      const dueDateObj = agreement.dueDate ? new Date(agreement.dueDate) : null
      const dueFormatted = dueDateObj ? formatShortMonthDay(dueDateObj) : 'No due date'

      if (
        upcomingRepayments.length < 3 &&
        !isSettledRecord &&
        balances.totalRemaining > 0 &&
        dueDateObj &&
        dueDateObj.getTime() <= upcomingWindowEnd
      ) {
        upcomingRepayments.push({
          id: agreement.id,
          counterparty: agreement.counterpartyName,
          direction: agreement.direction,
          remainingFormatted: formatCurrency(balances.totalRemaining, currency),
          dueLabel: dueFormatted,
          isOverdue: balances.isOverdue,
        })
      }

      return {
        id: agreement.id,
        reference: agreement.agreementReference,
        direction: agreement.direction,
        agreementCategory: casual ? 'casual' : 'formal',
        relationship: agreement.relationship || (casual ? 'Friend' : null),
        counterparty: agreement.counterpartyName,
        remainingFormatted: formatCurrency(balances.totalRemaining, currency),
        dueDateFormatted: dueFormatted,
        isSettled: isSettledRecord,
        statusLabel: badge.label,
        statusBg: badge.bg,
        statusText: badge.text,
      }
    })
    .sort((a, b) => Number(a.isSettled) - Number(b.isSettled))

  const recentAgreements = (hideSettledLoans
    ? mappedAgreements.filter((a) => !a.isSettled)
    : mappedAgreements
  ).slice(0, 5)

  // Ethical real-data-only financial overview (zero fabricated activity or manipulative prompts)
  const thisWeekTx = getCurrentWeekTransactions(account, now)
  const prevWeekTx = getPreviousWeekTransactions(account, now)
  const thisWeekSpend = thisWeekTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const prevWeekSpend = prevWeekTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const weeklyDeltaPercent = prevWeekSpend > 0
    ? Math.round(((thisWeekSpend - prevWeekSpend) / prevWeekSpend) * 100)
    : null

  const topCat = breakdown[0]

  const savingsGoal = Math.max(0, Number(account.settings.savingsGoal) || 0)
  const netSavedThisMonth = Math.max(0, summary.balance)
  const savingsGoalProgress = savingsGoal > 0
    ? {
        goalFormatted: formatCurrency(savingsGoal, currency),
        savedFormatted: formatCurrency(netSavedThisMonth, currency),
        percent: Math.min(100, Math.round((netSavedThisMonth / savingsGoal) * 100)),
        reached: netSavedThisMonth >= savingsGoal,
      }
    : null

  const recentActivityTimestamps = {
    transactionDates: account.transactions.slice(0, 50).map((t) => t.date),
    paymentDates: lendingPayments.slice(0, 30).map((p) => p.createdAt || p.paymentDate),
  }

  const ethicalOverview = {
    thisWeekSpendFormatted: formatCurrency(thisWeekSpend, currency),
    hasWeeklyActivity: thisWeekSpend > 0 || prevWeekSpend > 0,
    budgetPaceText,
    weeklyComparisonText: thisWeekSpend > 0
      ? (weeklyDeltaPercent !== null
          ? (weeklyDeltaPercent === 0
              ? `${formatCurrency(thisWeekSpend, currency)} spent this week — same pace as last week`
              : `${formatCurrency(thisWeekSpend, currency)} spent this week (${Math.abs(weeklyDeltaPercent)}% ${weeklyDeltaPercent > 0 ? 'above' : 'below'} last week)`)
          : `${formatCurrency(thisWeekSpend, currency)} spent so far this week`)
      : null,
    topCategory: topCat && totalBreakdownRaw > 0
      ? {
          name: topCat.name,
          amountFormatted: formatCurrency(topCat.value, currency),
          percent: Math.round((topCat.value / totalBreakdownRaw) * 100),
        }
      : null,
    upcomingRepayments,
    savingsGoalProgress,
    recentActivityTimestamps,
  }

  const basePayload = {
    greeting,
    firstName,
    userName: account.settings.fullName || 'User',
    avatarUrl: account.settings.avatarDataUrl || DEFAULT_COMIC_AVATAR,
    currency,
    lendingEnabled: account.settings.lending?.enabled ?? true,
    preferredWorkspace: params?.workspace || 'expenses',
    summary: {
      balance: formatCurrency(summary.balance, currency),
      income: formatCurrency(summary.income, currency),
      expenses: formatCurrency(summary.expenses, currency),
      budget: hasActiveBudget
        ? formatCurrency(monthlyBudget, currency)
        : formatCurrency(0, currency),
    },
    rawSummary: {
      balance: summary.balance,
      income: summary.income,
      expenses: summary.expenses,
      budget: monthlyBudget,
      budgetConfigured,
    },
    budgetOverview: {
      configured: hasActiveBudget,
      status: budgetStatus,
      spentFormatted: formatCurrency(summary.expenses, currency),
      budgetFormatted: hasActiveBudget ? formatCurrency(monthlyBudget, currency) : 'Not set',
      remainingFormatted: hasActiveBudget
        ? formatCurrency(Math.max(0, rawRemaining), currency)
        : formatCurrency(summary.expenses, currency),
      overBudgetFormatted: formatCurrency(overBudgetAmount, currency),
      rawRemaining,
      overBudgetAmount,
      isOverBudget,
      percentUsed,
      barWidthPercent: Math.min(100, Math.max(0, percentUsed)),
    },
    cashFlow: {
      periodLabel: 'This Month',
      incomeFormatted: formatCurrency(summary.income, currency),
      expensesFormatted: formatCurrency(summary.expenses, currency),
      netFormatted: `${summary.balance > 0 ? '+' : ''}${formatCurrency(summary.balance, currency)}`,
      rawIncome: summary.income,
      rawExpenses: summary.expenses,
      rawNet: summary.balance,
    },
    lendingStats: {
      totalReceivables: formatCurrency(lendingSummary.totalLentRemaining, currency),
      totalReceivablesRaw: lendingSummary.totalLentRemaining,
      totalLentPrincipal: formatCurrency(lendingSummary.totalLentPrincipal, currency),
      totalPayables: formatCurrency(lendingSummary.totalBorrowedRemaining, currency),
      totalPayablesRaw: lendingSummary.totalBorrowedRemaining,
      totalBorrowedPrincipal: formatCurrency(lendingSummary.totalBorrowedPrincipal, currency),
      netLending: formatCurrency(lendingSummary.totalLentRemaining - lendingSummary.totalBorrowedRemaining, currency),
      netLendingRaw: lendingSummary.totalLentRemaining - lendingSummary.totalBorrowedRemaining,
      casualCount: lendingSummary.casual.activeCount,
      formalCount: lendingSummary.formal.activeCount,
      activeAgreementsCount: lendingSummary.activeAgreementsCount,
      overdueCount: lendingSummary.overdueCount,
      hideSettledLoans,
      recentAgreements,
    },
    expenseChange:
      expenseDeltaPercent === null
        ? null
        : {
          direction:
            expenseDeltaPercent > 0 ? 'up' : expenseDeltaPercent < 0 ? 'down' : 'flat',
          label: `${Math.abs(expenseDeltaPercent)}% vs last month`,
        },
    categories: breakdown.map((item) => {
      const category = findCategory(account, item.id)
      const appearance = getCategoryAppearance({
        name: category?.name ?? item.name,
        icon: category?.icon,
        color: category?.color ?? item.color,
        type: category?.type ?? 'expense',
      })

      return {
        name: item.name,
        amount: formatCurrency(item.value, currency),
        rawAmount: item.value,
        txCount: item.txCount,
        icon: appearance.icon,
        color: appearance.color,
        background: appearance.background,
        foreground: appearance.foreground,
        percent: totalBreakdownRaw > 0 ? Math.round((item.value / totalBreakdownRaw) * 100) : 0,
      }
    }),
    availableCategories: (account.categories || []).map((cat) => ({
      id: cat.id,
      name: cat.name,
      type: cat.type,
      icon: cat.icon,
      color: cat.color,
    })),
    recentTransactions,
    ethicalOverview,
  }

  dashboardCache = {
    account,
    agreements: lendingAgreements,
    payments: lendingPayments,
    dayKey,
    basePayload,
  }

  return basePayload
}
