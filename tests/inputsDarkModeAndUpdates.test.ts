import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { buildThemeTokens, resolveAppearance } from '../src/lib/appearance'
import { generateThemeCss } from '../src/bridge/themeTokens'
import { getUiModalsScript } from '../src/bridge/uiModals'
import {
  computeDownloadProgress,
  isDirectApkDownloadUrl,
  mapPlayInstallStatusToState,
  resolveUpdateSnapshot,
  type PlayUpdateInfoSnapshot,
} from '../src/lib/inAppUpdateState'
import type { AppReleaseMetadata } from '../src/types'

test('Centralized input system guarantees dark-mode typed text visibility, autofill & color-scheme across all themes', () => {
  const configs = [
    { style: 'liquid-glass' as const, colorScheme: 'light' as const, pureBlack: false },
    { style: 'liquid-glass' as const, colorScheme: 'dark' as const, pureBlack: false },
    { style: 'material-expressive' as const, colorScheme: 'dark' as const, pureBlack: false },
    { style: 'material-expressive' as const, colorScheme: 'dark' as const, pureBlack: true },
  ]

  for (const cfg of configs) {
    const resolved = resolveAppearance(cfg, cfg.colorScheme)
    const css = generateThemeCss(resolved)
    const expectedScheme = cfg.colorScheme === 'dark' ? 'color-scheme: dark;' : 'color-scheme: light;'

    assert.ok(css.includes(expectedScheme), `Expected ${expectedScheme} for ${cfg.style}/${cfg.colorScheme}`)
    assert.ok(css.includes('--input-bg:'), 'Missing --input-bg token')
    assert.ok(css.includes('--input-fg:'), 'Missing --input-fg token')
    assert.ok(css.includes('--input-placeholder:'), 'Missing --input-placeholder token')
    assert.ok(css.includes('--input-border:'), 'Missing --input-border token')
    assert.ok(css.includes('--input-focus-border:'), 'Missing --input-focus-border token')
    assert.ok(css.includes('--input-disabled-bg:'), 'Missing --input-disabled-bg token')
    assert.ok(css.includes('--input-readonly-bg:'), 'Missing --input-readonly-bg token')
    assert.ok(css.includes('color: var(--input-fg) !important;'), 'Typed text color must be enforced with !important')
    assert.ok(css.includes('-webkit-text-fill-color: var(--input-fg) !important;'), 'Autofill/WebKit text fill must be enforced')
    assert.ok(css.includes('input:-webkit-autofill'), 'Autofill dark-mode override must be present')
    assert.ok(css.includes('input.xp-inline-input'), 'Seamless inline input styling must be present')
    assert.ok(css.includes('--border-subtle:'), 'Missing --border-subtle token')
    assert.ok(css.includes('--border-interactive:'), 'Missing --border-interactive token')
    assert.ok(css.includes('--focus-outline:'), 'Missing --focus-outline token')
    assert.ok(css.includes('--error-outline:'), 'Missing --error-outline token')
    assert.ok(css.includes('--selected-border:'), 'Missing --selected-border token')
    assert.ok(css.includes('--surface-divider:'), 'Missing --surface-divider token')
    assert.ok(css.includes('--elevation-low:'), 'Missing --elevation-low token')
    assert.ok(css.includes('--elevation-high:'), 'Missing --elevation-high token')
    assert.ok(css.includes('--btn-surface:'), 'Missing --btn-surface token')
    assert.ok(css.includes('--btn-in-card-bg:'), 'Missing --btn-in-card-bg token')
    assert.ok(css.includes('--btn-pop-shadow:'), 'Missing --btn-pop-shadow token')
    assert.ok(css.includes('--btn-primary-shadow:'), 'Missing --btn-primary-shadow token')

    // Guarantee buttons never share the exact same background color as cards or canvas
    const tokens = buildThemeTokens(resolved)
    assert.notEqual(tokens.btnSurface, tokens.bgCanvas, `Button surface must contrast with canvas in ${cfg.style}/${cfg.colorScheme}`)
    assert.notEqual(tokens.btnInCardBg, tokens.surfaceCard, `In-card button surface must contrast with card in ${cfg.style}/${cfg.colorScheme}`)
  }

  // Verify Liquid Glass uses delicate controlled-opacity strokes rather than harsh bright white outlines
  const glassLightTokens = buildThemeTokens(resolveAppearance({ style: 'liquid-glass', colorScheme: 'light' }, 'light'))
  assert.equal(glassLightTokens.borderSubtle.includes('0.68'), false, 'Liquid Glass light borderSubtle must not use harsh 0.68 white')
  assert.equal(glassLightTokens.borderHighlight.includes('0.90'), false, 'Liquid Glass light borderHighlight must not use harsh 0.90 white')

  // Verify Material 3 Expressive uses tonal surface separation on filled cards (transparent border unless Pure Black)
  const m3DarkCss = generateThemeCss(resolveAppearance({ style: 'material-expressive', colorScheme: 'dark', pureBlack: false }, 'dark'))
  assert.ok(m3DarkCss.includes('border: 1px solid transparent !important;'), 'Material 3 filled cards must rely on tonal separation rather than outlines')
  const m3PureBlackCss = generateThemeCss(resolveAppearance({ style: 'material-expressive', colorScheme: 'dark', pureBlack: true }, 'dark'))
  assert.ok(m3PureBlackCss.includes('border: 1px solid var(--border-subtle) !important;'), 'Material 3 Pure Black must retain subtle border separation on #000000')
})

