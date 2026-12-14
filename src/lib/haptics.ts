import * as Haptics from 'expo-haptics'
import { Platform } from 'react-native'

let lastHapticAt = 0
const MIN_HAPTIC_INTERVAL_MS = 85

function canFireHaptic(force = false): boolean {
  const now = Date.now()
  if (!force && now - lastHapticAt < MIN_HAPTIC_INTERVAL_MS) {
    return false
  }
  lastHapticAt = now
  return true
}

/**
 * Subtle micro-tick for switches, tab selection, and major dial detents.
 */
export async function hapticSelection(): Promise<void> {
  if (!canFireHaptic()) return
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(6)
      }
      return
    }
    await Haptics.selectionAsync()
  } catch {
    // Fail silently on simulators / unsupported hardware
  }
}

/**
 * Soft, low-intensity tap for primary commit buttons (uses Soft impact instead of Light).
 */
export async function hapticLight(): Promise<void> {
  if (!canFireHaptic()) return
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(8)
      }
      return
    }
    const softStyle = Haptics.ImpactFeedbackStyle.Soft ?? Haptics.ImpactFeedbackStyle.Light
    await Haptics.impactAsync(softStyle)
  } catch {
    // Fail silently on simulators / unsupported hardware
  }
}

/**
 * Restrained light impact for key confirmations (toned down from Medium to Light).
 */
export async function hapticMedium(): Promise<void> {
  if (!canFireHaptic()) return
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(12)
      }
      return
    }
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  } catch {
    // Fail silently on simulators / unsupported hardware
  }
}

/**
 * Gentle single confirmation pulse upon biometric unlock or completed save.
 */
export async function hapticSuccess(): Promise<void> {
  if (!canFireHaptic(true)) return
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(12)
      }
      return
    }
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  } catch {
    // Fail silently on simulators / unsupported hardware
  }
}

/**
 * Restrained error feedback strictly for confirmed authentication failures.
 * Uses Warning level instead of harsh multi-pulse Error vibration.
 */
export async function hapticError(): Promise<void> {
  if (!canFireHaptic(true)) return
  try {
    if (Platform.OS === 'web') {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([16, 32, 16])
      }
      return
    }
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
  } catch {
    // Fail silently on simulators / unsupported hardware
  }
}
