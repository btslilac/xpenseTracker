import type {
  Account,
  BudgetExpenseClass,
  Category,
  CategoryBudget,
  NotificationSettings,
  Transaction,
  TransactionDraft,
  UserSettings,
} from '../types'
import { getCategoryAppearance } from './categoryAppearance'

const palette = ['#1A237E', '#2E7D32', '#E57373', '#00838F', '#6A1B9A', '#F9A825']

export function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function buildDate(offsetDays: number) {
  const date = new Date()
  date.setDate(date.getDate() + offsetDays)
  return date.toISOString()
}

const currencyFormatterCache = new Map<string, Intl.NumberFormat>()
const dtfShortMonthDay = new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short' })
const dtfShortMonthDayYear = new Intl.DateTimeFormat('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
const dtfLongMonthYear = new Intl.DateTimeFormat('en-KE', { month: 'long', year: 'numeric' })
const dtfShortTime = new Intl.DateTimeFormat('en-KE', { hour: '2-digit', minute: '2-digit' })

export function formatShortMonthDay(date: Date): string {
  return dtfShortMonthDay.format(date)
}

export function formatShortMonthDayYear(date: Date): string {
  return dtfShortMonthDayYear.format(date)
}

export function formatLongMonthYear(date: Date): string {
  return dtfLongMonthYear.format(date)
}

export function formatShortTime(date: Date): string {
  return dtfShortTime.format(date)
}

export function formatCurrency(amount: number, currency = 'KES') {
  try {
    let fmt = currencyFormatterCache.get(currency)
    if (!fmt) {
      fmt = new Intl.NumberFormat('en-KE', {
        style: 'currency',
        currency,
        maximumFractionDigits: 0,
      })
      currencyFormatterCache.set(currency, fmt)
    }
    return fmt.format(amount)
  } catch {
    return `${currency} ${Math.round(amount)}`
  }
}

export function createDefaultCategories(): Category[] {
  const cats: Array<Omit<Category, 'id'>> = [
    { name: 'Food & Dining', icon: 'expense.food.restaurants', color: '#E65100', type: 'expense', order: 0 },
    { name: 'Transport', icon: 'expense.transport.taxi', color: '#1565C0', type: 'expense', order: 1 },
    { name: 'Shopping', icon: 'expense.lifestyle.shopping', color: '#6A1B9A', type: 'expense', order: 2 },
    { name: 'Utilities', icon: 'expense.bills.other', color: '#1A237E', type: 'expense', order: 3 },
    { name: 'Health', icon: 'expense.health.hospital', color: '#C62828', type: 'expense', order: 4 },
    { name: 'Entertainment', icon: 'expense.lifestyle.movies', color: '#8E24AA', type: 'expense', order: 5 },
    { name: 'Salary', icon: 'income.employment.salary', color: '#2E7D32', type: 'income', order: 6 },
  ]

  return cats.map((c) => ({
    ...c,
    id: createId(),
  })) as Category[]
}

function findCategoryId(categories: Category[], name: string) {
  return categories.find((category) => category.name === name)?.id ?? categories[0]?.id ?? ''
}

export function createStarterTransactions(_categories: Category[]): Transaction[] {
  return [] // Start with zero transactions as requested
}

export function createSettings(fullName: string, email: string): UserSettings {
  const notifications: NotificationSettings = {
    billReminders: true,
    weeklyDigest: true,
    unusualSpendAlerts: true,
  }

  return {
    fullName,
    email,
    avatarDataUrl: '',
    currency: 'KES',
    monthlyBudget: 0,
    budgetConfigured: false,
    monthlyIncomeGoal: 0,
    savingsGoal: 0,
    phoneNumber: '',
    dob: '',
    notifications,
    biometricLock: false,
  }
}

export function createAccount(fullName: string, email: string): Account {
  const categories = createDefaultCategories()
  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    settings: createSettings(fullName, email),
    categories,
    transactions: createStarterTransactions(categories),
  }
}

export function createInitialAccountData(fullName: string, email: string) {
  const account = createAccount(fullName, email)
  return {
    createdAt: account.createdAt,
    settings: account.settings,
    categories: account.categories,
    transactions: account.transactions,
  }
}