test('Shared custom modal system implements validated Late Payment Penalty Rule modal & 3-state Update modal', () => {
  const script = getUiModalsScript()

  // Penalty Rule modal checks
  assert.ok(script.includes('window.__stitchPenaltyModal'), 'Shared penalty modal missing')
  assert.ok(script.includes('value="fixed"'), 'Schema-aligned fixed penalty option missing')
  assert.ok(script.includes('value="percentage"'), 'Schema-aligned percentage penalty option missing')
  assert.ok(script.includes('value="daily"'), 'Schema-aligned daily penalty option missing')
  assert.equal(script.includes('daily_fixed'), false, 'Legacy broken daily_fixed option must not exist')
  assert.equal(script.includes('one_time_percent'), false, 'Legacy broken one_time_percent option must not exist')
  assert.ok(script.includes('Percentage penalty rate cannot exceed 100%'), 'Inline validation must exist')

  // Custom selects inside modals must be enhanced
  assert.ok(script.includes('if (sel.__xpEnhanced || (!root && sel.closest(\'#stitch-modal-root\'))) return;'))

  // Update modal checks
  assert.ok(script.includes('window.__stitchUpdateModal'), 'Shared update modal missing')
  assert.ok(script.includes('window.__stitchUpdateModalSync'), 'Live update modal sync missing')
  assert.ok(script.includes('Updating ExpenseTracker'), 'Downloading state title missing')
  assert.ok(script.includes('Update ready'), 'Ready-to-install state title missing')
  assert.ok(script.includes('Continue in Background'), 'Flexible background dismiss missing')
  assert.ok(script.includes('Install Now'), 'Explicit user install confirmation missing')
})

test('Download progress never fabricates percentages when totalBytesToDownload is unknown', () => {
  const unknown = computeDownloadProgress(0, 0)
  assert.equal(unknown.percent, null)
  assert.equal(unknown.indeterminate, true)

  const partialNoTotal = computeDownloadProgress(2 * 1024 * 1024, 0)
  assert.equal(partialNoTotal.percent, null)
  assert.equal(partialNoTotal.indeterminate, true)
  assert.equal(partialNoTotal.downloadedLabel, '2.0 MB')

  const realProgress = computeDownloadProgress(5 * 1024 * 1024, 20 * 1024 * 1024)
  assert.equal(realProgress.percent, 25)
  assert.equal(realProgress.indeterminate, false)
  assert.equal(realProgress.downloadedLabel, '5.0 MB')
  assert.equal(realProgress.totalLabel, '20.0 MB')
})

