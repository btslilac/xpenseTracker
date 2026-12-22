import type { BiometricMethod } from '../types'

/**
 * Matches expo-local-authentication AuthenticationType numeric values
 * without importing native modules so pure unit tests run in Node.
 */
export const BIOMETRIC_AUTH_TYPE = {
  FINGERPRINT: 1,
  FACIAL_RECOGNITION: 2,
  IRIS: 3,
} as const

export const BIOMETRIC_LOCK_STORAGE_KEY = '@xpensetracker_biometric_lock'
export const BIOMETRIC_METHOD_STORAGE_KEY = '@xpensetracker_biometric_method'

export type ResolvedBiometricMode = 'face' | 'fingerprint'

export type BiometricCapabilitySummary = {
  hasFace: boolean
  hasFingerprint: boolean
  hasBoth: boolean
}

export function normalizeBiometricMethod(raw?: string | null): BiometricMethod {
  const value = String(raw || '').trim().toLowerCase()
  if (value === 'face' || value === 'faceid' || value === 'facial_recognition') return 'face'
  if (value === 'fingerprint' || value === 'touchid' || value === 'touch') return 'fingerprint'
  return 'auto'
}

export function summarizeBiometricCapabilities(
  supportedTypes: number[] = []
): BiometricCapabilitySummary {
  const hasFace = supportedTypes.includes(BIOMETRIC_AUTH_TYPE.FACIAL_RECOGNITION)
  const hasFingerprint = supportedTypes.includes(BIOMETRIC_AUTH_TYPE.FINGERPRINT)
  return {
    hasFace,
    hasFingerprint,
    hasBoth: hasFace && hasFingerprint,
  }
}

/**
 * Resolves which biometric UI/prompt style to display:
 * - Explicit 'face' or 'fingerprint' choice is honored when supported (or when
 *   capabilities aren't loaded yet, so the user's chosen preference always shows).
 * - 'auto' prefers Face when supported, otherwise Fingerprint.
 */
export function resolveEffectiveBiometricMode(
  preferred: BiometricMethod,
  supportedTypes: number[] = []
): ResolvedBiometricMode {
  const { hasFace, hasFingerprint } = summarizeBiometricCapabilities(supportedTypes)
  if (preferred === 'face') {
    if (hasFace || !hasFingerprint) return 'face'
    return 'face'
  }
  if (preferred === 'fingerprint') {
    if (hasFingerprint || !hasFace) return 'fingerprint'
    return 'fingerprint'
  }
  if (hasFace && !hasFingerprint) return 'face'
  if (hasFingerprint && !hasFace) return 'fingerprint'
  if (hasFace) return 'face'
  return 'fingerprint'
}

export function getBiometricCopy(mode: ResolvedBiometricMode, isIos = false) {
  if (mode === 'face') {
    return {
      label: isIos ? 'Face ID' : 'Face Unlock',
      shortLabel: 'Face',
      promptMessage: isIos
        ? 'Unlock XpenseTracker with Face ID'
        : 'Unlock XpenseTracker with Face Recognition',
      buttonLabel: isIos ? 'Unlock with Face ID' : 'Unlock with Face',
      scanningLabel: isIos ? 'Scanning Face ID…' : 'Recognizing face…',
      unlockedLabel: isIos ? 'Face ID Verified' : 'Unlocked',
      hint: 'Face recognition or device PIN / passcode supported',
    }
  }
  return {
    label: isIos ? 'Touch ID' : 'Fingerprint',
    shortLabel: 'Fingerprint',
    promptMessage: isIos
      ? 'Unlock XpenseTracker with Touch ID'
      : 'Unlock XpenseTracker with Fingerprint',
    buttonLabel: isIos ? 'Unlock with Touch ID' : 'Unlock with Fingerprint',
    scanningLabel: isIos ? 'Waiting for Touch ID…' : 'Scanning fingerprint…',
    unlockedLabel: isIos ? 'Touch ID Verified' : 'Unlocked',
    hint: 'Fingerprint sensor or device PIN / passcode supported',
  }
}