export function getCurrentMonthTransactions(account: Account, referenceDate = new Date()) {
  return getTransactionsInRange(account, startOfMonth(referenceDate), endOfMonth(referenceDate))
}

function startOfDay(date: Date) {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function startOfWeek(date: Date, weekStartDay: 'monday' | 'sunday' = 'monday') {
  const copy = startOfDay(date)
  const day = copy.getDay()
  const diff = weekStartDay === 'sunday' ? -day : (day === 0 ? -6 : 1 - day)
  copy.setDate(copy.getDate() + diff)
  return copy
}

// All end* helpers return the EXCLUSIVE end: the first instant of the next period.
function endOfWeek(date: Date, weekStartDay: 'monday' | 'sunday' = 'monday') {
  const copy = startOfWeek(date, weekStartDay)
  copy.setDate(copy.getDate() + 7)
  return copy
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1)
}

function daysInMonthOf(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}

function startOfYear(date: Date) {
  return new Date(date.getFullYear(), 0, 1)
}

function endOfYear(date: Date) {
  return new Date(date.getFullYear() + 1, 0, 1)
}

/** Start-inclusive, end-exclusive: a transaction at exactly `end` belongs to the next period. */
function getTransactionsInRange(account: Account, start: Date, end: Date) {
  const startTime = start.getTime()
  const endTime = end.getTime()
  return account.transactions.filter((transaction) => {
    const time = new Date(transaction.date).getTime()
    return time >= startTime && time < endTime
  })
}

export type ReportPeriodKind = 'weekly' | 'monthly' | 'yearly'

/** Period bounds in the device's local timezone. Respects configured weekStartDay (default Monday). End is exclusive. */
export function getPeriodRange(
  kind: ReportPeriodKind,
  anchor: Date,
  weekStartDay: 'monday' | 'sunday' = 'monday'
) {
  if (kind === 'weekly') return { start: startOfWeek(anchor, weekStartDay), end: endOfWeek(anchor, weekStartDay) }
  if (kind === 'monthly') return { start: startOfMonth(anchor), end: endOfMonth(anchor) }
  return { start: startOfYear(anchor), end: endOfYear(anchor) }
}

/** Move an anchor by whole periods (calendar-aware: leap years and year transitions are handled by Date). */
export function shiftPeriodAnchor(
  kind: ReportPeriodKind,
  anchor: Date,
  delta: number,
  weekStartDay: 'monday' | 'sunday' = 'monday'
) {
  if (kind === 'weekly') {
    const copy = startOfWeek(anchor, weekStartDay)
    copy.setDate(copy.getDate() + delta * 7)
    return copy
  }
  if (kind === 'monthly') return new Date(anchor.getFullYear(), anchor.getMonth() + delta, 1)
  return new Date(anchor.getFullYear() + delta, 0, 1)
}

export function isSamePeriod(
  kind: ReportPeriodKind,
  a: Date,
  b: Date,
  weekStartDay: 'monday' | 'sunday' = 'monday'
) {
  return getPeriodRange(kind, a, weekStartDay).start.getTime() === getPeriodRange(kind, b, weekStartDay).start.getTime()
}

export function getTransactionsForPeriod(account: Account, kind: ReportPeriodKind, anchor: Date) {
  const weekStart = account.settings.weekStartDay || 'monday'
  const { start, end } = getPeriodRange(kind, anchor, weekStart)
  return getTransactionsInRange(account, start, end)
}

export function getDaysInMonth(date: Date) {
  return daysInMonthOf(date)
}

export function getCurrentWeekTransactions(account: Account, referenceDate = new Date()) {
  const weekStart = account.settings.weekStartDay || 'monday'
  return getTransactionsInRange(account, startOfWeek(referenceDate, weekStart), endOfWeek(referenceDate, weekStart))
}

export function getPreviousWeekTransactions(account: Account, referenceDate = new Date()) {
  const weekStart = account.settings.weekStartDay || 'monday'
  const reference = startOfWeek(referenceDate, weekStart)
  reference.setDate(reference.getDate() - 7)
  return getTransactionsInRange(account, startOfWeek(reference, weekStart), endOfWeek(reference, weekStart))
}

export function getPreviousMonthTransactions(account: Account, referenceDate = new Date()) {
  const reference = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - 1, 1)
  return getTransactionsInRange(account, startOfMonth(reference), endOfMonth(reference))
}