test('Update state machine handles Play Core Flexible, Immediate, Downloaded resume, and Non-Play channels', () => {
  const release: AppReleaseMetadata = {
    version: '1.0.6',
    releaseTitle: 'UX & Stability Release',
    releaseNotes: 'Input modernization and Play Core in-app updates.',
    updateType: 'native',
    isMandatory: false,
    storeUrl: 'https://github.com/btslilac/xpenseTracker/releases/download/v1.0.6/XpenseTracker-v1.0.6.apk',
    publishedAt: '2026-12-09T09:00:00Z',
  }

  // 1. Optional Play update -> Flexible flow (no browser)
  const playAvail: PlayUpdateInfoSnapshot = {
    supported: true,
    isPlayStoreInstalled: true,
    installerPackage: 'com.android.vending',
    availability: 'UPDATE_AVAILABLE',
    updateAvailable: true,
    availableVersionCode: 7,
    flexibleAllowed: true,
    immediateAllowed: true,
    installStatus: 'UNKNOWN',
  }
  const flexSnap = resolveUpdateSnapshot({
    currentVersion: '1.0.5',
    playInfo: playAvail,
    backendRelease: release,
    backendHasNewerVersion: true,
  })
  assert.equal(flexSnap.state, 'UPDATE_AVAILABLE')
  assert.equal(flexSnap.channel, 'google_play')
  assert.equal(flexSnap.flowType, 'flexible')

  // 2. Genuine mandatory critical update on Play -> Immediate flow
  const critSnap = resolveUpdateSnapshot({
    currentVersion: '1.0.5',
    playInfo: playAvail,
    backendRelease: { ...release, isMandatory: true },
    backendHasNewerVersion: true,
  })
  assert.equal(critSnap.flowType, 'immediate')
  assert.equal(critSnap.isMandatory, true)

  // 3. Play download completed in background -> INSTALL_CONFIRMATION (explicit user install)
  const readySnap = resolveUpdateSnapshot({
    currentVersion: '1.0.5',
    playInfo: { ...playAvail, installStatus: 'DOWNLOADED', bytesDownloaded: 12_000_000, totalBytesToDownload: 12_000_000 },
    backendRelease: release,
    backendHasNewerVersion: true,
  })
  assert.equal(readySnap.state, 'INSTALL_CONFIRMATION')
  assert.equal(readySnap.progress.percent, 100)

  // 4. Sideloaded / non-Play install -> Honest external_release channel
  const nonPlaySnap = resolveUpdateSnapshot({
    currentVersion: '1.0.5',
    playInfo: {
      supported: false,
      isPlayStoreInstalled: false,
      installerPackage: '',
      availability: 'UNAVAILABLE',
      updateAvailable: false,
      installStatus: 'UNKNOWN',
    },
    backendRelease: release,
    backendHasNewerVersion: true,
  })
  assert.equal(nonPlaySnap.state, 'UPDATE_AVAILABLE')
  assert.equal(nonPlaySnap.channel, 'external_release')
  assert.equal(nonPlaySnap.flowType, 'external')

  assert.equal(mapPlayInstallStatusToState('DOWNLOADING'), 'DOWNLOADING')
  assert.equal(mapPlayInstallStatusToState('DOWNLOADED'), 'DOWNLOADED')
  assert.equal(mapPlayInstallStatusToState('FAILED'), 'FAILED')

  // 5. Sideload build (-PdistributionChannel=sideload) with HTTPS .apk release -> direct_apk in-app download + install modal
  assert.equal(isDirectApkDownloadUrl(release.storeUrl), true)
  assert.equal(isDirectApkDownloadUrl('http://example.com/XpenseTracker.apk'), false)
  assert.equal(isDirectApkDownloadUrl('https://github.com/btslilac/xpenseTracker/releases/tag/v1.0.6'), false)

  const sideloadAvailableSnap = resolveUpdateSnapshot({
    currentVersion: '1.0.5',
    playInfo: {
      supported: false,
      isPlayStoreInstalled: false,
      installerPackage: '',
      buildChannel: 'sideload',
      availability: 'UNAVAILABLE',
      updateAvailable: false,
      installStatus: 'UNKNOWN',
    },
    backendRelease: release,
    backendHasNewerVersion: true,
  })
  assert.equal(sideloadAvailableSnap.state, 'UPDATE_AVAILABLE')
  assert.equal(sideloadAvailableSnap.channel, 'direct_apk')
  assert.equal(sideloadAvailableSnap.flowType, 'direct')
  assert.equal(sideloadAvailableSnap.storeUrl, release.storeUrl)

  // 6. Sideload build with cached verified APK ready -> INSTALL_CONFIRMATION (100% progress, ready for Install Now)
  const sideloadReadySnap = resolveUpdateSnapshot({
    currentVersion: '1.0.5',
    playInfo: {
      supported: false,
      isPlayStoreInstalled: false,
      installerPackage: '',
      buildChannel: 'sideload',
      availability: 'UNAVAILABLE',
      updateAvailable: false,
      installStatus: 'UNKNOWN',
    },
    backendRelease: release,
    backendHasNewerVersion: true,
    readyDirectApkVersion: 'v1.0.6',
    readyDirectApkBytes: 34 * 1024 * 1024,
  })
  assert.equal(sideloadReadySnap.state, 'INSTALL_CONFIRMATION')
  assert.equal(sideloadReadySnap.channel, 'direct_apk')
  assert.equal(sideloadReadySnap.flowType, 'direct')
  assert.equal(sideloadReadySnap.progress.percent, 100)
  assert.equal(sideloadReadySnap.progress.totalLabel, '34.0 MB')
})

