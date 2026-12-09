import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'

const UPDATE_CHANNEL_ID = 'app-updates'
const STORAGE_KEY_ANNOUNCED_VERSION = '@xpense_update_announced_version'
const STORAGE_KEY_READY_NOTIFIED_VERSION = '@xpense_update_ready_notified_version'

async function ensureUpdateChannel(): Promise<void> {
  if (Platform.OS !== 'android') return
  try {
    await Notifications.setNotificationChannelAsync(UPDATE_CHANNEL_ID, {
      name: 'Application Updates',
      description: 'Notifications when an ExpenseTracker update is available or finished downloading.',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
      showBadge: true,
    })
  } catch {
    // Non-fatal
  }
}

/**
 * Checks whether OS notifications are already permitted without nagging the user.
 */
async function hasNotificationPermissionSilently(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync()
    return status === 'granted'
  } catch {
    return false
  }
}

/**
 * Sends a single deduplicated notification when a Play Core flexible update
 * reaches DOWNLOADED while the user has left ExpenseTracker.
 * Returns true ONLY if Android permitted and scheduled the notification.
 */
export async function notifyUpdateReadyInBackground(versionLabel: string): Promise<boolean> {
  const cleanKey = String(versionLabel || 'latest').trim()
  try {
    const alreadySent = await AsyncStorage.getItem(STORAGE_KEY_READY_NOTIFIED_VERSION)
    if (alreadySent === cleanKey) {
      return false
    }
    const allowed = await hasNotificationPermissionSilently()
    if (!allowed) {
      return false
    }
    await ensureUpdateChannel()
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'ExpenseTracker update ready',
        body: 'Your update has finished downloading and is ready to install. Open ExpenseTracker to complete the update.',
        data: { action: 'update.ready', version: cleanKey },
        sound: 'default',
        ...(Platform.OS === 'android' ? { channelId: UPDATE_CHANNEL_ID } : {}),
      },
      trigger: null,
    })
    await AsyncStorage.setItem(STORAGE_KEY_READY_NOTIFIED_VERSION, cleanKey)
    return true
  } catch {
    return false
  }
}

/**
 * Records that an update version was announced in-app so we never repeatedly prompt
 * for the same release.
 */
export async function shouldAnnounceUpdateVersion(version: string): Promise<boolean> {
  const clean = String(version || '').trim()
  if (!clean) return false
  try {
    const last = await AsyncStorage.getItem(STORAGE_KEY_ANNOUNCED_VERSION)
    return last !== clean
  } catch {
    return true
  }
}

export async function markUpdateVersionAnnounced(version: string): Promise<void> {
  const clean = String(version || '').trim()
  if (!clean) return
  try {
    await AsyncStorage.setItem(STORAGE_KEY_ANNOUNCED_VERSION, clean)
  } catch {
    // ignore
  }
}
