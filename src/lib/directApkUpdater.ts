import { Platform } from 'react-native'
import { Directory, File, Paths, type DownloadTask } from 'expo-file-system'
import * as IntentLauncher from 'expo-intent-launcher'
import {
  computeDownloadProgress,
  isDirectApkDownloadUrl,
  type DownloadProgressView,
} from './inAppUpdateState'
import { getNativeDistributionInfo, installNativeDownloadedApk } from '../native/inAppUpdate'

const MIN_VALID_APK_BYTES = 100 * 1024 // 100 KB minimum sanity guard against captive-portal HTML responses
const PROGRESS_EMIT_INTERVAL_MS = 110

const FLAG_GRANT_READ_URI_PERMISSION = 0x00000001
const FLAG_ACTIVITY_NEW_TASK = 0x10000000

export type CachedDirectApk = {
  version: string
  fileUri: string
  contentUri: string
  sizeBytes: number
}

export type DirectApkInstallResult = {
  status: 'LAUNCHED' | 'PERMISSION_REQUIRED'
}

let activeDownloadTask: DownloadTask | null = null
let activeDownloadVersion: string | null = null

function sanitizeVersionTag(version: string): string {
  return String(version || '')
    .trim()
    .replace(/^v/i, '')
    .replace(/[^0-9A-Za-z._-]/g, '_')
}

function getUpdatesDirectory(): Directory {
  const dir = new Directory(Paths.cache, 'app-updates')
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true })
  }
  return dir
}

function getApkFileForVersion(version: string): File {
  const clean = sanitizeVersionTag(version)
  return new File(getUpdatesDirectory(), `XpenseTracker-v${clean}.apk`)
}

function getTempApkFileForVersion(version: string): File {
  const clean = sanitizeVersionTag(version)
  return new File(getUpdatesDirectory(), `XpenseTracker-v${clean}.apk.part`)
}

function pruneOlderCachedApks(keepFileName: string): void {
  try {
    const dir = getUpdatesDirectory()
    if (!dir.exists) return
    const entries = dir.list()
    for (const entry of entries) {
      if (entry instanceof File && entry.name !== keepFileName) {
        try {
          entry.delete()
        } catch {
          // Ignore individual cleanup errors
        }
      }
    }
  } catch {
    // Non-fatal cache cleanup
  }
}

export function isDirectApkDownloadActive(): boolean {
  return activeDownloadTask !== null
}

export function getCachedDirectApk(version?: string | null): CachedDirectApk | null {
  if (Platform.OS !== 'android') return null
  const clean = sanitizeVersionTag(version || '')
  if (!clean) return null
  try {
    const apkFile = getApkFileForVersion(clean)
    if (!apkFile.exists) return null
    const sizeBytes = Number(apkFile.size) || 0
    if (sizeBytes < MIN_VALID_APK_BYTES) {
      try {
        apkFile.delete()
      } catch {
        // Ignore corrupt partial cleanup failure
      }
      return null
    }
    return {
      version: clean,
      fileUri: apkFile.uri,
      contentUri: apkFile.contentUri,
      sizeBytes,
    }
  } catch {
    return null
  }
}

export function cancelDirectApkDownload(): void {
  const task = activeDownloadTask
  activeDownloadTask = null
  activeDownloadVersion = null
  if (task) {
    try {
      task.cancel()
      task.release()
    } catch {
      // Ignore cancellation errors
    }
  }
}

