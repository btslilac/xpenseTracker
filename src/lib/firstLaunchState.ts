/**
 * Pure first-launch branded introduction decision logic.
 * Kept dependency-free so unit tests verify first-launch rules deterministically.
 */

export const FIRST_LAUNCH_STORAGE_KEY = '@xpensetracker_first_launch_intro_v1'

export type FirstLaunchDecisionInput = {
  /** Whether persistent storage confirms the intro completed on a previous launch. */
  hasCompletedStored: boolean
  /** Whether a returning authenticated session is already active. */
  isAuthenticated: boolean
}

/**
 * Determines whether to play the branded logo-expansion introduction:
 * - Plays ONLY on the first launch after installation when not already signed in.
 * - Never replays once persisted completion is recorded.
 * - Never forces returning signed-in users through an auth intro delay.
 */
export function shouldPlayFirstLaunchIntro(input: FirstLaunchDecisionInput): boolean {
  if (input.hasCompletedStored) return false
  if (input.isAuthenticated) return false
  return true
}

export function serializeFirstLaunchCompleted(completedAtIso = new Date().toISOString()): string {
  return JSON.stringify({
    completed: true,
    version: 1,
    completedAt: completedAtIso,
  })
}

export function parseFirstLaunchCompleted(raw: string | null | undefined): boolean {
  if (!raw) return false
  if (raw === 'true' || raw === '1') return true
  try {
    const parsed = JSON.parse(raw) as { completed?: boolean }
    return Boolean(parsed && parsed.completed === true)
  } catch {
    return false
  }
}
