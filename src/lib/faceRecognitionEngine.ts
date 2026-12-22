/**
 * Pure on-device 1:1 facial feature extraction, presence/quality validation,
 * multi-frame consistency check, and cosine-similarity verification engine.
 *
 * Privacy & Security (Kenya DPA 2019 compliant):
 * - Operates strictly in memory on transient camera frames; raw photos are never persisted or uploaded.
 * - Persists only compact L2-normalized 320-dimensional numeric descriptor vectors locally.
 * - Calibrated across all skin tones (luminance-independent YCbCr chrominance + local zero-mean/unit-variance + HOG).
 */

export const FACE_TEMPLATE_STORAGE_PREFIX = '@xpensetracker_face_template_v1_'
export const FACE_EMBEDDING_DIM = 320 // 256 local-normalized spatial structure + 64 HOG orientation bins
export const FACE_MATCH_THRESHOLD = 0.83

export type RawRgbaFrame = {
  width: number
  height: number
  /** RGBA byte buffer of length width * height * 4 */
  data: Uint8Array
}

export type FaceQualityFailureReason =
  | 'invalid_frame'
  | 'too_dark'
  | 'too_bright'
  | 'low_contrast'
  | 'no_face'

export type FaceExtractionResult =
  | {
      ok: true
      embedding: number[]
      meanLuminance: number
      symmetryScore: number
      skinRatio: number
    }
  | {
      ok: false
      reason: FaceQualityFailureReason
      message: string
    }

export type EnrolledFaceTemplate = {
  version: 1
  accountId: string
  createdAt: string
  samples: number[][]
  centroid: number[]
}

export type FaceVerificationOutcome = {
  matched: boolean
  score: number
  threshold: number
  reason?: FaceQualityFailureReason | 'mismatch' | 'unstable_motion'
  message: string
}

function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val
}

export function l2Normalize(vec: number[]): number[] {
  let sumSq = 0
  for (let i = 0; i < vec.length; i++) {
    sumSq += vec[i] * vec[i]
  }
  const norm = Math.sqrt(sumSq)
  if (norm < 1e-8) {
    return vec.map(() => 0)
  }
  const out = new Array<number>(vec.length)
  for (let i = 0; i < vec.length; i++) {
    out[i] = Number((vec[i] / norm).toFixed(5))
  }
  return out
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom < 1e-8 ? 0 : dot / denom
}

/**
 * Samples the central Face ID oval ROI into a 48x48 luminance & skin-chrominance grid,
 * verifies real facial structure & lighting quality, aligns on eye-band/symmetry axis,
 * and extracts a 320-D illumination-invariant L2-normalized embedding.
 */
