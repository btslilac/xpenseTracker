import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import type { LoanAgreement, LoanPayment, NotificationSettings } from '../types'
import { formatCurrency } from './finance'
import {
  isNotificationSnoozed,
  isWithinQuietHours,
  shouldSuppressOptionalNotification,
} from './notificationSchedule'
import {
  buildDueDateReminderPlan,
  buildPenaltyAppliedNotificationContent,
  LOAN_DUE_REMINDER_ID_PREFIX,
} from './loanReminderPlanner'

export { isNotificationSnoozed, isWithinQuietHours, shouldSuppressOptionalNotification }

const STORAGE_KEY_LAST_NOTIF_DATE = '@xpense_loan_notif_last_date'
const STORAGE_KEY_LAST_SEEN_AT = '@xpense_loan_notif_last_seen_at'
const NOTIFICATION_CHANNEL_ID = 'loan-reminders'

// Configure global notification presentation for foreground and background
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    priority: Notifications.AndroidNotificationPriority.HIGH,
  }),
})

/**
 * Initializes notification permissions and Android channels with badge/bubble support.
 */
export async function initLoanNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
        name: 'Loan & Due-Date Reminders',
        description: 'Persistent reminders for upcoming and overdue lent or borrowed loans, plus penalty notices.',
        importance: Notifications.AndroidImportance.HIGH,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#4f46e5',
        enableVibrate: true,
        enableLights: true,
        showBadge: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      })
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync()
    let finalStatus = existingStatus
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync()
      finalStatus = status
    }

    return finalStatus === 'granted'
  } catch (error) {
    console.warn('[LoanNotifications] Initialization error:', error)
    return false
  }
}

export type LoanNotificationSummary = {
  overdueCount: number
  dueThisWeekCount: number
  notificationsPushed: number
  scheduledCount: number
}

/**
 * Sends an immediate local notification showing how a late payment penalty
 * was calculated and how the due date was rolled over.
 */
export async function pushPenaltyAppliedNotification(params: {
  agreementId: string
  counterpartyName: string
  direction: 'lent' | 'borrowed'
  calculatedPenalty: number
  calculationSummary: string
  newDueDateIso: string
  originalDueDateIso?: string
  currency?: string
}): Promise<boolean> {
  try {
    const hasPermission = await initLoanNotifications()
    if (!hasPermission) return false

    const content = buildPenaltyAppliedNotificationContent(params)
    await Notifications.scheduleNotificationAsync({
      content: {
        title: content.title,
        body: content.body,
        data: content.data,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger:
        Platform.OS === 'android'
          ? { channelId: NOTIFICATION_CHANNEL_ID }
          : null,
    })
    return true
  } catch (error) {
    console.warn('[LoanNotifications] Failed to push penalty applied notification:', error)
    return false
  }
}

/**
 * Called when the user opens or returns to the app: verifies/acknowledges any
 * delivered persistent due-date reminders and clears the app drawer icon badge.
 */
export async function acknowledgeLoanNotificationsOnAppOpen(): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY_LAST_SEEN_AT, new Date().toISOString())
    const presented = await Notifications.getPresentedNotificationsAsync()
    for (const notif of presented) {
      const kind = notif.request?.content?.data?.kind
      const id = notif.request?.identifier
      if (id && (kind === 'loan_due_reminder' || id.startsWith(LOAN_DUE_REMINDER_ID_PREFIX))) {
        await Notifications.dismissNotificationAsync(id).catch(() => {})
      }
    }
    await Notifications.setBadgeCountAsync(0).catch(() => {})
  } catch (error) {
    console.warn('[LoanNotifications] Error acknowledging notifications on app open:', error)
  }
}

/**
 * Syncs persistent 3x/day due-date reminders starting 1 week before due date
 * (for both money lent and money borrowed), updates the Android app icon badge,
 * and pushes an immediate summary alert when forced or due today.
 */