export function getCurrentYearTransactions(account: Account, referenceDate = new Date()) {
  return getTransactionsInRange(account, startOfYear(referenceDate), endOfYear(referenceDate))
}

export function getPreviousYearTransactions(account: Account, referenceDate = new Date()) {
  const reference = new Date(referenceDate.getFullYear() - 1, 0, 1)
  return getTransactionsInRange(account, startOfYear(reference), endOfYear(reference))
}

export function getSummaryForTransactions(account: Account, transactions: Transaction[]) {
  const income = transactions
    .filter((transaction) => transaction.type === 'income')
    .reduce((sum, transaction) => sum + transaction.amount, 0)
  const expenses = transactions
    .filter((transaction) => transaction.type === 'expense')
    .reduce((sum, transaction) => sum + transaction.amount, 0)

  const balance = income - expenses
  const savingsRate = income > 0 ? (balance / income) * 100 : 0
  const budgetUsed = account.settings.budgetConfigured && account.settings.monthlyBudget > 0
    ? (expenses / account.settings.monthlyBudget) * 100
    : 0

  return {
    income,
    expenses,
    balance,
    savingsRate,
    budgetUsed,
  }
}

export function getAccountSummary(account: Account) {
  return getSummaryForTransactions(account, getCurrentMonthTransactions(account))
}

export function buildMonthlyTrend(account: Account) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date()
    date.setMonth(date.getMonth() - (5 - index))
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleString('en-KE', { month: 'short' }),
      income: 0,
      expenses: 0,
    }
  })

  for (const transaction of account.transactions) {
    const date = new Date(transaction.date)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    const target = months.find((month) => month.key === key)
    if (!target) {
      continue
    }
    if (transaction.type === 'income') {
      target.income += transaction.amount
    } else {
      target.expenses += transaction.amount
    }
  }

  return months
}

export function buildCurrentWeekTrend(account: Account, referenceDate = new Date()) {
  const weekStart = account.settings.weekStartDay || 'monday'
  const start = startOfWeek(referenceDate, weekStart)
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return {
      key: startOfDay(date).getTime(),
      label: date.toLocaleDateString('en-KE', { weekday: 'short' }),
      detailLabel: date.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' }),
      income: 0,
      expenses: 0,
    }
  })

  for (const transaction of getCurrentWeekTransactions(account, referenceDate)) {
    const dayKey = startOfDay(new Date(transaction.date)).getTime()
    const target = days.find((day) => day.key === dayKey)
    if (!target) {
      continue
    }
    if (transaction.type === 'income') {
      target.income += transaction.amount
    } else {
      target.expenses += transaction.amount
    }
  }

  return days
}

export function buildCurrentMonthTrend(account: Account, referenceDate = new Date()) {
  const monthStart = startOfMonth(referenceDate)
  const daysInMonth = daysInMonthOf(referenceDate)
  const totalWeeks = Math.ceil(daysInMonth / 7)
  const weeks = Array.from({ length: totalWeeks }, (_, index) => {
    const startDate = new Date(monthStart)
    startDate.setDate(index * 7 + 1)
    const endDate = new Date(startDate)
    endDate.setDate(Math.min(startDate.getDate() + 6, daysInMonth))

    return {
      key: index,
      label: `W${index + 1}`,
      detailLabel: `${startDate.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })} to ${endDate.toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}`,
      income: 0,
      expenses: 0,
    }
  })

  for (const transaction of getCurrentMonthTransactions(account, referenceDate)) {
    const date = new Date(transaction.date)
    if (date.getFullYear() !== monthStart.getFullYear() || date.getMonth() !== monthStart.getMonth()) {
      continue
    }
    const weekIndex = Math.floor((date.getDate() - 1) / 7)
    const target = weeks[weekIndex]
    if (!target) {
      continue
    }
    if (transaction.type === 'income') {
      target.income += transaction.amount
    } else {
      target.expenses += transaction.amount
    }
  }

  return weeks
}

