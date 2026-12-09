import type { AppReleaseMetadata } from '../types'

export type UpdateLifecycleState =
  | 'IDLE'
  | 'CHECKING'
  | 'UPDATE_AVAILABLE'
  | 'UPDATE_PROMPT_VISIBLE'
  | 'USER_ACCEPTED'
  | 'PENDING'
  | 'DOWNLOADING'
  | 'DOWNLOADED'
  | 'INSTALL_CONFIRMATION'
  | 'INSTALLING'
  | 'INSTALLED'
  | 'FAILED'
  | 'UNAVAILABLE'

export type UpdateDistributionChannel = 'google_play' | 'external_release' | 'none'

export type PlayUpdateInfoSnapshot = {
  supported: boolean
  isPlayStoreInstalled: boolean
  installerPackage?: string
  availability: 'UNKNOWN' | 'UPDATE_NOT_AVAILABLE' | 'UPDATE_AVAILABLE' | 'IN_PROGRESS' | 'UNAVAILABLE'
  updateAvailable: boolean
  availableVersionCode?: number
  flexibleAllowed?: boolean
  immediateAllowed?: boolean
  installStatus: 'UNKNOWN' | 'PENDING' | 'DOWNLOADING' | 'DOWNLOADED' | 'INSTALLING' | 'INSTALLED' | 'FAILED' | 'CANCELED'
  bytesDownloaded?: number
  totalBytesToDownload?: number
  updatePriority?: number
  stalenessDays?: number | null
  errorMessage?: string
}

export type DownloadProgressView = {
  percent: number | null
  bytesDownloaded: number
  totalBytesToDownload: number
  downloadedLabel: string | null
  totalLabel: string | null
  indeterminate: boolean
}

export type UpdateUiSnapshot = {
  state: UpdateLifecycleState
  channel: UpdateDistributionChannel
  flowType: 'flexible' | 'immediate' | 'external'
  currentVersion: string
  availableVersion: string
  availableVersionCode?: number
  releaseTitle: string
  releaseNotes: string
  isMandatory: boolean
  storeUrl?: string
  progress: DownloadProgressView
  statusMessage: string
  installerPackage?: string
}