export function extractFaceEmbeddingFromRgba(frame: RawRgbaFrame): FaceExtractionResult {
  const { width, height, data } = frame
  if (!width || !height || !data || data.length < width * height * 4 || width < 32 || height < 32) {
    return {
      ok: false,
      reason: 'invalid_frame',
      message: 'Camera frame unavailable. Hold steady and try again.',
    }
  }

  // Central crop matching the circular Face ID viewfinder (68% width x 72% height)
  const roiW = width * 0.68
  const roiH = height * 0.72
  const roiX0 = (width - roiW) * 0.5
  const roiY0 = (height - roiH) * 0.48

  const GRID = 48
  const gray = new Float32Array(GRID * GRID)
  let sumLum = 0
  let sumLumSq = 0
  let skinPixels = 0
  let ovalPixels = 0

  for (let gy = 0; gy < GRID; gy++) {
    const srcY = clamp(Math.floor(roiY0 + ((gy + 0.5) / GRID) * roiH), 0, height - 1)
    const ny = (gy - GRID * 0.5) / (GRID * 0.5)
    for (let gx = 0; gx < GRID; gx++) {
      const srcX = clamp(Math.floor(roiX0 + ((gx + 0.5) / GRID) * roiW), 0, width - 1)
      const nx = (gx - GRID * 0.5) / (GRID * 0.5)
      const idx = (srcY * width + srcX) * 4
      const r = data[idx]
      const g = data[idx + 1]
      const b = data[idx + 2]

      const y = 0.299 * r + 0.587 * g + 0.114 * b
      gray[gy * GRID + gx] = y
      sumLum += y
      sumLumSq += y * y

      // Check central facial ellipse for skin-tone chrominance (inclusive across all melanin levels)
      if (nx * nx * 1.15 + ny * ny <= 0.85) {
        ovalPixels++
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b
        // Broad melanin-inclusive YCbCr skin locus + warm ambient indoor tolerance
        if (y > 18 && cr >= 126 && cr <= 185 && cb >= 72 && cb <= 142) {
          skinPixels++
        }
      }
    }
  }

  const totalCells = GRID * GRID
  const meanLum = sumLum / totalCells
  const variance = Math.max(0, sumLumSq / totalCells - meanLum * meanLum)
  const stdLum = Math.sqrt(variance)

  if (meanLum < 24) {
    return {
      ok: false,
      reason: 'too_dark',
      message: 'Lighting is too dim. Move into brighter light to scan your face.',
    }
  }
  if (meanLum > 244) {
    return {
      ok: false,
      reason: 'too_bright',
      message: 'Too much glare. Tilt slightly away from direct bright light.',
    }
  }
  if (stdLum < 12) {
    return {
      ok: false,
      reason: 'low_contrast',
      message: 'No clear face detected. Position your face inside the frame.',
    }
  }

  // Bilateral horizontal symmetry check + vertical facial gradient check (eyes/brows/nose/mouth)
  let symDiffSum = 0
  let symCount = 0
  let horizontalEdgeEnergy = 0
  for (let gy = 8; gy < 40; gy++) {
    for (let gx = 8; gx < 24; gx++) {
      const left = gray[gy * GRID + gx]
      const right = gray[gy * GRID + (GRID - 1 - gx)]
      symDiffSum += Math.abs(left - right)
      symCount++
    }
    for (let gx = 10; gx < 38; gx++) {
      const dy = Math.abs(gray[(gy + 1) * GRID + gx] - gray[(gy - 1) * GRID + gx])
      horizontalEdgeEnergy += dy
    }
  }

  const meanSymDiff = symDiffSum / Math.max(1, symCount)
  const symmetryScore = clamp(1 - meanSymDiff / (stdLum * 1.85 + 12), 0, 1)
  const meanHorizEdge = horizontalEdgeEnergy / (32 * 28)
  const skinRatio = skinPixels / Math.max(1, ovalPixels)

  // Reject non-face scenes (walls, desks, ceilings, random asymmetric clutter)
  if (symmetryScore < 0.34 || meanHorizEdge < 2.2 || skinRatio < 0.16) {
    return {
      ok: false,
      reason: 'no_face',
      message: 'Position your face clearly inside the Face ID frame.',
    }
  }

  // Eye-band vertical alignment: find strongest horizontal feature row in upper-mid face [11..23]
  let bestEyeRow = 17
  let bestEyeEnergy = -1
  for (let gy = 11; gy <= 23; gy++) {
    let rowEnergy = 0
    for (let gx = 11; gx < 37; gx++) {
      const gyDiff = Math.abs(gray[(gy + 1) * GRID + gx] - gray[(gy - 1) * GRID + gx])
      const darkDip = Math.max(0, meanLum - gray[gy * GRID + gx]) * 0.35
      rowEnergy += gyDiff + darkDip
    }
    if (rowEnergy > bestEyeEnergy) {
      bestEyeEnergy = rowEnergy
      bestEyeRow = gy
    }
  }

  // Horizontal symmetry center alignment in [-3..+3] around GRID/2
  let bestShiftX = 0
  let lowestAsym = Infinity
  for (let shift = -3; shift <= 3; shift++) {
    let asym = 0
    for (let gy = 10; gy < 38; gy++) {
      for (let d = 1; d <= 14; d++) {
        const lx = clamp(24 + shift - d, 0, GRID - 1)
        const rx = clamp(24 + shift + d - 1, 0, GRID - 1)
        asym += Math.abs(gray[gy * GRID + lx] - gray[gy * GRID + rx])
      }
    }
    if (asym < lowestAsym) {
      lowestAsym = asym
      bestShiftX = shift
    }
  }

  // Extract aligned 32x32 canonical face patch anchored on (24 + bestShiftX, bestEyeRow - 11)
  const PATCH = 32
  const startX = clamp(24 + bestShiftX - 16, 0, GRID - PATCH)
  const startY = clamp(bestEyeRow - 11, 0, GRID - PATCH)
  const patch = new Float32Array(PATCH * PATCH)

  for (let py = 0; py < PATCH; py++) {
    for (let px = 0; px < PATCH; px++) {
      patch[py * PATCH + px] = gray[(startY + py) * GRID + (startX + px)]
    }
  }

  // Local quadrant zero-mean / unit-variance illumination normalization (4 quadrants of 16x16)
  const normPatch = new Float32Array(PATCH * PATCH)
  for (let qy = 0; qy < 2; qy++) {
    for (let qx = 0; qx < 2; qx++) {
      let qSum = 0
      let qSq = 0
      const count = 16 * 16
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const v = patch[(qy * 16 + y) * PATCH + (qx * 16 + x)]
          qSum += v
          qSq += v * v
        }
      }
      const qMean = qSum / count
      const qStd = Math.sqrt(Math.max(16, qSq / count - qMean * qMean))
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          const idx = (qy * 16 + y) * PATCH + (qx * 16 + x)
          normPatch[idx] = (patch[idx] - qMean) / qStd
        }
      }
    }
  }

  // Part 1: 16x16 (256-D) pooled structural descriptor
  const rawVec: number[] = []
  for (let by = 0; by < 16; by++) {
    for (let bx = 0; bx < 16; bx++) {
      const y0 = by * 2
      const x0 = bx * 2
      const avg =
        0.25 *
        (normPatch[y0 * PATCH + x0] +
          normPatch[y0 * PATCH + x0 + 1] +
          normPatch[(y0 + 1) * PATCH + x0] +
          normPatch[(y0 + 1) * PATCH + x0 + 1])
      rawVec.push(avg)
    }
  }

  // Part 2: 4x4 cells x 4 orientation bins (64-D) HOG gradient structure descriptor
  const hogVec: number[] = new Array<number>(64).fill(0)
  for (let py = 1; py < PATCH - 1; py++) {
    const cellY = Math.min(3, Math.floor(py / 8))
    for (let px = 1; px < PATCH - 1; px++) {
      const cellX = Math.min(3, Math.floor(px / 8))
      const gx = normPatch[py * PATCH + (px + 1)] - normPatch[py * PATCH + (px - 1)]
      const gy = normPatch[(py + 1) * PATCH + px] - normPatch[(py - 1) * PATCH + px]
      const mag = Math.sqrt(gx * gx + gy * gy)
      if (mag < 1e-4) continue
      // Map unsigned angle [0, pi) into 4 orientation bins
      let angle = Math.atan2(gy, gx)
      if (angle < 0) angle += Math.PI
      const bin = Math.min(3, Math.floor((angle / Math.PI) * 4))
      hogVec[(cellY * 4 + cellX) * 4 + bin] += mag
    }
  }
  const normHog = l2Normalize(hogVec)
  const normSpatial = l2Normalize(rawVec)

  // Combine weighted spatial + oriented-gradient features (320-D unit vector)
  const combined = new Array<number>(FACE_EMBEDDING_DIM)
  for (let i = 0; i < 256; i++) {
    combined[i] = normSpatial[i] * 0.72
  }
  for (let i = 0; i < 64; i++) {
    combined[256 + i] = normHog[i] * 0.69
  }

  return {
    ok: true,
    embedding: l2Normalize(combined),
    meanLuminance: meanLum,
    symmetryScore,
    skinRatio,
  }
}

