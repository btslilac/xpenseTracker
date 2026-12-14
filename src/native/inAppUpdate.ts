import { NativeEventEmitter, NativeModules, Platform } from 'react-native'
import type { BuildDistributionChannel, PlayUpdateInfoSnapshot } from '../lib/inAppUpdateState'

export type PlayInstallStateEvent = {
  status: PlayUpdateInfoSnapshot['installStatus']
  bytesDownloaded: number
  totalBytesToDownload: number
  installErrorCode: number
}

export type NativeDistributionInfo = {
  installerPackage: string
  isPlayStoreInstalled: boolean
  packageName: string
  buildChannel: BuildDistributionChannel
  canRequestPackageInstalls: boolean
}

type NativeInAppUpdateModule = {
  getDistributionInfo: () => Promise<{
    installerPackage: string
    isPlayStoreInstalled: boolean
    packageName: string
    buildChannel?: string
    canRequestPackageInstalls?: boolean
  }>
  checkPlayUpdate: () => Promise<PlayUpdateInfoSnapshot>
  startFlexibleUpdate: () => Promise<{ status: string; resultCode?: number }>
  startImmediateUpdate: () => Promise<{ status: string; resultCode?: number }>
  completeFlexibleUpdate: () => Promise<boolean>
  installDownloadedApk?: (contentUri: string) => Promise<{ status: 'LAUNCHED' | 'PERMISSION_REQUIRED' }>
  unregisterListener: () => void
}

const nativeModule: NativeInAppUpdateModule | null =
  Platform.OS === 'android' && NativeModules.InAppUpdateModule
    ? (NativeModules.InAppUpdateModule as NativeInAppUpdateModule)
    : null

const emitter = nativeModule ? new NativeEventEmitter(nativeModule as any) : null

export function isNativePlayUpdateSupported(): boolean {
  return Boolean(nativeModule)
}

export async function checkNativePlayUpdate(): Promise<PlayUpdateInfoSnapshot> {
  if (!nativeModule) {
    return {
      supported: false,
      isPlayStoreInstalled: false,
      installerPackage: '',
      availability: 'UNAVAILABLE',
      updateAvailable: false,
      installStatus: 'UNKNOWN',
      errorMessage: Platform.OS === 'android' ? 'Native Play Core module not linked.' : 'Android Play Core only.',
    }
  }
  try {
    return await nativeModule.checkPlayUpdate()
  } catch (err: any) {
    return {
      supported: false,
      isPlayStoreInstalled: false,
      availability: 'UNAVAILABLE',
      updateAvailable: false,
      installStatus: 'UNKNOWN',
      errorMessage: err?.message || 'Unable to query Google Play Core.',
    }
  }
}

export async function startNativeFlexibleUpdate(): Promise<{ status: string; resultCode?: number }> {
  if (!nativeModule) {
    throw new Error('Google Play In-App Updates are unavailable on this build.')
  }
  return nativeModule.startFlexibleUpdate()
}

export async function startNativeImmediateUpdate(): Promise<{ status: string; resultCode?: number }> {
  if (!nativeModule) {
    throw new Error('Google Play In-App Updates are unavailable on this build.')
  }
  return nativeModule.startImmediateUpdate()
}

export async function getNativeDistributionInfo(): Promise<NativeDistributionInfo> {
  if (!nativeModule) {
    return {
      installerPackage: '',
      isPlayStoreInstalled: false,
      packageName: 'com.xpensetracker',
      buildChannel: 'play',
      canRequestPackageInstalls: false,
    }
  }
  try {
    const info = await nativeModule.getDistributionInfo()
    return {
      installerPackage: info.installerPackage || '',
      isPlayStoreInstalled: Boolean(info.isPlayStoreInstalled),
      packageName: info.packageName || 'com.xpensetracker',
      buildChannel: info.buildChannel === 'sideload' ? 'sideload' : 'play',
      canRequestPackageInstalls: Boolean(info.canRequestPackageInstalls),
    }
  } catch {
    return {
      installerPackage: '',
      isPlayStoreInstalled: false,
      packageName: 'com.xpensetracker',
      buildChannel: 'play',
      canRequestPackageInstalls: false,
    }
  }
}

export async function installNativeDownloadedApk(
  contentUri: string
): Promise<{ status: 'LAUNCHED' | 'PERMISSION_REQUIRED' } | null> {
  if (!nativeModule || typeof nativeModule.installDownloadedApk !== 'function') {
    return null
  }
  return nativeModule.installDownloadedApk(contentUri)
}

export async function completeNativeFlexibleUpdate(): Promise<boolean> {
  if (!nativeModule) {
    throw new Error('Google Play In-App Updates are unavailable on this build.')
  }
  return nativeModule.completeFlexibleUpdate()
}

export function addNativePlayUpdateListener(
  listener: (event: PlayInstallStateEvent) => void
): () => void {
  if (!emitter) return () => {}
  const sub = emitter.addListener('InAppUpdateStateChanged', (event: any) => {
    listener(event as PlayInstallStateEvent)
  })
  return () => {
    sub.remove()
  }
}

export function unregisterNativePlayUpdateListener(): void {
  try {
    nativeModule?.unregisterListener()
  } catch {
    // ignore cleanup errors
  }
}
