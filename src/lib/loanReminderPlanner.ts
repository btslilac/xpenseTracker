import type { LoanAgreement, LoanPayment, NotificationSettings } from '../types'
import {
  addCalendarDays,
  calculateAgreementBalances,
  diffCalendarDays,
  formatCalendarDayDisplay,
  formatCalendarDayIso,
  toNairobiCalendarDay,
} from './lendingFinance'
import { formatCurrency } from './finance'
import { isWithinQuietHours } from './notificationSchedule'

export const LOAN_DUE_REMINDER_ID_PREFIX = 'xp_loan_due_'

export const DEFAULT_DAILY_REMINDER_SLOTS: ReadonlyArray<{ hour: number; minute: number; label: string }> = [
  { hour: 9, minute: 0, label: 'morning' },
  { hour: 14, minute: 0, label: 'afternoon' },
  { hour: 19, minute: 0, label: 'evening' },
]

export type UrgentLoanItem = {
  agreement: LoanAgreement
  remaining: number
  dueDateIso: string
  dueDateFormatted: string
  daysUntilDue: number // < 0 means overdue, 0..7 means due within 1 week
  isOverdue: boolean
}

export type PlannedLoanReminder = {
  identifier: string
  triggerDate: Date
  title: string
  body: string
  badge: number
  sticky: boolean
  data: {
    kind: 'loan_due_reminder'
    route: 'agreementDetails' | 'lendingAgreements'
    id?: string
    filter?: string
  }
}

export type DueDateReminderPlan = {
  overdueItems: UrgentLoanItem[]
  dueWithinWeekItems: UrgentLoanItem[]
  urgentCount: number
  badgeCount: number
  scheduledReminders: PlannedLoanReminder[]
}

/**
 * Finds all active/unsettled agreements (both money lent AND money borrowed) that are
 * overdue or within 7 calendar days of their active due date.
 */
export function collectUrgentDueLoans(
  agreements: LoanAgreement[],
  payments: LoanPayment[],
  asOfDate: Date = new Date()
): { overdueItems: UrgentLoanItem[]; dueWithinWeekItems: UrgentLoanItem[] } {
  const todayDay = toNairobiCalendarDay(asOfDate)
  if (!todayDay) return { overdueItems: [], dueWithinWeekItems: [] }

  const overdueItems: UrgentLoanItem[] = []
  const dueWithinWeekItems: UrgentLoanItem[] = []

  for (const agreement of agreements) {
    if (
      agreement.archivedAt ||
      agreement.status === 'settled' ||
      agreement.status === 'cancelled' ||
      agreement.status === 'written_off' ||
      !agreement.dueDate
    ) {
      continue
    }

    const balances = calculateAgreementBalances(agreement, payments, asOfDate)
    if (balances.isSettled || balances.totalRemaining <= 0) {
      continue
    }

    const dueDay = toNairobiCalendarDay(agreement.dueDate)
    if (!dueDay) continue

    const daysUntilDue = diffCalendarDays(todayDay, dueDay)
    const item: UrgentLoanItem = {
      agreement,
      remaining: balances.totalRemaining,
      dueDateIso: formatCalendarDayIso(dueDay),
      dueDateFormatted: formatCalendarDayDisplay(dueDay),
      daysUntilDue,
      isOverdue: daysUntilDue < 0,
    }

    if (daysUntilDue < 0) {
      overdueItems.push(item)
    } else if (daysUntilDue <= 7) {
      dueWithinWeekItems.push(item)
    }
  }

  return { overdueItems, dueWithinWeekItems }
}

function formatReminderMessage(
  items: UrgentLoanItem[],
  currency: string
): {
  title: string
  body: string
  route: 'agreementDetails' | 'lendingAgreements'
  id?: string
  filter?: string
} {
  if (items.length === 1) {
    const item = items[0]
    const isLent = item.agreement.direction === 'lent'
    const amountStr = formatCurrency(item.remaining, currency)
    if (item.isOverdue) {
      const overdueDays = Math.abs(item.daysUntilDue)
      const title = isLent
        ? `Overdue Loan: ${item.agreement.counterpartyName}`
        : `Overdue Repayment: ${item.agreement.counterpartyName}`
      const body = isLent
        ? `${amountStr} lent to ${item.agreement.counterpartyName} was due on ${item.dueDateFormatted} (${overdueDays}d overdue). Open XpenseTracker to verify.`
        : `Your borrowed balance of ${amountStr} owed to ${item.agreement.counterpartyName} was due on ${item.dueDateFormatted}. Open XpenseTracker to verify.`
      return { title, body, route: 'agreementDetails', id: item.agreement.id }
    }

    const timing =
      item.daysUntilDue === 0
        ? 'due today'
        : item.daysUntilDue === 1
          ? 'due tomorrow'
          : `due in ${item.daysUntilDue} days (${item.dueDateFormatted})`
    const title = isLent
      ? `Loan Due Soon: ${item.agreement.counterpartyName}`
      : `Borrowed Loan Due Soon: ${item.agreement.counterpartyName}`
    const body = isLent
      ? `${item.agreement.counterpartyName} owes ${amountStr}, ${timing}. Open XpenseTracker to acknowledge.`
      : `Repayment of ${amountStr} to ${item.agreement.counterpartyName} is ${timing}. Open XpenseTracker to acknowledge.`
    return { title, body, route: 'agreementDetails', id: item.agreement.id }
  }

  const totalRemaining = items.reduce((sum, i) => sum + i.remaining, 0)
  const lentCount = items.filter((i) => i.agreement.direction === 'lent').length
  const borrowedCount = items.filter((i) => i.agreement.direction === 'borrowed').length
  const overdueCount = items.filter((i) => i.isOverdue).length
  const breakdownParts: string[] = []
  if (lentCount > 0) breakdownParts.push(`${lentCount} lent`)
  if (borrowedCount > 0) breakdownParts.push(`${borrowedCount} borrowed`)

  const title =
    overdueCount > 0
      ? `${items.length} Urgent Loan Reminders (${overdueCount} Overdue)`
      : `${items.length} Loans Due Within 7 Days`
  const body = `${breakdownParts.join(' & ')} totaling ${formatCurrency(totalRemaining, currency)} require attention. Open XpenseTracker to review and acknowledge.`

  return {
    title,
    body,
    route: 'lendingAgreements',
    filter: overdueCount > 0 ? 'overdue' : 'active',
  }
}