test('AndroidManifest does not declare restricted REQUEST_INSTALL_PACKAGES permission', () => {
  const cwd = (globalThis as any).process.cwd()
  const manifestPath = path.join(cwd, 'android', 'app', 'src', 'main', 'AndroidManifest.xml')
  const manifest = fs.readFileSync(manifestPath, 'utf8')
  assert.equal(
    manifest.includes('REQUEST_INSTALL_PACKAGES'),
    false,
    'Google Play self-updates must NOT declare REQUEST_INSTALL_PACKAGES in main manifest'
  )

  const sideloadManifestPath = path.join(cwd, 'android', 'app', 'src', 'sideload', 'AndroidManifest.xml')
  const sideloadManifest = fs.readFileSync(sideloadManifestPath, 'utf8')
  assert.equal(
    sideloadManifest.includes('android.permission.REQUEST_INSTALL_PACKAGES'),
    true,
    'Sideload overlay manifest must declare REQUEST_INSTALL_PACKAGES for direct in-app APK installer'
  )

  const gradlePath = path.join(cwd, 'android', 'app', 'build.gradle')
  const gradleText = fs.readFileSync(gradlePath, 'utf8')
  assert.ok(gradleText.includes('DISTRIBUTION_CHANNEL'), 'build.gradle must expose BuildConfig.DISTRIBUTION_CHANNEL')
  assert.ok(gradleText.includes("src/sideload/AndroidManifest.xml"), 'build.gradle must conditionally merge sideload manifest')

  const workflowPath = path.join(cwd, '.github', 'workflows', 'release-update.yml')
  const workflowText = fs.readFileSync(workflowPath, 'utf8')
  assert.ok(workflowText.includes('-PdistributionChannel=sideload'), 'Release APK job must pass -PdistributionChannel=sideload')
  assert.ok(workflowText.includes('-PdistributionChannel=play'), 'Play Store AAB job must pass -PdistributionChannel=play')
})
