import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import {
  FIRST_LAUNCH_STORAGE_KEY,
  parseFirstLaunchCompleted,
  serializeFirstLaunchCompleted,
  shouldPlayFirstLaunchIntro,
} from '../src/lib/firstLaunchState'
import { createInitialAccountData } from '../src/lib/finance'
import { buildDashboardPayload } from '../src/bridge/payloads/dashboard'
import { signIn } from '../src/templates/auth/signIn'
import { signUp } from '../src/templates/auth/signUp'
import { analytics } from '../src/templates/main/analytics'
import { dashboard } from '../src/templates/main/dashboard'
import { generateMotionCssVariables } from '../src/motion/tokens'
import {
  BIOMETRIC_AUTH_TYPE,
  getBiometricCopy,
  normalizeBiometricMethod,
  resolveEffectiveBiometricMode,
  summarizeBiometricCapabilities,
} from '../src/lib/biometrics'
import { profile } from '../src/templates/main/profile'
import { appearance } from '../src/templates/settings/appearance'
import type { Account } from '../src/types'

function makeAccount(overrides?: Partial<Account>): Account {
  const base = createInitialAccountData('Amina Wanjiku', 'amina@example.com')
  return {
    id: 'acc-ux-test',
    createdAt: base.createdAt,
    settings: {
      ...base.settings,
      monthlyBudget: 20000,
      budgetConfigured: true,
      ...(overrides?.settings || {}),
    },
    categories: overrides?.categories ?? base.categories,
    transactions: overrides?.transactions ?? [],
  }
}

test('First-launch branded intro plays strictly once on fresh unauthenticated launch', () => {
  assert.ok(FIRST_LAUNCH_STORAGE_KEY.length > 0)
  assert.equal(shouldPlayFirstLaunchIntro({ hasCompletedStored: false, isAuthenticated: false }), true)
  assert.equal(shouldPlayFirstLaunchIntro({ hasCompletedStored: true, isAuthenticated: false }), false)
  assert.equal(shouldPlayFirstLaunchIntro({ hasCompletedStored: false, isAuthenticated: true }), false)
  assert.equal(shouldPlayFirstLaunchIntro({ hasCompletedStored: true, isAuthenticated: true }), false)

  const serialized = serializeFirstLaunchCompleted('2026-12-21T08:00:00Z')
  assert.equal(parseFirstLaunchCompleted(serialized), true)
  assert.equal(parseFirstLaunchCompleted(null), false)
  assert.equal(parseFirstLaunchCompleted(''), false)
})

test('Authentication templates use left-aligned brand header and Sign in / Create account switcher beneath logo', () => {
  assert.ok(signIn.includes('role="tablist"'), 'Sign-in template should include auth mode switcher')
  assert.ok(signIn.includes('btn-switch-signup'), 'Sign-in switcher should wire Create account tab')
  assert.equal(signIn.includes('New to XpenseTracker?'), false, 'Redundant bottom sign-up link should be removed')

  assert.ok(signUp.includes('role="tablist"'), 'Sign-up template should include auth mode switcher')
  assert.ok(signUp.includes('btn-switch-signin'), 'Sign-up switcher should wire Sign in tab')
  assert.equal(signUp.includes('Already have an account?'), false, 'Redundant bottom sign-in link should be removed')
})

test('Home dashboard payload computes Remaining Budget, Cash-Flow Summary, Top 3 Categories, and zero-data safety', () => {
  // 1. Empty account: zero fabricated insights, zero misleading category percentages
  const emptyAcc = makeAccount({ settings: { ...createInitialAccountData('Amina', 'a@b.com').settings, monthlyBudget: 0, budgetConfigured: false } })
  const emptyPayload: any = buildDashboardPayload(emptyAcc)
  assert.equal(emptyPayload.budgetOverview.configured, false)
  assert.equal(emptyPayload.budgetOverview.status, 'unconfigured')
  assert.equal(emptyPayload.cashFlow.rawIncome, 0)
  assert.equal(emptyPayload.cashFlow.rawExpenses, 0)
  assert.equal(emptyPayload.cashFlow.rawNet, 0)
  assert.equal(emptyPayload.categories.length, 0)
  assert.equal(emptyPayload.ethicalOverview.budgetPaceText, null)
  assert.equal(emptyPayload.ethicalOverview.topCategory, null)

  // 2. Populated account: Remaining Budget, Net Cash Flow, Top 3 Spending Breakdown, tappable Recent Activity
  const nowIso = new Date().toISOString()
  const base = createInitialAccountData('Amina Wanjiku', 'amina@example.com')
  const expCats = base.categories.filter((c) => c.type === 'expense')
  const incCat = base.categories.find((c) => c.type === 'income')!
  const popAcc = makeAccount({
    categories: base.categories,
    transactions: [
      { id: 't1', amount: 50000, categoryId: incCat.id, note: 'Monthly Salary', date: nowIso, type: 'income', paymentMethod: 'Bank', recurring: false },
      { id: 't2', amount: 6000, categoryId: expCats[0].id, note: 'Groceries', date: nowIso, type: 'expense', paymentMethod: 'MPESA', recurring: false },
      { id: 't3', amount: 3000, categoryId: expCats[1].id, note: 'Transport', date: nowIso, type: 'expense', paymentMethod: 'MPESA', recurring: false },
      { id: 't4', amount: 2000, categoryId: expCats[2].id, note: 'Utilities', date: nowIso, type: 'expense', paymentMethod: 'MPESA', recurring: false },
      { id: 't5', amount: 1000, categoryId: expCats[3].id, note: 'Coffee', date: nowIso, type: 'expense', paymentMethod: 'Cash', recurring: false },
    ],
  })
  const popPayload: any = buildDashboardPayload(popAcc)
  assert.equal(popPayload.budgetOverview.configured, true)
  assert.equal(popPayload.budgetOverview.rawRemaining, 8000)
  assert.equal(popPayload.budgetOverview.percentUsed, 60)
  assert.equal(popPayload.budgetOverview.status, 'healthy')
  assert.equal(popPayload.cashFlow.rawIncome, 50000)
  assert.equal(popPayload.cashFlow.rawExpenses, 12000)
  assert.equal(popPayload.cashFlow.rawNet, 38000)
  assert.equal(popPayload.categories.length, 3, 'Compact Home spending breakdown must cap at top 3 categories')
  assert.equal(popPayload.recentTransactions.length, 5)
  assert.ok(popPayload.recentTransactions[0].id, 'Recent transactions include ID for tap-to-inspect details')
  assert.ok(dashboard.includes('cash-flow-summary-card'), 'Dashboard includes coherent Cash-Flow Summary section')
  assert.ok(dashboard.includes('role="progressbar"'), 'Dashboard budget progress bar includes ARIA progressbar semantics')
})