export async function checkAndPushLoanNotifications(
  agreements: LoanAgreement[] = [],
  payments: LoanPayment[] = [],
  currency = 'KES',
  forcePush = false,
  notificationSettings?: NotificationSettings
): Promise<LoanNotificationSummary> {
  const summary: LoanNotificationSummary = {
    overdueCount: 0,
    dueThisWeekCount: 0,
    notificationsPushed: 0,
    scheduledCount: 0,
  }

  try {
    const now = new Date()
    const plan = buildDueDateReminderPlan(agreements, payments, currency, now, notificationSettings)
    summary.overdueCount = plan.overdueItems.length
    summary.dueThisWeekCount = plan.dueWithinWeekItems.length

    const hasPermission = await initLoanNotifications()
    if (!hasPermission) {
      return summary
    }

    // Cancel stale scheduled loan-due reminders before re-syncing
    const existingScheduled = await Notifications.getAllScheduledNotificationsAsync()
    for (const req of existingScheduled) {
      if (
        req.identifier.startsWith(LOAN_DUE_REMINDER_ID_PREFIX) ||
        req.content?.data?.kind === 'loan_due_reminder'
      ) {
        await Notifications.cancelScheduledNotificationAsync(req.identifier).catch(() => {})
      }
    }

    if (notificationSettings?.loanReminders === false) {
      await Notifications.setBadgeCountAsync(0).catch(() => {})
      return summary
    }

    // Schedule persistent 3x/day reminders across the 7-day pre-due window
    for (const slot of plan.scheduledReminders) {
      await Notifications.scheduleNotificationAsync({
        identifier: slot.identifier,
        content: {
          title: slot.title,
          body: slot.body,
          data: slot.data,
          badge: slot.badge,
          sound: 'default',
          sticky: true,
          autoDismiss: false,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: slot.triggerDate,
          ...(Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : {}),
        },
      })
      summary.scheduledCount++
    }

    if (!forcePush && shouldSuppressOptionalNotification(now, notificationSettings)) {
      return summary
    }

    const todayStr = now.toISOString().split('T')[0]
    const lastNotifiedDate = forcePush ? null : await AsyncStorage.getItem(STORAGE_KEY_LAST_NOTIF_DATE)

    // Push immediate persistent alert when explicitly requested or first check today
    if (plan.urgentCount > 0 && (forcePush || lastNotifiedDate !== todayStr)) {
      const immediateTrigger =
        Platform.OS === 'android' ? { channelId: NOTIFICATION_CHANNEL_ID } : null

      if (plan.overdueItems.length > 0) {
        if (plan.overdueItems.length === 1) {
          const item = plan.overdueItems[0]
          const isLent = item.agreement.direction === 'lent'
          await Notifications.scheduleNotificationAsync({
            content: {
              title: isLent
                ? `Overdue Loan: ${item.agreement.counterpartyName}`
                : `Overdue Debt Reminder: ${item.agreement.counterpartyName}`,
              body: isLent
                ? `Repayment of ${formatCurrency(item.remaining, currency)} was due on ${item.dueDateFormatted}. Tap to open and acknowledge.`
                : `Your borrowed balance of ${formatCurrency(item.remaining, currency)} to ${item.agreement.counterpartyName} is overdue. Tap to review.`,
              data: { kind: 'loan_due_reminder', route: 'agreementDetails', id: item.agreement.id },
              badge: plan.badgeCount,
              sound: 'default',
              sticky: true,
              autoDismiss: false,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: immediateTrigger,
          })
        } else {
          const totalOverdue = plan.overdueItems.reduce((sum, i) => sum + i.remaining, 0)
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${plan.overdueItems.length} Loans Overdue`,
              body: `You have ${plan.overdueItems.length} overdue lent/borrowed obligations totaling ${formatCurrency(totalOverdue, currency)}. Open XpenseTracker to acknowledge.`,
              data: { kind: 'loan_due_reminder', route: 'lendingAgreements', filter: 'overdue' },
              badge: plan.badgeCount,
              sound: 'default',
              sticky: true,
              autoDismiss: false,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: immediateTrigger,
          })
        }
        summary.notificationsPushed++
      }

      if (plan.dueWithinWeekItems.length > 0) {
        if (plan.dueWithinWeekItems.length === 1) {
          const item = plan.dueWithinWeekItems[0]
          const isLent = item.agreement.direction === 'lent'
          await Notifications.scheduleNotificationAsync({
            content: {
              title: isLent
                ? `Loan Due This Week: ${item.agreement.counterpartyName}`
                : `Upcoming Payment Due: ${item.agreement.counterpartyName}`,
              body: isLent
                ? `${item.agreement.counterpartyName} has a repayment of ${formatCurrency(item.remaining, currency)} due on ${item.dueDateFormatted}.`
                : `Payment of ${formatCurrency(item.remaining, currency)} to ${item.agreement.counterpartyName} is due on ${item.dueDateFormatted}.`,
              data: { kind: 'loan_due_reminder', route: 'agreementDetails', id: item.agreement.id },
              badge: plan.badgeCount,
              sound: 'default',
              sticky: true,
              autoDismiss: false,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: immediateTrigger,
          })
        } else {
          const totalDue = plan.dueWithinWeekItems.reduce((sum, i) => sum + i.remaining, 0)
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${plan.dueWithinWeekItems.length} Loans Due This Week`,
              body: `You have ${plan.dueWithinWeekItems.length} lent/borrowed repayments due within 7 days totaling ${formatCurrency(totalDue, currency)}.`,
              data: { kind: 'loan_due_reminder', route: 'lendingAgreements', filter: 'active' },
              badge: plan.badgeCount,
              sound: 'default',
              sticky: true,
              autoDismiss: false,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: immediateTrigger,
          })
        }
        summary.notificationsPushed++
      }

      if (summary.notificationsPushed > 0) {
        await AsyncStorage.setItem(STORAGE_KEY_LAST_NOTIF_DATE, todayStr)
        await Notifications.setBadgeCountAsync(plan.badgeCount).catch(() => {})
      }
    } else if (plan.urgentCount === 0) {
      await Notifications.setBadgeCountAsync(0).catch(() => {})
    }

    return summary
  } catch (error) {
    console.warn('[LoanNotifications] Error checking/pushing notifications:', error)
    return summary
  }
}
