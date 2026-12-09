import { NativeEventEmitter, NativeModules, Platform } from 'react-native'
import type { PlayUpdateInfoSnapshot } from '../lib/inAppUpdateState'

export type PlayInstallStateEvent = {
  status: PlayUpdateInfoSnapshot['installStatus']
  bytesDownloaded: number
  totalBytesToDownload: number
  installErrorCode: number
}

type NativeInAppUpdateModule = {
  getDistributionInfo: () => Promise<{
    installerPackage: string
    isPlayStoreInstalled: boolean
    packageName: string
  }>
  checkPlayUpdate: () => Promise<PlayUpdateInfoSnapshot>
  startFlexibleUpdate: () => Promise<{ status: string; resultCode?: number }>
  startImmediateUpdate: () => Promise<{ status: string; resultCode?: number }>
  completeFlexibleUpdate: () => Promise<boolean>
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
