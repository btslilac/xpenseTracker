import type { Account } from '../../types'
import { APP_BUILD_NUMBER, APP_VERSION } from '../../lib/appVersion'
import { computeBudgetMetrics, computeSmartBudgetSuggestions } from '../../lib/finance'

export function buildProfilePayload(account?: Account, params?: Record<string, string>) {
  if (!account) {
    return {}
  }

  let authProviders: string[] = []
  try {
    if (params?._authProvidersJson) {
      const parsed = JSON.parse(params._authProvidersJson)
      if (Array.isArray(parsed)) authProviders = parsed.map(String)
    }
  } catch {
    authProviders = []
  }

  const appearance = account.settings.appearance
  return {
    createdAt: account.createdAt || '',
    fullName: account.settings.fullName,
    email: account.settings.email,
    phoneNumber: account.settings.phoneNumber || '',
    dob: account.settings.dob || '',
    lendingEnabled: Boolean(account.settings.lending?.enabled),
    hideSettledLoans: Boolean(account.settings.lending?.hideSettledLoans),
    smsTransactionDetection: Boolean(account.settings.smsTransactionDetection),
    biometricLock: Boolean(account.settings.biometricLock),
    biometricMethod: account.settings.biometricMethod || 'auto',
    supportedBiometrics: (() => {
      try {
        return params?._supportedBiometricsJson ? JSON.parse(params._supportedBiometricsJson) : []
      } catch {
        return []
      }
    })(),
    currency: account.settings.currency || 'KES',
    weekStartDay: account.settings.weekStartDay || 'monday',
    defaultPaymentMethod: account.settings.defaultPaymentMethod || 'MPESA',
    mpesaNumber: account.settings.mpesaNumber || '',
    monthlyIncomeGoal: Number(account.settings.monthlyIncomeGoal) || 0,
    savingsGoal: Number(account.settings.savingsGoal) || 0,
    emergencyContact: {
      name: account.settings.emergencyContact?.name || '',
      phone: account.settings.emergencyContact?.phone || '',
      relationship: account.settings.emergencyContact?.relationship || '',
    },
    authProviders,
    lastSignInAt: params?._lastSignInAt || '',
    appearanceStyle: appearance?.style === 'material' || appearance?.style === 'material-expressive' ? 'Material 3 Expressive' : 'Liquid Glass',
    appearanceScheme: appearance?.colorScheme || 'system',
    appearanceTheme: appearance?.colorTheme || 'concept',
    appearancePureBlack: Boolean(appearance?.pureBlack),
    appVersion: APP_VERSION,
    buildNumber: APP_BUILD_NUMBER,
  }
}

export function buildBudgetPayload(account?: Account) {
  if (!account) {
    return {}
  }

  const now = new Date()
  const metrics = computeBudgetMetrics(account, now)
  const suggestions = computeSmartBudgetSuggestions(account, now)

  // Include recent 95 days of expenses so changing Cycle Start Day or Rollover
  // recalculates spent, carryover, and Safe-to-Spend live without a round-trip.
  const cutoffMs = now.getTime() - 95 * 86_400_000
  const recentExpenses = (account.transactions || [])
    .filter((tx) => tx.type === 'expense' && new Date(tx.date).getTime() >= cutoffMs)
    .map((tx) => ({
      amount: Number(tx.amount) || 0,
      categoryId: tx.categoryId || '',
      date: tx.date,
    }))

  const createdMs = account.createdAt ? new Date(account.createdAt).getTime() : NaN
  const hadPreviousCycle =
    metrics.previousCycleSpent > 0 ||
    (Number.isFinite(createdMs) && createdMs < metrics.cycle.prevEnd.getTime())

  return {
    monthlyBudget: metrics.monthlyBudget,
    effectiveMonthlyBudget: metrics.effectiveMonthlyBudget,
    overallRolloverCarryover: metrics.overallRolloverCarryover,
    hadPreviousCycle,
    budgetConfigured: account.settings.budgetConfigured ?? false,
    categories: account.categories || [],
    categoryBudgets: account.settings.categoryBudgets || [],
    currency: account.settings.currency || 'KES',
    monthlyIncomeGoal: Number(account.settings.monthlyIncomeGoal) || 0,
    savingsGoal: Number(account.settings.savingsGoal) || 0,
    currentMonthSpent: metrics.currentCycleSpent,
    previousCycleSpent: metrics.previousCycleSpent,
    spentByCategory: metrics.spentByCategory,
    previousSpentByCategory: metrics.previousSpentByCategory,
    categoryRolloverByCategory: metrics.categoryRolloverByCategory,
    recentExpenses,
    monthLabel: metrics.cycle.label,
    budgetCycleStartDay: metrics.cycle.cycleStartDay,
    daysRemaining: metrics.cycle.daysRemaining,
    daysInCycle: metrics.cycle.daysInCycle,
    budgetAlertThresholds: metrics.alertThresholds,
    budgetRolloverEnabled: Boolean(account.settings.budgetRolloverEnabled),
    fixedBudgetTotal: metrics.fixedBudgetTotal,
    fixedSpentTotal: metrics.fixedSpentTotal,
    flexibleBudgetPool: metrics.flexibleBudgetPool,
    flexibleRemaining: metrics.flexibleRemaining,
    safeToSpendToday: metrics.safeToSpendToday,
    suggestions,
  }
}

export function buildNotificationsPayload(account?: Account, params?: Record<string, string>) {
  return {
    ...(account?.settings.notifications ?? {}),
    smsTransactionDetection: Boolean(account?.settings.smsTransactionDetection),
    osPermissions: {
      notificationsGranted: params?._notifGranted === 'true',
      smsGranted: params?._smsGranted === 'true',
      notificationListenerGranted: params?._listenerGranted === 'true',
      platform: params?._platform || 'android',
    },
  }
}