/**
 * Builds a 7-day rolling schedule firing 3× daily (09:00, 14:00, 19:00) for any
 * active lent or borrowed loan that is overdue or within 1 week of its due date.
 * All scheduled reminders are marked sticky/persistent until the user opens the app.
 */
export function buildDueDateReminderPlan(
  agreements: LoanAgreement[],
  payments: LoanPayment[],
  currency = 'KES',
  now: Date = new Date(),
  notificationSettings?: NotificationSettings,
  horizonDays = 7
): DueDateReminderPlan {
  const { overdueItems, dueWithinWeekItems } = collectUrgentDueLoans(agreements, payments, now)
  const urgentItems = [...overdueItems, ...dueWithinWeekItems]
  const urgentCount = urgentItems.length

  if (notificationSettings?.loanReminders === false) {
    return {
      overdueItems,
      dueWithinWeekItems,
      urgentCount,
      badgeCount: 0,
      scheduledReminders: [],
    }
  }

  const todayDay = toNairobiCalendarDay(now)!
  const scheduledReminders: PlannedLoanReminder[] = []

  // Also include loans whose 7-day pre-due window begins within the next `horizonDays` days
  for (let dayOffset = 0; dayOffset < horizonDays; dayOffset++) {
    const targetDay = addCalendarDays(todayDay, dayOffset)
    const targetIso = formatCalendarDayIso(targetDay)
    const middayAsOf = new Date(
      Date.UTC(targetDay.year, targetDay.month - 1, targetDay.day, 9, 0, 0) // 12:00 Nairobi
    )
    const dayCollections = collectUrgentDueLoans(agreements, payments, middayAsOf)
    const activeOnDay = [...dayCollections.overdueItems, ...dayCollections.dueWithinWeekItems]
    if (activeOnDay.length === 0) continue

    const copy = formatReminderMessage(activeOnDay, currency)
    const badgeForDay = activeOnDay.length

    for (const slot of DEFAULT_DAILY_REMINDER_SLOTS) {
      // Construct local trigger Date for that calendar day & slot hour/minute
      const triggerDate = new Date(
        targetDay.year,
        targetDay.month - 1,
        targetDay.day,
        slot.hour,
        slot.minute,
        0,
        0
      )
      if (triggerDate.getTime() <= now.getTime() + 15_000) {
        continue
      }
      if (
        notificationSettings?.quietHoursEnabled &&
        isWithinQuietHours(
          triggerDate,
          notificationSettings.quietHoursStart,
          notificationSettings.quietHoursEnd
        )
      ) {
        continue
      }

      scheduledReminders.push({
        identifier: `${LOAN_DUE_REMINDER_ID_PREFIX}${targetIso}_${slot.label}`,
        triggerDate,
        title: copy.title,
        body: copy.body,
        badge: badgeForDay,
        sticky: true,
        data: {
          kind: 'loan_due_reminder',
          route: copy.route,
          ...(copy.id ? { id: copy.id } : {}),
          ...(copy.filter ? { filter: copy.filter } : {}),
        },
      })
    }
  }

  return {
    overdueItems,
    dueWithinWeekItems,
    urgentCount,
    badgeCount: urgentCount,
    scheduledReminders,
  }
}

export function buildPenaltyAppliedNotificationContent(params: {
  agreementId: string
  counterpartyName: string
  direction: 'lent' | 'borrowed'
  calculatedPenalty: number
  calculationSummary: string
  newDueDateIso: string
  originalDueDateIso?: string
  currency?: string
}): {
  title: string
  body: string
  data: Record<string, string>
} {
  const currency = params.currency || 'KES'
  const newDueFormatted = formatCalendarDayDisplay(toNairobiCalendarDay(params.newDueDateIso))
  const origDueFormatted = params.originalDueDateIso
    ? formatCalendarDayDisplay(toNairobiCalendarDay(params.originalDueDateIso))
    : ''
  const title = `Penalty Applied & Rolled Over: ${params.counterpartyName}`
  const body =
    `Added ${formatCurrency(params.calculatedPenalty, currency)} (${params.calculationSummary}). ` +
    `Active due date pushed to ${newDueFormatted}` +
    (origDueFormatted ? ` (original due ${origDueFormatted} preserved).` : '.')

  return {
    title,
    body,
    data: {
      kind: 'penalty_applied',
      route: 'agreementDetails',
      id: params.agreementId,
    },
  }
}
