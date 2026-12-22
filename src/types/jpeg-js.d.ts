declare module 'jpeg-js' {
  export function decode(
    jpegData: ArrayBufferLike | Uint8Array,
    opts?: {
      useTArray?: boolean
      colorTransform?: boolean
      formatAsRGBA?: boolean
      tolerantDecoding?: boolean
      maxResolutionInMP?: number
      maxMemoryUsageInMB?: number
    }
  ): {
    width: number
    height: number
    data: Uint8Array
  }
}
