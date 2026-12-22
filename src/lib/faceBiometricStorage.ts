import AsyncStorage from '@react-native-async-storage/async-storage'
import { File } from 'expo-file-system'
import { requireOptionalNativeModule } from 'expo-modules-core'
import * as jpeg from 'jpeg-js'
import {
  FACE_EMBEDDING_DIM,
  FACE_TEMPLATE_STORAGE_PREFIX,
  type EnrolledFaceTemplate,
  type RawRgbaFrame,
} from './faceRecognitionEngine'

const BASE64_LOOKUP = (() => {
  const table = new Int16Array(256).fill(-1)
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  for (let i = 0; i < chars.length; i++) {
    table[chars.charCodeAt(i)] = i
  }
  table['-'.charCodeAt(0)] = 62
  table['_'.charCodeAt(0)] = 63
  return table
})()

export function isNativeFrontCameraAvailable(): boolean {
  try {
    return Boolean(requireOptionalNativeModule('ExpoCamera'))
  } catch {
    return false
  }
}

export function base64ToUint8Array(base64Input: string): Uint8Array {
  const cleaned = base64Input.replace(/^data:[^;]+;base64,/, '').replace(/[\r\n\s]/g, '')
  let validLen = cleaned.length
  while (validLen > 0 && cleaned[validLen - 1] === '=') {
    validLen--
  }
  const byteLength = Math.floor((validLen * 3) / 4)
  const out = new Uint8Array(byteLength)

  let outIdx = 0
  let buffer = 0
  let bits = 0
  for (let i = 0; i < validLen; i++) {
    const val = BASE64_LOOKUP[cleaned.charCodeAt(i) & 0xff]
    if (val < 0) continue
    buffer = (buffer << 6) | val
    bits += 6
    if (bits >= 8) {
      bits -= 8
      if (outIdx < byteLength) {
        out[outIdx++] = (buffer >> bits) & 0xff
      }
    }
  }
  return outIdx === byteLength ? out : out.subarray(0, outIdx)
}

export function decodeJpegBase64ToRgba(base64Jpeg: string): RawRgbaFrame {
  const bytes = base64ToUint8Array(base64Jpeg)
  const decoded = jpeg.decode(bytes, {
    useTArray: true,
    formatAsRGBA: true,
    maxMemoryUsageInMB: 64,
  })
  return {
    width: decoded.width,
    height: decoded.height,
    data: decoded.data as Uint8Array,
  }
}

/**
 * Immediately deletes transient camera cache files so raw face images never remain on disk.
 */
export function purgeTransientCameraFile(uri?: string | null): void {
  if (!uri || !uri.startsWith('file://')) return
  try {
    const f = new File(uri)
    if (f.exists) {
      f.delete()
    }
  } catch {
    // Ignore transient cleanup failure
  }
}

function getStorageKey(accountId?: string | null): string {
  const cleanId = String(accountId || 'default').trim() || 'default'
  return `${FACE_TEMPLATE_STORAGE_PREFIX}${cleanId}`
}

export async function loadEnrolledFaceTemplate(
  accountId?: string | null
): Promise<EnrolledFaceTemplate | null> {
  try {
    const raw = await AsyncStorage.getItem(getStorageKey(accountId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as EnrolledFaceTemplate
    if (
      parsed &&
      parsed.version === 1 &&
      Array.isArray(parsed.centroid) &&
      parsed.centroid.length === FACE_EMBEDDING_DIM &&
      Array.isArray(parsed.samples) &&
      parsed.samples.length > 0
    ) {
      return parsed
    }
    return null
  } catch {
    return null
  }
}

export async function saveEnrolledFaceTemplate(
  template: EnrolledFaceTemplate
): Promise<void> {
  await AsyncStorage.setItem(
    getStorageKey(template.accountId),
    JSON.stringify(template)
  )
}

export async function clearEnrolledFaceTemplate(
  accountId?: string | null
): Promise<void> {
  await AsyncStorage.removeItem(getStorageKey(accountId)).catch(() => {})
}