test('Analytics includes consolidated empty period card and motion tokens respect reduced motion', () => {
  assert.ok(analytics.includes('analytics-empty-period-card'), 'Analytics must consolidate empty period states')
  const normalCss = generateMotionCssVariables(false)
  const reducedCss = generateMotionCssVariables(true)
  assert.ok(normalCss.includes('--xp-motion-progress: 420ms;'))
  assert.ok(reducedCss.includes('--xp-motion-progress: 0ms;'))
  assert.ok(reducedCss.includes('--xp-motion-press-scale: 1;'))
})

test('Biometric unlock method switcher and Apple-style Face ID / Fingerprint copy work accurately', () => {
  assert.equal(normalizeBiometricMethod('face'), 'face')
  assert.equal(normalizeBiometricMethod('FaceID'), 'face')
  assert.equal(normalizeBiometricMethod('fingerprint'), 'fingerprint')
  assert.equal(normalizeBiometricMethod('touchid'), 'fingerprint')
  assert.equal(normalizeBiometricMethod('invalid'), 'auto')
  assert.equal(normalizeBiometricMethod(undefined), 'auto')

  const bothCaps = summarizeBiometricCapabilities([
    BIOMETRIC_AUTH_TYPE.FINGERPRINT,
    BIOMETRIC_AUTH_TYPE.FACIAL_RECOGNITION,
  ])
  assert.equal(bothCaps.hasFace, true)
  assert.equal(bothCaps.hasFingerprint, true)
  assert.equal(bothCaps.hasBoth, true)

  assert.equal(resolveEffectiveBiometricMode('face', [BIOMETRIC_AUTH_TYPE.FINGERPRINT, BIOMETRIC_AUTH_TYPE.FACIAL_RECOGNITION]), 'face')
  assert.equal(resolveEffectiveBiometricMode('fingerprint', [BIOMETRIC_AUTH_TYPE.FINGERPRINT, BIOMETRIC_AUTH_TYPE.FACIAL_RECOGNITION]), 'fingerprint')
  assert.equal(resolveEffectiveBiometricMode('auto', [BIOMETRIC_AUTH_TYPE.FACIAL_RECOGNITION]), 'face')
  assert.equal(resolveEffectiveBiometricMode('auto', [BIOMETRIC_AUTH_TYPE.FINGERPRINT]), 'fingerprint')

  const iosFace = getBiometricCopy('face', true)
  assert.equal(iosFace.label, 'Face ID')
  assert.equal(iosFace.unlockedLabel, 'Face ID Verified')
  const androidFp = getBiometricCopy('fingerprint', false)
  assert.equal(androidFp.label, 'Fingerprint')
  assert.equal(androidFp.unlockedLabel, 'Unlocked')

  assert.ok(profile.includes('row-biometric-method'), 'Profile template must include Face/Fingerprint switcher')
  assert.ok(appearance.includes('row-biometric-method-appearance'), 'Appearance template must include Face/Fingerprint switcher')
})

test('No source file imports the 6,900-file @tabler/icons-react-native root barrel (prevents Windows Metro EMFILE)', () => {
  const cwd = (globalThis as any).process.cwd()
  const filesToCheck = [
    path.join(cwd, 'App.tsx'),
    path.join(cwd, 'src', 'components', 'NativeAuthScreen.tsx'),
    path.join(cwd, 'src', 'components', 'BiometricUnlockOverlay.tsx'),
    path.join(cwd, 'src', 'icons', 'TablerIcon.tsx'),
  ]
  for (const filePath of filesToCheck) {
    const content = fs.readFileSync(filePath, 'utf8')
    assert.equal(
      /from\s+['"]@tabler\/icons-react-native['"]/.test(content),
      false,
      `${path.basename(filePath)} must not import the @tabler/icons-react-native root barrel`
    )
  }
})