export async function downloadDirectApkUpdate(params: {
  url: string
  version: string
  onProgress?: (progress: DownloadProgressView) => void
}): Promise<CachedDirectApk> {
  if (Platform.OS !== 'android') {
    throw new Error('Direct APK updates are supported on Android devices only.')
  }

  const dist = await getNativeDistributionInfo()
  if (dist.buildChannel !== 'sideload') {
    throw new Error('Direct APK installation is disabled on Google Play Store builds.')
  }

  const targetUrl = String(params.url || '').trim()
  if (!isDirectApkDownloadUrl(targetUrl)) {
    throw new Error('Release URL is not a valid HTTPS APK package.')
  }

  const cleanVersion = sanitizeVersionTag(params.version)
  if (!cleanVersion) {
    throw new Error('Missing target update version.')
  }

  const existing = getCachedDirectApk(cleanVersion)
  if (existing) {
    params.onProgress?.(computeDownloadProgress(existing.sizeBytes, existing.sizeBytes))
    return existing
  }

  if (activeDownloadTask && activeDownloadVersion === cleanVersion) {
    throw new Error('This update is already downloading.')
  }
  if (activeDownloadTask) {
    cancelDirectApkDownload()
  }

  const tempFile = getTempApkFileForVersion(cleanVersion)
  const finalFile = getApkFileForVersion(cleanVersion)

  if (tempFile.exists) {
    try {
      tempFile.delete()
    } catch {
      // Ignore stale partial delete error
    }
  }

  let lastEmitTs = 0
  let lastPercent: number | null = null

  const task = File.createDownloadTask(targetUrl, tempFile, {
    headers: {
      Accept: 'application/vnd.android.package-archive, application/octet-stream, */*',
    },
    onProgress: ({ bytesWritten, totalBytes }) => {
      const now = Date.now()
      const total = totalBytes > 0 ? totalBytes : 0
      const view = computeDownloadProgress(bytesWritten, total)
      const isComplete = total > 0 && bytesWritten >= total
      const percentChanged = view.percent !== null && view.percent !== lastPercent
      if (isComplete || now - lastEmitTs >= PROGRESS_EMIT_INTERVAL_MS || (percentChanged && now - lastEmitTs >= 60)) {
        lastEmitTs = now
        lastPercent = view.percent
        params.onProgress?.(view)
      }
    },
  })

  activeDownloadTask = task
  activeDownloadVersion = cleanVersion

  try {
    params.onProgress?.(computeDownloadProgress(0, 0))
    const downloaded = await task.downloadAsync()
    if (!downloaded || !tempFile.exists) {
      throw new Error('Update download was interrupted before completion.')
    }

    const finalBytes = Number(tempFile.size) || 0
    if (finalBytes < MIN_VALID_APK_BYTES) {
      try {
        tempFile.delete()
      } catch {
        // Ignore cleanup failure
      }
      throw new Error('Downloaded package was incomplete or blocked by a network portal. Check your connection and try again.')
    }

    if (finalFile.exists) {
      finalFile.delete()
    }
    await tempFile.move(finalFile)
    pruneOlderCachedApks(finalFile.name)

    const resolvedSize = Number(finalFile.size) || finalBytes
    params.onProgress?.(computeDownloadProgress(resolvedSize, resolvedSize))

    return {
      version: cleanVersion,
      fileUri: finalFile.uri,
      contentUri: finalFile.contentUri,
      sizeBytes: resolvedSize,
    }
  } finally {
    if (activeDownloadTask === task) {
      activeDownloadTask = null
      activeDownloadVersion = null
    }
    try {
      task.release()
    } catch {
      // Ignore release errors
    }
  }
}

export async function installDirectApkUpdate(version: string): Promise<DirectApkInstallResult> {
  if (Platform.OS !== 'android') {
    throw new Error('Direct APK installation is supported on Android devices only.')
  }

  const dist = await getNativeDistributionInfo()
  if (dist.buildChannel !== 'sideload') {
    throw new Error('Direct APK installation is disabled on Google Play Store builds.')
  }

  const cached = getCachedDirectApk(version)
  if (!cached || !cached.contentUri) {
    throw new Error('Downloaded update package was not found in cache. Please download it again.')
  }

  // Prefer native Kotlin installer bridge (handles Android 8+ canRequestPackageInstalls settings prompt cleanly)
  const nativeResult = await installNativeDownloadedApk(cached.contentUri)
  if (nativeResult) {
    return nativeResult
  }

  // Fallback to Expo IntentLauncher using FileProvider content:// URI
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: cached.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK,
  })
  return { status: 'LAUNCHED' }
}