function formatMegabytes(bytes: number): string {
  const mb = bytes / (1024 * 1024)
  if (mb < 0.1) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`
  }
  return `${mb.toFixed(1)} MB`
}

/**
 * Computes real download progress from Play Core install state.
 * Never fabricates percentages: when `totalBytesToDownload <= 0`, `percent` is `null`
 * and `indeterminate` is `true`.
 */
export function computeDownloadProgress(
  bytesDownloaded = 0,
  totalBytesToDownload = 0
): DownloadProgressView {
  const dl = Math.max(0, Number(bytesDownloaded) || 0)
  const total = Math.max(0, Number(totalBytesToDownload) || 0)

  if (total <= 0) {
    return {
      percent: null,
      bytesDownloaded: dl,
      totalBytesToDownload: 0,
      downloadedLabel: dl > 0 ? formatMegabytes(dl) : null,
      totalLabel: null,
      indeterminate: true,
    }
  }

  const clampedDl = Math.min(dl, total)
  const percent = Math.min(100, Math.max(0, Math.round((clampedDl / total) * 100)))
  return {
    percent,
    bytesDownloaded: clampedDl,
    totalBytesToDownload: total,
    downloadedLabel: formatMegabytes(clampedDl),
    totalLabel: formatMegabytes(total),
    indeterminate: false,
  }
}

export function mapPlayInstallStatusToState(
  status?: PlayUpdateInfoSnapshot['installStatus']
): UpdateLifecycleState {
  switch (status) {
    case 'PENDING':
      return 'PENDING'
    case 'DOWNLOADING':
      return 'DOWNLOADING'
    case 'DOWNLOADED':
      return 'DOWNLOADED'
    case 'INSTALLING':
      return 'INSTALLING'
    case 'INSTALLED':
      return 'INSTALLED'
    case 'FAILED':
      return 'FAILED'
    case 'CANCELED':
      return 'UPDATE_AVAILABLE'
    default:
      return 'IDLE'
  }
}

export function resolveUpdateSnapshot(params: {
  currentVersion: string
  playInfo?: PlayUpdateInfoSnapshot | null
  backendRelease?: AppReleaseMetadata | null
  backendHasNewerVersion?: boolean
}): UpdateUiSnapshot {
  const { currentVersion, playInfo, backendRelease, backendHasNewerVersion } = params
  const releaseTitle = backendRelease?.releaseTitle || 'New version available'
  const releaseNotes = backendRelease?.releaseNotes || 'Improvements, security fixes, and stability enhancements.'
  const isMandatory = Boolean(backendRelease?.isMandatory)
  const progress = computeDownloadProgress(playInfo?.bytesDownloaded, playInfo?.totalBytesToDownload)

  // 1. Play Core already finished downloading (e.g., completed in background or prior session)
  if (playInfo?.supported && playInfo.installStatus === 'DOWNLOADED') {
    return {
      state: 'INSTALL_CONFIRMATION',
      channel: 'google_play',
      flowType: 'flexible',
      currentVersion,
      availableVersion: backendRelease?.version || (playInfo.availableVersionCode ? `build ${playInfo.availableVersionCode}` : 'latest'),
      availableVersionCode: playInfo.availableVersionCode,
      releaseTitle,
      releaseNotes,
      isMandatory,
      progress: computeDownloadProgress(
        playInfo.totalBytesToDownload || playInfo.bytesDownloaded || 1,
        playInfo.totalBytesToDownload || playInfo.bytesDownloaded || 1
      ),
      statusMessage: 'ExpenseTracker has downloaded the latest version and is ready to install.',
      installerPackage: playInfo.installerPackage,
    }
  }

  // 2. Play Core download already in progress
  if (playInfo?.supported && (playInfo.installStatus === 'DOWNLOADING' || playInfo.installStatus === 'PENDING')) {
    const state = playInfo.installStatus === 'DOWNLOADING' ? 'DOWNLOADING' : 'PENDING'
    return {
      state,
      channel: 'google_play',
      flowType: 'flexible',
      currentVersion,
      availableVersion: backendRelease?.version || (playInfo.availableVersionCode ? `build ${playInfo.availableVersionCode}` : 'latest'),
      availableVersionCode: playInfo.availableVersionCode,
      releaseTitle,
      releaseNotes,
      isMandatory,
      progress,
      statusMessage: state === 'DOWNLOADING'
        ? (progress.percent !== null ? `Downloading via Google Play (${progress.percent}%)…` : 'Downloading update via Google Play…')
        : 'Waiting for Google Play to begin download…',
      installerPackage: playInfo.installerPackage,
    }
  }

  // 3. Google Play Core reports an update available
  if (playInfo?.supported && playInfo.updateAvailable) {
    const useImmediate = isMandatory && Boolean(playInfo.immediateAllowed)
    return {
      state: 'UPDATE_AVAILABLE',
      channel: 'google_play',
      flowType: useImmediate ? 'immediate' : 'flexible',
      currentVersion,
      availableVersion: backendRelease?.version || (playInfo.availableVersionCode ? `build ${playInfo.availableVersionCode}` : 'latest'),
      availableVersionCode: playInfo.availableVersionCode,
      releaseTitle,
      releaseNotes,
      isMandatory: useImmediate,
      progress: computeDownloadProgress(0, 0),
      statusMessage: useImmediate
        ? 'A critical update is available through Google Play.'
        : 'Update downloads inside ExpenseTracker via Google Play while you continue working.',
      installerPackage: playInfo.installerPackage,
    }
  }

  // 4. Non-Play installation (e.g. sideloaded / GitHub Release APK) with newer release in Supabase
  if (backendHasNewerVersion && backendRelease) {
    return {
      state: 'UPDATE_AVAILABLE',
      channel: 'external_release',
      flowType: 'external',
      currentVersion,
      availableVersion: backendRelease.version,
      releaseTitle,
      releaseNotes,
      isMandatory,
      storeUrl: backendRelease.storeUrl,
      progress: computeDownloadProgress(0, 0),
      statusMessage: playInfo?.isPlayStoreInstalled
        ? 'New release published; waiting for Google Play rollout availability on this device.'
        : 'This build was installed outside Google Play, so Google Play In-App Updates are unavailable. Install from the official verified release channel.',
      installerPackage: playInfo?.installerPackage,
    }
  }

  return {
    state: playInfo?.supported ? 'IDLE' : 'UNAVAILABLE',
    channel: playInfo?.isPlayStoreInstalled ? 'google_play' : 'none',
    flowType: 'flexible',
    currentVersion,
    availableVersion: currentVersion,
    releaseTitle: '',
    releaseNotes: '',
    isMandatory: false,
    progress: computeDownloadProgress(0, 0),
    statusMessage: `You are running the latest version (v${currentVersion}).`,
    installerPackage: playInfo?.installerPackage,
  }
}
