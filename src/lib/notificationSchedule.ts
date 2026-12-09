import type { NotificationSettings } from '../types'

/**
 * Pure helper: checks whether `now` falls inside user-configured quiet hours (HH:MM 24h).
 * Handles overnight spans (e.g. 22:00 -> 07:00) as well as same-day spans (e.g. 13:00 -> 15:00).
 */
export function isWithinQuietHours(
  now: Date,
  startHHMM?: string,
  endHHMM?: string
): boolean {
  if (!startHHMM || !endHHMM) return false
  const parseMin = (v: string): number | null => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim())
    if (!m) return null
    const h = Number(m[1])
    const min = Number(m[2])
    if (h < 0 || h > 23 || min < 0 || min > 59) return null
    return h * 60 + min
  }
  const start = parseMin(startHHMM)
  const end = parseMin(endHHMM)
  if (start === null || end === null || start === end) return false
  const cur = now.getHours() * 60 + now.getMinutes()
  if (start < end) {
    return cur >= start && cur < end
  }
  return cur >= start || cur < end
}

export function isNotificationSnoozed(now: Date, snoozedUntil?: string): boolean {
  if (!snoozedUntil) return false
  const until = new Date(snoozedUntil)
  if (Number.isNaN(until.getTime())) return false
  return now.getTime() < until.getTime()
}

export function shouldSuppressOptionalNotification(
  now: Date,
  settings?: NotificationSettings
): boolean {
  if (!settings) return false
  if (isNotificationSnoozed(now, settings.snoozedUntil)) return true
  if (
    settings.quietHoursEnabled &&
    isWithinQuietHours(now, settings.quietHoursStart || '22:00', settings.quietHoursEnd || '07:00')
  ) {
    return true
  }
  return false
}