export function buildCurrentMonthDailyTrend(account: Account, referenceDate = new Date()) {
  const monthStart = startOfMonth(referenceDate)
  const daysInMonth = daysInMonthOf(referenceDate)
  const days = Array.from({ length: daysInMonth }, (_, index) => ({
    key: index + 1,
    label: `${index + 1}`,
    detailLabel: new Date(monthStart.getFullYear(), monthStart.getMonth(), index + 1).toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    income: 0,
    expenses: 0,
  }))

  for (const transaction of account.transactions) {
    const date = new Date(transaction.date)
    if (date.getFullYear() !== monthStart.getFullYear() || date.getMonth() !== monthStart.getMonth()) {
      continue
    }
    const dayIndex = date.getDate() - 1
    const target = days[dayIndex]
    if (!target) {
      continue
    }
    if (transaction.type === 'income') {
      target.income += transaction.amount
    } else {
      target.expenses += transaction.amount
    }
  }

  return days
}

export function buildCurrentYearTrend(account: Account, referenceDate = new Date()) {
  const targetYear = referenceDate.getFullYear()
  const months = Array.from({ length: 12 }, (_, monthIndex) => {
    const date = new Date(targetYear, monthIndex, 1)
    return {
      key: monthIndex,
      label: date.toLocaleString('en-KE', { month: 'short' }),
      detailLabel: date.toLocaleString('en-KE', { month: 'long', year: 'numeric' }),
      income: 0,
      expenses: 0,
    }
  })

  for (const transaction of getCurrentYearTransactions(account, referenceDate)) {
    const date = new Date(transaction.date)
    if (date.getFullYear() !== targetYear) {
      continue
    }
    const target = months[date.getMonth()]
    if (!target) {
      continue
    }
    if (transaction.type === 'income') {
      target.income += transaction.amount
    } else {
      target.expenses += transaction.amount
    }
  }

  return months
}

export function buildCategoryBreakdown(account: Account) {
  return buildCategoryBreakdownForTransactions(account, account.transactions)
}

export function buildCategoryBreakdownForTransactions(account: Account, transactions: Transaction[]) {
  const expenseTransactions = transactions.filter((transaction) => transaction.type === 'expense')
  const expenseCategories = account.categories.filter((category) => category.type === 'expense')
  const knownIds = new Set(expenseCategories.map((category) => category.id))

  const items = expenseCategories
    .map((category) => {
      const matching = expenseTransactions.filter((transaction) => transaction.categoryId === category.id)
      const value = matching.reduce((sum, transaction) => sum + transaction.amount, 0)
      return {
        id: category.id,
        name: category.name,
        value,
        color: category.color,
        txCount: matching.length,
      }
    })
    .filter((item) => item.value > 0)

  const orphanExpenses = expenseTransactions.filter((transaction) => !knownIds.has(transaction.categoryId))
  if (orphanExpenses.length > 0) {
    const orphanTotal = orphanExpenses.reduce((sum, transaction) => sum + transaction.amount, 0)
    if (orphanTotal > 0) {
      items.push({
        id: 'uncategorized',
        name: 'Other / Uncategorized',
        value: orphanTotal,
        color: '#64748B',
        txCount: orphanExpenses.length,
      })
    }
  }

  return items.sort((left, right) => {
    // Sort by value descending, then by name
    if (right.value !== left.value) {
      return right.value - left.value
    }
    return left.name.localeCompare(right.name)
  })
}

export function getRecentTransactions(account: Account, count = 5) {
  return [...account.transactions]
    .sort((left, right) => +new Date(right.date) - +new Date(left.date))
    .slice(0, count)
}

export function getInsights(account: Account) {
  const summary = getAccountSummary(account)
  const breakdown = buildCategoryBreakdown(account)
  const insights: string[] = []

  if (account.settings.budgetConfigured && summary.expenses > account.settings.monthlyBudget) {
    insights.push('You are over your monthly budget. A quick trim in discretionary categories would help reset the month.')
  } else if (account.settings.budgetConfigured && summary.budgetUsed > 75) {
    insights.push('You have used more than three quarters of your monthly budget. Keep the next few days lighter to stay in control.')
  }

  if (breakdown[0]) {
    insights.push(`${breakdown[0].name} is your biggest spending bucket right now. Review the last few transactions there for quick wins.`)
  }

  if (summary.balance > 0) {
    const remaining = Math.max(account.settings.savingsGoal - summary.balance, 0)
    if (remaining === 0) {
      insights.push('You have already crossed your savings target for the month. Great time to move the surplus into a separate goal bucket.')
    } else {
      insights.push(`${formatCurrency(remaining, account.settings.currency)} more in net savings gets you to your target.`)
    }
  }

  if (insights.length === 0) {
    if (account.transactions.length === 0) {
      if (account.categories.length === 0) {
        insights.push('Create your first category to start tracking your daily expenses and income.')
      } else {
        insights.push('Add your first transaction to start building your personal spending history.')
      }
    } else {
      insights.push('Your cash flow looks steady. Keep logging transactions consistently to unlock sharper spending signals.')
    }
  }

  return insights
}