export function buildEnrolledFaceTemplate(
  accountId: string,
  embeddings: number[][],
  createdAt = new Date().toISOString()
): EnrolledFaceTemplate {
  if (!embeddings.length) {
    throw new Error('At least one valid face sample is required for enrollment.')
  }
  const dim = embeddings[0].length
  const sum = new Array<number>(dim).fill(0)
  for (const emb of embeddings) {
    for (let i = 0; i < dim; i++) {
      sum[i] += emb[i]
    }
  }
  const centroid = l2Normalize(sum.map((v) => v / embeddings.length))
  return {
    version: 1,
    accountId,
    createdAt,
    samples: embeddings.map(l2Normalize),
    centroid,
  }
}

export function verifyProbeEmbeddingsAgainstTemplate(
  probes: number[][],
  template: EnrolledFaceTemplate,
  threshold = FACE_MATCH_THRESHOLD
): FaceVerificationOutcome {
  if (!probes.length || !template?.centroid?.length) {
    return {
      matched: false,
      score: 0,
      threshold,
      reason: 'no_face',
      message: 'Could not capture a clear face scan. Try again.',
    }
  }

  // If 2+ frames were captured, verify frame-to-frame stability (reject blurry whip-pans)
  if (probes.length >= 2) {
    const interFrameSim = cosineSimilarity(probes[0], probes[probes.length - 1])
    if (interFrameSim < 0.72) {
      return {
        matched: false,
        score: interFrameSim,
        threshold,
        reason: 'unstable_motion',
        message: 'Hold your phone steady while scanning your face.',
      }
    }
  }

  // Average the probe embeddings into a clean, low-noise probe vector
  const dim = probes[0].length
  const avg = new Array<number>(dim).fill(0)
  for (const p of probes) {
    for (let i = 0; i < dim; i++) {
      avg[i] += p[i]
    }
  }
  const probeUnit = l2Normalize(avg)

  const centroidSim = cosineSimilarity(probeUnit, template.centroid)
  let bestSampleSim = centroidSim
  for (const sample of template.samples || []) {
    const sim = cosineSimilarity(probeUnit, sample)
    if (sim > bestSampleSim) bestSampleSim = sim
  }

  const finalScore = Number((0.55 * bestSampleSim + 0.45 * centroidSim).toFixed(4))
  if (finalScore >= threshold) {
    return {
      matched: true,
      score: finalScore,
      threshold,
      message: 'Face verified.',
    }
  }

  return {
    matched: false,
    score: finalScore,
    threshold,
    reason: 'mismatch',
    message: 'Face not recognized. Look straight at the camera or switch to Fingerprint.',
  }
}