export function getCategoryUsage(account: Account, categoryId: string) {
  const matching = account.transactions.filter((transaction) => transaction.categoryId === categoryId)
  return {
    count: matching.length,
    total: matching.reduce((sum, transaction) => sum + transaction.amount, 0),
  }
}

export function findCategory(account: Account, categoryId: string) {
  return account.categories.find((category) => category.id === categoryId)
}

export function createEmptyTransaction(categoryId: string): TransactionDraft {
  return {
    amount: 0,
    categoryId,
    note: '',
    date: new Date().toISOString(),
    type: 'expense',
    paymentMethod: 'UPI',
    recurring: false,
  }
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function pickAccent(index: number) {
  return palette[index % palette.length]
}

// ---------------------------------------------------------------------------
// Advanced Budget Cycle, Rollover, Safe-to-Spend, Alerts & Smart Suggestions
// ---------------------------------------------------------------------------

export const DEFAULT_BUDGET_ALERT_THRESHOLDS = [75, 90, 100] as const

export function normalizeBudgetCycleStartDay(day?: number): number {
  const n = Math.floor(Number(day) || 1)
  if (!Number.isFinite(n) || n < 1) return 1
  if (n > 28) return 28
  return n
}

export function normalizeBudgetAlertThresholds(thresholds?: number[]): number[] {
  if (!Array.isArray(thresholds)) return [...DEFAULT_BUDGET_ALERT_THRESHOLDS]
  const valid = Array.from(
    new Set(
      thresholds
        .map((v) => Math.round(Number(v)))
        .filter((v) => Number.isFinite(v) && v >= 25 && v <= 150)
    )
  ).sort((a, b) => a - b)
  return valid
}

export type BudgetCycleRange = {
  start: Date
  end: Date
  prevStart: Date
  prevEnd: Date
  cycleStartDay: number
  daysInCycle: number
  daysElapsed: number
  daysRemaining: number
  label: string
}

/**
 * Computes the active budget cycle bounds (start-inclusive, end-exclusive) in local time,
 * supporting payday-aligned start days (1..28).
 */
export function getBudgetCycleRange(referenceDate = new Date(), cycleStartDay = 1): BudgetCycleRange {
  const startDay = normalizeBudgetCycleStartDay(cycleStartDay)
  const year = referenceDate.getFullYear()
  const month = referenceDate.getMonth()
  const day = referenceDate.getDate()

  let start: Date
  let end: Date
  let prevStart: Date
  let prevEnd: Date

  if (day >= startDay) {
    start = new Date(year, month, startDay, 0, 0, 0, 0)
    end = new Date(year, month + 1, startDay, 0, 0, 0, 0)
    prevStart = new Date(year, month - 1, startDay, 0, 0, 0, 0)
    prevEnd = new Date(year, month, startDay, 0, 0, 0, 0)
  } else {
    start = new Date(year, month - 1, startDay, 0, 0, 0, 0)
    end = new Date(year, month, startDay, 0, 0, 0, 0)
    prevStart = new Date(year, month - 2, startDay, 0, 0, 0, 0)
    prevEnd = new Date(year, month - 1, startDay, 0, 0, 0, 0)
  }

  const MS_PER_DAY = 86_400_000
  const todayStart = new Date(year, month, day, 0, 0, 0, 0)
  const daysInCycle = Math.max(1, Math.round((end.getTime() - start.getTime()) / MS_PER_DAY))
  const daysElapsed = Math.max(1, Math.min(daysInCycle, Math.round((todayStart.getTime() - start.getTime()) / MS_PER_DAY) + 1))
  const daysRemaining = Math.max(1, Math.round((end.getTime() - todayStart.getTime()) / MS_PER_DAY))

  let label: string
  if (startDay === 1) {
    label = start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  } else {
    const inclusiveEnd = new Date(end.getTime() - MS_PER_DAY)
    const fmt = (d: Date) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
    label = `${fmt(start)} – ${fmt(inclusiveEnd)}`
  }

  return {
    start,
    end,
    prevStart,
    prevEnd,
    cycleStartDay: startDay,
    daysInCycle,
    daysElapsed,
    daysRemaining,
    label,
  }
}

export type BudgetMetrics = {
  cycle: BudgetCycleRange
  monthlyBudget: number
  effectiveMonthlyBudget: number
  overallRolloverCarryover: number
  currentCycleSpent: number
  previousCycleSpent: number
  spentByCategory: Record<string, number>
  previousSpentByCategory: Record<string, number>
  categoryRolloverByCategory: Record<string, number>
  fixedBudgetTotal: number
  fixedSpentTotal: number
  flexibleBudgetPool: number
  flexibleSpentTotal: number
  flexibleRemaining: number
  safeToSpendToday: number
  alertThresholds: number[]
  crossedThresholds: number[]
}

export function computeBudgetMetrics(account: Account, referenceDate = new Date()): BudgetMetrics {
  const cycleStartDay = normalizeBudgetCycleStartDay(account.settings.budgetCycleStartDay)
  const cycle = getBudgetCycleRange(referenceDate, cycleStartDay)
  const monthlyBudget = account.settings.budgetConfigured ? Math.max(0, Number(account.settings.monthlyBudget) || 0) : 0
  const rolloverEnabled = Boolean(account.settings.budgetRolloverEnabled)
  const alertThresholds = normalizeBudgetAlertThresholds(account.settings.budgetAlertThresholds)
  const categoryBudgets = account.settings.categoryBudgets || []

  const currentTxs = getTransactionsInRange(account, cycle.start, cycle.end)
  const prevTxs = getTransactionsInRange(account, cycle.prevStart, cycle.prevEnd)

  let currentCycleSpent = 0
  const spentByCategory: Record<string, number> = {}
  for (const tx of currentTxs) {
    if (tx.type === 'expense') {
      const amt = Number(tx.amount) || 0
      currentCycleSpent += amt
      if (tx.categoryId) {
        spentByCategory[tx.categoryId] = (spentByCategory[tx.categoryId] || 0) + amt
      }
    }
  }

  let previousCycleSpent = 0
  const previousSpentByCategory: Record<string, number> = {}
  for (const tx of prevTxs) {
    if (tx.type === 'expense') {
      const amt = Number(tx.amount) || 0
      previousCycleSpent += amt
      if (tx.categoryId) {
        previousSpentByCategory[tx.categoryId] = (previousSpentByCategory[tx.categoryId] || 0) + amt
      }
    }
  }

  // Only carry over from a previous cycle if the account existed before prevEnd or had previous-cycle expenses
  const createdMs = account.createdAt ? new Date(account.createdAt).getTime() : NaN
  const hadPreviousCycle = previousCycleSpent > 0 || (Number.isFinite(createdMs) && createdMs < cycle.prevEnd.getTime())

  const overallRolloverCarryover =
    rolloverEnabled && monthlyBudget > 0 && hadPreviousCycle
      ? Math.max(0, Math.round(monthlyBudget - previousCycleSpent))
      : 0

  const effectiveMonthlyBudget = monthlyBudget + overallRolloverCarryover

  const categoryRolloverByCategory: Record<string, number> = {}
  let fixedBudgetTotal = 0
  let fixedSpentTotal = 0

  for (const cb of categoryBudgets) {
    const baseAmt = Math.max(0, Number(cb.amount) || 0)
    const catRolloverOn = cb.rollover !== undefined ? Boolean(cb.rollover) : rolloverEnabled
    const prevCatSpent = previousSpentByCategory[cb.categoryId] || 0
    const carryover = catRolloverOn && baseAmt > 0 && hadPreviousCycle
      ? Math.max(0, Math.round(baseAmt - prevCatSpent))
      : 0
    categoryRolloverByCategory[cb.categoryId] = carryover

    if (cb.expenseClass === 'fixed') {
      fixedBudgetTotal += baseAmt + carryover
      fixedSpentTotal += spentByCategory[cb.categoryId] || 0
    }
  }

  const flexibleSpentTotal = Math.max(0, currentCycleSpent - fixedSpentTotal)
  const flexibleBudgetPool = Math.max(0, effectiveMonthlyBudget - fixedBudgetTotal)
  const flexibleRemaining = Math.max(0, flexibleBudgetPool - flexibleSpentTotal)
  const safeToSpendToday = effectiveMonthlyBudget > 0 ? Math.floor(flexibleRemaining / cycle.daysRemaining) : 0

  const usagePct = effectiveMonthlyBudget > 0 ? (currentCycleSpent / effectiveMonthlyBudget) * 100 : 0
  const crossedThresholds = effectiveMonthlyBudget > 0
    ? alertThresholds.filter((t) => usagePct >= t)
    : []

  return {
    cycle,
    monthlyBudget,
    effectiveMonthlyBudget,
    overallRolloverCarryover,
    currentCycleSpent,
    previousCycleSpent,
    spentByCategory,
    previousSpentByCategory,
    categoryRolloverByCategory,
    fixedBudgetTotal,
    fixedSpentTotal,
    flexibleBudgetPool,
    flexibleSpentTotal,
    flexibleRemaining,
    safeToSpendToday,
    alertThresholds,
    crossedThresholds,
  }
}

/**
 * Returns the highest configured alert threshold newly crossed by a single expense,
 * or null if no threshold was newly crossed.
 */
export function checkCrossedBudgetAlertThreshold(
  spentBefore: number,
  spentAfter: number,
  effectiveBudget: number,
  thresholds?: number[]
): number | null {
  if (effectiveBudget <= 0 || spentAfter <= spentBefore) return null
  const normalized = normalizeBudgetAlertThresholds(thresholds)
  if (normalized.length === 0) return null
  const pctBefore = (spentBefore / effectiveBudget) * 100
  const pctAfter = (spentAfter / effectiveBudget) * 100
  let highest: number | null = null
  for (const t of normalized) {
    if (pctBefore < t && pctAfter >= t) {
      highest = t
    }
  }
  return highest
}

const FIXED_CATEGORY_KEYWORDS = ['rent', 'utilit', 'bill', 'housing', 'mortgage', 'school', 'tuition', 'insurance', 'loan', 'internet', 'water', 'electric']
const NEEDS_CATEGORY_KEYWORDS = [...FIXED_CATEGORY_KEYWORDS, 'food', 'grocer', 'transport', 'fuel', 'commute', 'health', 'medical', 'pharmacy']

export function inferCategoryExpenseClass(categoryName: string): BudgetExpenseClass {
  const lower = String(categoryName || '').toLowerCase()
  return FIXED_CATEGORY_KEYWORDS.some((kw) => lower.includes(kw)) ? 'fixed' : 'flexible'
}

export type SmartBudgetSuggestion = {
  monthlyBudget: number
  categoryBudgets: CategoryBudget[]
  meta: string
}

export function computeSmartBudgetSuggestions(
  account: Account,
  referenceDate = new Date()
): {
  threeMonthAvg: SmartBudgetSuggestion | null
  fiftyThirtyTwenty: SmartBudgetSuggestion
} {
  const expenseCategories = (account.categories || []).filter((c) => c.type === 'expense')
  const round100 = (n: number) => Math.max(100, Math.round(n / 100) * 100)

  // 1. Last 3 completed calendar months average
  const monthBuckets: Array<{ total: number; byCat: Record<string, number> }> = []
  for (let i = 1; i <= 3; i++) {
    const anchor = new Date(referenceDate.getFullYear(), referenceDate.getMonth() - i, 1)
    const txs = getTransactionsInRange(account, startOfMonth(anchor), endOfMonth(anchor))
    let total = 0
    const byCat: Record<string, number> = {}
    for (const tx of txs) {
      if (tx.type === 'expense') {
        const amt = Number(tx.amount) || 0
        total += amt
        if (tx.categoryId) byCat[tx.categoryId] = (byCat[tx.categoryId] || 0) + amt
      }
    }
    if (total > 0) monthBuckets.push({ total, byCat })
  }

  // Fallback: if no completed prior months have data, check current month
  if (monthBuckets.length === 0) {
    const currentTxs = getTransactionsInRange(account, startOfMonth(referenceDate), endOfMonth(referenceDate))
    let total = 0
    const byCat: Record<string, number> = {}
    for (const tx of currentTxs) {
      if (tx.type === 'expense') {
        const amt = Number(tx.amount) || 0
        total += amt
        if (tx.categoryId) byCat[tx.categoryId] = (byCat[tx.categoryId] || 0) + amt
      }
    }
    if (total > 0) monthBuckets.push({ total, byCat })
  }

  let threeMonthAvg: SmartBudgetSuggestion | null = null
  if (monthBuckets.length > 0) {
    const divisor = monthBuckets.length
    const avgTotal = round100(monthBuckets.reduce((s, b) => s + b.total, 0) / divisor)
    const catTotals: Record<string, number> = {}
    for (const b of monthBuckets) {
      for (const [cid, amt] of Object.entries(b.byCat)) {
        catTotals[cid] = (catTotals[cid] || 0) + amt
      }
    }
    const existingByCat = new Map((account.settings.categoryBudgets || []).map((cb) => [cb.categoryId, cb]))
    const catSuggestions: CategoryBudget[] = Object.entries(catTotals)
      .filter(([cid]) => expenseCategories.some((c) => c.id === cid))
      .map(([cid, sum]) => {
        const cat = expenseCategories.find((c) => c.id === cid)
        const existing = existingByCat.get(cid)
        return {
          categoryId: cid,
          amount: round100(sum / divisor),
          expenseClass: existing?.expenseClass || inferCategoryExpenseClass(cat?.name || ''),
          rollover: existing?.rollover,
        }
      })
      .sort((a, b) => b.amount - a.amount)

    threeMonthAvg = {
      monthlyBudget: avgTotal,
      categoryBudgets: catSuggestions,
      meta: divisor === 1 ? 'Based on 1 active month of spending' : `Based on ${divisor}-month spending average`,
    }
  }

  // 2. 50/30/20 Split
  const incomeGoal = Number(account.settings.monthlyIncomeGoal) || 0
  const currentCap = account.settings.budgetConfigured ? Number(account.settings.monthlyBudget) || 0 : 0
  const usingIncome = incomeGoal > 0
  const base = usingIncome ? incomeGoal : (currentCap > 0 ? currentCap : 50000)
  // 50% needs + 30% wants = 80% spendable when derived from income goal; 20% reserved for savings
  const needsPool = usingIncome ? Math.round(base * 0.5) : Math.round(base * 0.625)
  const wantsPool = usingIncome ? Math.round(base * 0.3) : Math.round(base * 0.375)
  const suggestedMonthlyBudget = round100(needsPool + wantsPool)

  const needsCats = expenseCategories.filter((c) =>
    NEEDS_CATEGORY_KEYWORDS.some((kw) => c.name.toLowerCase().includes(kw))
  )
  const wantsCats = expenseCategories.filter((c) => !needsCats.some((n) => n.id === c.id))

  const splitCats: CategoryBudget[] = []
  if (needsCats.length > 0 && wantsCats.length > 0) {
    const perNeed = round100(needsPool / needsCats.length)
    const perWant = round100(wantsPool / wantsCats.length)
    for (const c of needsCats) {
      splitCats.push({ categoryId: c.id, amount: perNeed, expenseClass: inferCategoryExpenseClass(c.name) })
    }
    for (const c of wantsCats) {
      splitCats.push({ categoryId: c.id, amount: perWant, expenseClass: 'flexible' })
    }
  } else if (expenseCategories.length > 0) {
    const perCat = round100(suggestedMonthlyBudget / expenseCategories.length)
    for (const c of expenseCategories) {
      splitCats.push({ categoryId: c.id, amount: perCat, expenseClass: inferCategoryExpenseClass(c.name) })
    }
  }

  const fiftyThirtyTwenty: SmartBudgetSuggestion = {
    monthlyBudget: suggestedMonthlyBudget,
    categoryBudgets: splitCats,
    meta: usingIncome
      ? `50% needs · 30% wants · 20% savings from ${formatCurrency(incomeGoal, account.settings.currency || 'KES')} income goal`
      : `62.5% needs · 37.5% wants split across ${expenseCategories.length} categories`,
  }

  return { threeMonthAvg, fiftyThirtyTwenty }
}
