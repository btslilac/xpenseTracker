import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Camera, CameraView } from 'expo-camera'
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Path } from 'react-native-svg'
import {
  getBiometricCopy,
  type ResolvedBiometricMode,
} from '../lib/biometrics'
import {
  buildEnrolledFaceTemplate,
  extractFaceEmbeddingFromRgba,
  verifyProbeEmbeddingsAgainstTemplate,
  type EnrolledFaceTemplate,
} from '../lib/faceRecognitionEngine'
import {
  decodeJpegBase64ToRgba,
  isNativeFrontCameraAvailable,
  purgeTransientCameraFile,
} from '../lib/faceBiometricStorage'
import { hapticError, hapticLight, hapticSelection } from '../lib/haptics'
import type { ThemeTokenSet } from '../lib/appearance'
import type { BiometricMethod } from '../types'
import {
  AnimatedButton,
  AnimatedSegmentedIndicator,
  useMotionReduced,
} from '../motion'

const AnimatedPath = Animated.createAnimatedComponent(Path)
const AnimatedCircle = Animated.createAnimatedComponent(Circle)

const APPLE_GREEN = '#30D158'
const CHECK_PATH_LENGTH = 48
const RING_RADIUS = 64
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const SMALL_RING_RADIUS = 38
const SMALL_RING_CIRCUMFERENCE = 2 * Math.PI * SMALL_RING_RADIUS
const SWITCH_PADDING = 3

export type BiometricUnlockStatus = 'idle' | 'scanning' | 'success' | 'failed'

function FaceIdGlyph({ color, size = 44 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Path
        d="M19 8H14a6 6 0 0 0-6 6v5M45 8h5a6 6 0 0 1 6 6v5M19 56H14a6 6 0 0 1-6-6v-5M45 56h5a6 6 0 0 0 6-6v-5"
        stroke={color}
        strokeWidth={3.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d="M23 23v6M41 23v6" stroke={color} strokeWidth={3.6} strokeLinecap="round" />
      <Path
        d="M32 23v12a2.5 2.5 0 0 1-2.5 2.5H28"
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M23 42.5c2.4 2.7 5.5 4 9 4s6.6-1.3 9-4"
        stroke={color}
        strokeWidth={3.5}
        strokeLinecap="round"
      />
    </Svg>
  )
}

function FingerprintGlyph({ color, size = 44 }: { color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Path
        d="M13 30c0-10.5 8.5-19 19-19s19 8.5 19 19"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M18.5 34c0-7.5 6-13.5 13.5-13.5s13.5 6 13.5 13.5c0 6.5-1.4 12.2-4.2 17"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M24 35.5c0-4.4 3.6-8 8-8s8 3.6 8 8c0 6.8-2.2 12.6-6.2 17.2"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path
        d="M29.5 35.5a2.5 2.5 0 0 1 5 0c0 6.2-2.2 11.7-6.4 15.8"
        stroke={color}
        strokeWidth={3.2}
        strokeLinecap="round"
      />
      <Path d="M16.5 43.5c1.5-2.8 2.2-6 2.2-9.5" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
      <Path d="M22.2 49.5c1.3-2.5 2.1-5.5 2.1-8.7" stroke={color} strokeWidth={3.2} strokeLinecap="round" />
    </Svg>
  )
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function BiometricUnlockOverlay({
  visible,
  enrollmentOnly = false,
  accountId = 'default',
  status,
  activeMode,
  preferredMethod,
  enrolledFaceTemplate,
  useCameraFaceUnlock,
  onSelectMethod,
  onPressUnlock,
  onAuthorizeFaceEnrollment,
  onFaceEnrollmentSaved,
  onFaceVerifiedSuccess,
  onCancelEnrollmentOnly,
  tokens,
  isDark,
  isGlass,
  reducedMotion = false,
  backgroundColor,
}: {
  visible: boolean
  /** True when opened from Profile/Settings strictly to enroll or update Face Recognition */
  enrollmentOnly?: boolean
  accountId?: string
  status: BiometricUnlockStatus
  activeMode: ResolvedBiometricMode
  preferredMethod: BiometricMethod
  enrolledFaceTemplate: EnrolledFaceTemplate | null
  /** True on Android (or devices without native iOS TrueDepth Face ID) when Face mode is selected */
  useCameraFaceUnlock: boolean
  onSelectMethod: (method: 'face' | 'fingerprint') => void
  onPressUnlock: () => void
  /** Prompts OS PIN/Fingerprint once before allowing a new Face template to be enrolled */
  onAuthorizeFaceEnrollment: () => Promise<boolean>
  onFaceEnrollmentSaved: (template: EnrolledFaceTemplate) => Promise<void>
  onFaceVerifiedSuccess: () => void
  onCancelEnrollmentOnly?: () => void
  tokens: ThemeTokenSet
  isDark: boolean
  isGlass: boolean
  reducedMotion?: boolean
  backgroundColor: string
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const [switcherWidth, setSwitcherWidth] = useState(0)
  const [cameraSupported] = useState(() => isNativeFrontCameraAvailable())
  const [cameraPermGranted, setCameraPermGranted] = useState<boolean | null>(null)
  const [cameraReady, setCameraReady] = useState(false)
  const [pictureSize, setPictureSize] = useState<string | undefined>(undefined)

  const [isEnrolling, setIsEnrolling] = useState(false)
  const [enrollProgressCount, setEnrollProgressCount] = useState(0)
  const [cameraBusy, setCameraBusy] = useState(false)
  const [faceMessage, setFaceMessage] = useState<string | null>(null)
  const [localFaceFailed, setLocalFaceFailed] = useState(false)

  const cameraRef = useRef<CameraView | null>(null)
  const scanInFlightRef = useRef(false)
  const autoScanTriggeredRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const overlayOpacity = useSharedValue(visible ? 1 : 0)
  const glyphOpacity = useSharedValue(1)
  const glyphScale = useSharedValue(1)
  const scanPulse = useSharedValue(1)
  const successProgress = useSharedValue(0)
  const ringProgress = useSharedValue(0)
  const checkProgress = useSharedValue(0)
  const haloScale = useSharedValue(0.85)
  const haloOpacity = useSharedValue(0)
  const shakeX = useSharedValue(0)

  const isSuccess = status === 'success'
  const isIos = Platform.OS === 'ios'
  const copy = getBiometricCopy(activeMode, isIos)

  const isFaceCameraFlow = visible && (enrollmentOnly || (activeMode === 'face' && useCameraFaceUnlock))
  const hasEnrolledFace = Boolean(enrolledFaceTemplate)
  const showLiveCamera =
    isFaceCameraFlow &&
    !isSuccess &&
    cameraSupported &&
    cameraPermGranted === true &&
    (isEnrolling || hasEnrolledFace)

  const effectiveStatus: BiometricUnlockStatus = isSuccess
    ? 'success'
    : localFaceFailed
      ? 'failed'
      : cameraBusy || status === 'scanning'
        ? 'scanning'
        : status

  const triggerFailureShake = useCallback(() => {
    setLocalFaceFailed(true)
    if (!isReduced) {
      shakeX.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-6, { duration: 45 }),
        withTiming(6, { duration: 45 }),
        withTiming(-3, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      )
    }
  }, [isReduced, shakeX])

  // Reset per-open state when overlay opens/closes or mode switches
  useEffect(() => {
    if (!visible) {
      setCameraReady(false)
      setIsEnrolling(false)
      setEnrollProgressCount(0)
      setCameraBusy(false)
      setFaceMessage(null)
      setLocalFaceFailed(false)
      autoScanTriggeredRef.current = false
      scanInFlightRef.current = false
      return
    }
    setFaceMessage(null)
    setLocalFaceFailed(false)
    autoScanTriggeredRef.current = false
    if (!enrollmentOnly) {
      setIsEnrolling(false)
      setEnrollProgressCount(0)
    }
  }, [activeMode, enrollmentOnly, visible])

  // Request / check camera permission when entering Face camera flow
  useEffect(() => {
    if (!isFaceCameraFlow || !cameraSupported) return
    let active = true
    void (async () => {
      try {
        const current = await Camera.getCameraPermissionsAsync()
        if (!active) return
        if (current.granted) {
          setCameraPermGranted(true)
          return
        }
        if (hasEnrolledFace || isEnrolling) {
          const req = await Camera.requestCameraPermissionsAsync()
          if (active) setCameraPermGranted(Boolean(req.granted))
        } else {
          setCameraPermGranted(false)
        }
      } catch {
        if (active) setCameraPermGranted(false)
      }
    })()
    return () => {
      active = false
    }
  }, [cameraSupported, hasEnrolledFace, isEnrolling, isFaceCameraFlow])

  // Begin enrollment automatically when opened strictly for enrollment from Settings/Profile
  const startProtectedEnrollment = useCallback(async () => {
    if (scanInFlightRef.current) return
    if (!cameraSupported) {
      setFaceMessage(
        'Rebuild the Android app (npx expo run:android) or open in Expo Go to enable front-camera Face Recognition.'
      )
      return
    }
    setFaceMessage('Confirming device owner identity…')
    setLocalFaceFailed(false)
    const authorized = await onAuthorizeFaceEnrollment()
    if (!mountedRef.current) return
    if (!authorized) {
      setFaceMessage('Owner verification cancelled. Verify PIN or Fingerprint first to enroll your face.')
      if (enrollmentOnly && onCancelEnrollmentOnly) {
        onCancelEnrollmentOnly()
      }
      return
    }

    const perm = await Camera.requestCameraPermissionsAsync()
    if (!mountedRef.current) return
    setCameraPermGranted(Boolean(perm.granted))
    if (!perm.granted) {
      setFaceMessage('Camera permission is required for Face Recognition. Enable Camera in Settings or use Fingerprint.')
      return
    }

    setCameraReady(false)
    setEnrollProgressCount(0)
    autoScanTriggeredRef.current = false
    setIsEnrolling(true)
    setFaceMessage('Center your face inside the circle…')
  }, [cameraSupported, enrollmentOnly, onAuthorizeFaceEnrollment, onCancelEnrollmentOnly])

  useEffect(() => {
    if (visible && enrollmentOnly && !isEnrolling && !isSuccess) {
      void startProtectedEnrollment()
    }
  }, [enrollmentOnly, isEnrolling, isSuccess, startProtectedEnrollment, visible])

  const handleCameraReady = useCallback(async () => {
    setCameraReady(true)
    try {
      const sizes = await cameraRef.current?.getAvailablePictureSizesAsync()
      if (Array.isArray(sizes) && sizes.length > 0) {
        // Choose compact resolution (>= 240px) for fast <40ms decode + accurate facial geometry
        const parsed = sizes
          .map((raw) => {
            const m = /^(\d+)x(\d+)$/i.exec(raw.trim())
            if (!m) return null
            const w = Number(m[1])
            const h = Number(m[2])
            return { raw, pixels: w * h, minDim: Math.min(w, h) }
          })
          .filter((item): item is { raw: string; pixels: number; minDim: number } => Boolean(item && item.minDim >= 240))
          .sort((a, b) => a.pixels - b.pixels)
        if (parsed[0] && mountedRef.current) {
          setPictureSize(parsed[0].raw)
        }
      }
    } catch {
      // Default pictureSize works reliably if query fails
    }
  }, [])

  const captureSingleFaceEmbedding = useCallback(async () => {
    const cam = cameraRef.current
    if (!cam) {
      return { ok: false as const, message: 'Front camera is warming up. Try again in a moment.' }
    }
    let photoUri: string | undefined
    try {
      const photo = await cam.takePictureAsync({
        quality: 0.35,
        base64: true,
        exif: false,
        shutterSound: false,
        maxDownsampling: 4,
      })
      photoUri = photo?.uri
      if (!photo?.base64) {
        return { ok: false as const, message: 'Could not read camera frame. Hold steady and retry.' }
      }
      const rgba = decodeJpegBase64ToRgba(photo.base64)
      return extractFaceEmbeddingFromRgba(rgba)
    } catch {
      return { ok: false as const, message: 'Camera capture interrupted. Hold steady and try again.' }
    } finally {
      purgeTransientCameraFile(photoUri)
    }
  }, [])

  const runFaceEnrollmentCapture = useCallback(async () => {
    if (scanInFlightRef.current || !cameraReady) return
    scanInFlightRef.current = true
    setCameraBusy(true)
    setLocalFaceFailed(false)
    const collected: number[][] = []
    try {
      await delay(260)
      let attempts = 0
      while (collected.length < 3 && attempts < 7 && mountedRef.current) {
        attempts++
        setFaceMessage(
          collected.length === 0
            ? 'Look straight at the camera (1/3)…'
            : collected.length === 1
              ? 'Hold steady — scanning facial geometry (2/3)…'
              : 'Finalizing your Face ID template (3/3)…'
        )
        const res = await captureSingleFaceEmbedding()
        if (!mountedRef.current) return
        if (res.ok) {
          collected.push(res.embedding)
          setEnrollProgressCount(collected.length)
          void hapticLight()
          await delay(240)
        } else {
          setFaceMessage(res.message)
          await delay(320)
        }
      }

      if (collected.length < 3) {
        void hapticError()
        triggerFailureShake()
        setFaceMessage('Could not capture 3 clear face angles. Ensure your face is well-lit and tap Retry Face Setup.')
        return
      }

      const template = buildEnrolledFaceTemplate(accountId, collected)
      await onFaceEnrollmentSaved(template)
      if (!mountedRef.current) return
      setIsEnrolling(false)
      setFaceMessage('Face Recognition enrolled!')
      onFaceVerifiedSuccess()
    } finally {
      scanInFlightRef.current = false
      if (mountedRef.current) setCameraBusy(false)
    }
  }, [
    accountId,
    cameraReady,
    captureSingleFaceEmbedding,
    onFaceEnrollmentSaved,
    onFaceVerifiedSuccess,
    triggerFailureShake,
  ])

  const runFaceVerificationScan = useCallback(async () => {
    if (scanInFlightRef.current || !cameraReady || !enrolledFaceTemplate) return
    scanInFlightRef.current = true
    setCameraBusy(true)
    setLocalFaceFailed(false)
    setFaceMessage('Recognizing face…')

    try {
      await delay(200)
      const probes: number[][] = []
      let lastFailureMessage = 'Position your face clearly inside the Face ID frame.'

      for (let attempt = 0; attempt < 3 && probes.length < 2 && mountedRef.current; attempt++) {
        const res = await captureSingleFaceEmbedding()
        if (!mountedRef.current) return
        if (res.ok) {
          probes.push(res.embedding)
          if (probes.length < 2) await delay(170)
        } else {
          lastFailureMessage = res.message
          await delay(220)
        }
      }

      if (!mountedRef.current) return
      if (probes.length === 0) {
        void hapticError()
        triggerFailureShake()
        setFaceMessage(lastFailureMessage)
        return
      }

      const verification = verifyProbeEmbeddingsAgainstTemplate(probes, enrolledFaceTemplate)
      if (verification.matched) {
        setFaceMessage('Face Verified')
        onFaceVerifiedSuccess()
      } else {
        void hapticError()
        triggerFailureShake()
        setFaceMessage(verification.message)
      }
    } finally {
      scanInFlightRef.current = false
      if (mountedRef.current) setCameraBusy(false)
    }
  }, [
    cameraReady,
    captureSingleFaceEmbedding,
    enrolledFaceTemplate,
    onFaceVerifiedSuccess,
    triggerFailureShake,
  ])

  // Auto-trigger face capture once front camera finishes warming up
  useEffect(() => {
    if (!showLiveCamera || !cameraReady || isSuccess || autoScanTriggeredRef.current) return
    autoScanTriggeredRef.current = true
    if (isEnrolling) {
      void runFaceEnrollmentCapture()
    } else if (enrolledFaceTemplate) {
      void runFaceVerificationScan()
    }
  }, [
    cameraReady,
    enrolledFaceTemplate,
    isEnrolling,
    isSuccess,
    runFaceEnrollmentCapture,
    runFaceVerificationScan,
    showLiveCamera,
  ])

  // Fade overlay in/out cleanly
  useEffect(() => {
    if (isReduced) {
      overlayOpacity.value = visible ? 1 : 0
      return
    }
    overlayOpacity.value = withTiming(visible ? 1 : 0, {
      duration: visible ? 180 : 240,
      easing: Easing.bezier(0.2, 0, 0, 1),
    })
  }, [isReduced, overlayOpacity, visible])

  // Drive Idle / Scanning / Apple-style Success / Failed animations
  useEffect(() => {
    if (!visible) return

    if (effectiveStatus === 'success') {
      scanPulse.value = 1
      shakeX.value = 0

      if (isReduced) {
        glyphOpacity.value = 0
        glyphScale.value = 0.7
        successProgress.value = 1
        ringProgress.value = 1
        checkProgress.value = 1
        haloOpacity.value = 0
        return
      }

      glyphOpacity.value = withTiming(0, { duration: 130, easing: Easing.out(Easing.quad) })
      glyphScale.value = withTiming(0.68, { duration: 160, easing: Easing.in(Easing.cubic) })

      successProgress.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) })
      ringProgress.value = withTiming(1, {
        duration: 360,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
      })
      checkProgress.value = withDelay(
        150,
        withTiming(1, {
          duration: 280,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        }),
      )

      haloScale.value = 0.9
      haloOpacity.value = withSequence(
        withTiming(0.38, { duration: 120 }),
        withTiming(0, { duration: 520, easing: Easing.out(Easing.cubic) }),
      )
      haloScale.value = withTiming(1.5, {
        duration: 620,
        easing: Easing.out(Easing.cubic),
      })
      return
    }

    successProgress.value = 0
    ringProgress.value = 0
    checkProgress.value = 0
    haloOpacity.value = 0
    glyphOpacity.value = withTiming(1, { duration: 160 })
    glyphScale.value = withSpring(1, { damping: 20, stiffness: 280 })

    if (effectiveStatus === 'scanning' && !isReduced) {
      scanPulse.value = withRepeat(
        withSequence(
          withTiming(1.035, { duration: 520, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.975, { duration: 520, easing: Easing.inOut(Easing.ease) }),
        ),
        -1,
        true,
      )
    } else {
      scanPulse.value = withTiming(1, { duration: 180 })
    }

    if (status === 'failed' && !isReduced) {
      shakeX.value = withSequence(
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-6, { duration: 45 }),
        withTiming(6, { duration: 45 }),
        withTiming(-3, { duration: 40 }),
        withTiming(0, { duration: 40 }),
      )
    }
  }, [
    checkProgress,
    effectiveStatus,
    glyphOpacity,
    glyphScale,
    haloOpacity,
    haloScale,
    isReduced,
    ringProgress,
    scanPulse,
    shakeX,
    status,
    successProgress,
    visible,
  ])

  const rootStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }))

  const badgeWrapStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: shakeX.value },
      { scale: scanPulse.value * (1 + 0.04 * successProgress.value) },
    ],
  }))

  const badgeSurfaceStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      successProgress.value,
      [0, 1],
      [tokens.primaryContainer, 'rgba(48, 209, 88, 0.14)'],
    ),
    borderColor: interpolateColor(
      successProgress.value,
      [0, 1],
      [tokens.borderSubtle, 'rgba(48, 209, 88, 0.5)'],
    ),
  }))

  const glyphWrapStyle = useAnimatedStyle(() => ({
    opacity: glyphOpacity.value,
    transform: [{ scale: glyphScale.value }],
  }))

  const checkContainerStyle = useAnimatedStyle(() => ({
    opacity: successProgress.value,
    transform: [{ scale: 0.78 + 0.22 * successProgress.value }],
  }))

  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }))

  const animatedLargeRingProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - ringProgress.value),
  }))

  const animatedSmallRingProps = useAnimatedProps(() => ({
    strokeDashoffset: SMALL_RING_CIRCUMFERENCE * (1 - ringProgress.value),
  }))

  const animatedCheckProps = useAnimatedProps(() => ({
    strokeDashoffset: CHECK_PATH_LENGTH * (1 - checkProgress.value),
  }))

  if (!visible) return null

  const segmentWidth =
    switcherWidth > SWITCH_PADDING * 2 ? (switcherWidth - SWITCH_PADDING * 2) / 2 : 0
  const selectedIndex = activeMode === 'fingerprint' ? 1 : 0

  const useLargeCameraStage = isFaceCameraFlow && (showLiveCamera || isEnrolling || (isSuccess && useCameraFaceUnlock))

  const titleText = isSuccess
    ? enrollmentOnly
      ? 'Face ID Enrolled'
      : activeMode === 'face'
        ? 'Face Verified'
        : copy.unlockedLabel
    : isEnrolling
      ? `Setting Up Face ID (${enrollProgressCount}/3)`
      : isFaceCameraFlow && !hasEnrolledFace
        ? 'Set Up Face Recognition'
        : effectiveStatus === 'scanning'
          ? copy.scanningLabel
          : 'XpenseTracker Protected'

  const subtitleText = isSuccess
    ? enrollmentOnly
      ? 'Your on-device Face Recognition template is ready.'
      : 'Opening your financial dashboard…'
    : faceMessage
      ? faceMessage
      : isFaceCameraFlow && !hasEnrolledFace
        ? 'Register your face once using the front camera so XpenseTracker unlocks with real Face Recognition instead of Fingerprint.'
        : isFaceCameraFlow
          ? 'Look straight at the front camera inside the ring to unlock your financial workspace.'
          : `Authenticate with ${copy.label} or your device PIN / passcode to view your balances, transactions, and lending records.`

  const handlePrimaryButtonPress = () => {
    if (isFaceCameraFlow) {
      if (!cameraSupported) {
        setFaceMessage(
          'Native camera module requires rebuilding the app (npx expo run:android) or running in Expo Go.'
        )
        return
      }
      if (isEnrolling) {
        autoScanTriggeredRef.current = true
        void runFaceEnrollmentCapture()
        return
      }
      if (!hasEnrolledFace || cameraPermGranted === false) {
        void startProtectedEnrollment()
        return
      }
      autoScanTriggeredRef.current = true
      void runFaceVerificationScan()
      return
    }
    onPressUnlock()
  }

  const primaryButtonLabel = isFaceCameraFlow
    ? isEnrolling
      ? cameraBusy
        ? `Scanning Face (${enrollProgressCount}/3)…`
        : 'Retry Face Setup'
      : !hasEnrolledFace
        ? 'Set Up Face Recognition'
        : cameraBusy
          ? 'Recognizing Face…'
          : 'Scan Face Now'
    : effectiveStatus === 'scanning'
      ? copy.scanningLabel
      : copy.buttonLabel

  return (
    <Animated.View pointerEvents="auto" style={[styles.overlay, { backgroundColor }, rootStyle]}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isGlass
              ? isDark
                ? 'rgba(20, 26, 40, 0.90)'
                : 'rgba(255, 255, 255, 0.92)'
              : tokens.surfaceElevated,
            borderColor: isGlass || tokens.pureBlack ? tokens.borderSubtle : 'transparent',
          },
        ]}
      >
        <View
          style={[
            styles.badgePill,
            {
              backgroundColor: isSuccess ? 'rgba(48, 209, 88, 0.16)' : tokens.primaryContainer,
            },
          ]}
        >
          <Text
            style={[
              styles.badgePillText,
              {
                color: isSuccess ? APPLE_GREEN : tokens.onPrimaryContainer,
              },
            ]}
          >
            {isSuccess
              ? 'VERIFIED'
              : isEnrolling
                ? 'FACE ENROLLMENT'
                : activeMode === 'face'
                  ? 'FACE RECOGNITION'
                  : 'FINGERPRINT SHIELD'}
          </Text>
        </View>

        {/* Apple-style Circular Front-Camera Face ID Stage OR Compact Glyph Stage */}
        {useLargeCameraStage ? (
          <Animated.View style={[styles.cameraStage, badgeWrapStyle]}>
            <Animated.View
              pointerEvents="none"
              style={[styles.cameraHaloRing, { borderColor: APPLE_GREEN }, haloStyle]}
            />
            <Animated.View style={[styles.cameraCircleShell, badgeSurfaceStyle]}>
              {showLiveCamera ? (
                <CameraView
                  ref={cameraRef}
                  style={styles.cameraView}
                  facing="front"
                  mirror={true}
                  animateShutter={false}
                  pictureSize={pictureSize}
                  onCameraReady={() => void handleCameraReady()}
                />
              ) : null}

              {/* Apple Face ID subtle corner guide brackets over live camera */}
              {showLiveCamera ? (
                <View pointerEvents="none" style={styles.absoluteCenter}>
                  <FaceIdGlyph color="rgba(255,255,255,0.58)" size={86} />
                </View>
              ) : null}

              {/* Enrollment 3-step progress ring */}
              {isEnrolling && !isSuccess ? (
                <View pointerEvents="none" style={styles.absoluteCenter}>
                  <Svg width={144} height={144} viewBox="0 0 144 144" fill="none">
                    <Circle
                      cx={72}
                      cy={72}
                      r={RING_RADIUS}
                      stroke="rgba(255,255,255,0.22)"
                      strokeWidth={4}
                    />
                    <Circle
                      cx={72}
                      cy={72}
                      r={RING_RADIUS}
                      stroke={APPLE_GREEN}
                      strokeWidth={4.5}
                      strokeLinecap="round"
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={RING_CIRCUMFERENCE * (1 - enrollProgressCount / 3)}
                      rotation={-90}
                      origin="72, 72"
                    />
                  </Svg>
                </View>
              ) : null}

              {/* Apple-style Green Circle + Stroke-Drawn Checkmark on Success */}
              <Animated.View
                pointerEvents="none"
                style={[styles.absoluteCenter, checkContainerStyle]}
              >
                <Svg width={144} height={144} viewBox="0 0 144 144" fill="none">
                  <AnimatedCircle
                    cx={72}
                    cy={72}
                    r={RING_RADIUS}
                    stroke={APPLE_GREEN}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    animatedProps={animatedLargeRingProps}
                    rotation={-90}
                    origin="72, 72"
                  />
                  <AnimatedPath
                    d="M49 74l15 15 31-33"
                    stroke={APPLE_GREEN}
                    strokeWidth={5.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={CHECK_PATH_LENGTH}
                    animatedProps={animatedCheckProps}
                  />
                </Svg>
              </Animated.View>
            </Animated.View>
          </Animated.View>
        ) : (
          <Animated.View style={[styles.glyphStage, badgeWrapStyle]}>
            <Animated.View
              pointerEvents="none"
              style={[styles.haloRing, { borderColor: APPLE_GREEN }, haloStyle]}
            />
            <Animated.View style={[styles.glyphBadge, badgeSurfaceStyle]}>
              <Animated.View style={[styles.absoluteCenter, glyphWrapStyle]}>
                {activeMode === 'face' ? (
                  <FaceIdGlyph color={tokens.primary} size={46} />
                ) : (
                  <FingerprintGlyph color={tokens.primary} size={46} />
                )}
              </Animated.View>

              <Animated.View
                pointerEvents="none"
                style={[styles.absoluteCenter, checkContainerStyle]}
              >
                <Svg width={86} height={86} viewBox="0 0 86 86" fill="none">
                  <AnimatedCircle
                    cx={43}
                    cy={43}
                    r={SMALL_RING_RADIUS}
                    stroke={APPLE_GREEN}
                    strokeWidth={4}
                    strokeLinecap="round"
                    strokeDasharray={SMALL_RING_CIRCUMFERENCE}
                    animatedProps={animatedSmallRingProps}
                    rotation={-90}
                    origin="43, 43"
                  />
                  <AnimatedPath
                    d="M27.5 44.5l10.2 10.2 21-22"
                    stroke={APPLE_GREEN}
                    strokeWidth={4.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={CHECK_PATH_LENGTH}
                    animatedProps={animatedCheckProps}
                  />
                </Svg>
              </Animated.View>
            </Animated.View>
          </Animated.View>
        )}

        <Text style={[styles.title, { color: isSuccess ? APPLE_GREEN : tokens.textPrimary }]}>
          {titleText}
        </Text>
        <Text style={[styles.subtitle, { color: tokens.textSecondary }]}>{subtitleText}</Text>

        {/* Face / Fingerprint Recognition Switcher (hidden during standalone enrollment modal) */}
        {!isSuccess && !enrollmentOnly && isIos ? (
          <View
            accessibilityRole="tablist"
            accessibilityLabel="Biometric unlock method"
            onLayout={(e) => {
              const nextW = Math.round(e.nativeEvent.layout.width)
              if (nextW !== switcherWidth) setSwitcherWidth(nextW)
            }}
            style={[
              styles.switcherTrack,
              {
                backgroundColor: tokens.surfaceContainerHigh,
                borderColor: isGlass ? tokens.borderSubtle : 'transparent',
              },
            ]}
          >
            <AnimatedSegmentedIndicator
              activeIndex={selectedIndex}
              segmentCount={2}
              segmentWidth={segmentWidth}
              indicatorColor={isGlass ? tokens.primary : tokens.primaryContainer}
              borderRadius={12}
              reducedMotion={reducedMotion}
            />
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: activeMode === 'face' }}
              onPress={() => {
                if (activeMode === 'face') return
                void hapticSelection()
                onSelectMethod('face')
              }}
              style={styles.switcherTab}
            >
              <Text
                style={[
                  styles.switcherText,
                  {
                    color:
                      activeMode === 'face'
                        ? isGlass
                          ? tokens.onPrimary
                          : tokens.onPrimaryContainer
                        : tokens.textSecondary,
                  },
                ]}
              >
                {isIos ? 'Face ID' : 'Face'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: activeMode === 'fingerprint' }}
              onPress={() => {
                if (activeMode === 'fingerprint') return
                void hapticSelection()
                onSelectMethod('fingerprint')
              }}
              style={styles.switcherTab}
            >
              <Text
                style={[
                  styles.switcherText,
                  {
                    color:
                      activeMode === 'fingerprint'
                        ? isGlass
                          ? tokens.onPrimary
                          : tokens.onPrimaryContainer
                        : tokens.textSecondary,
                  },
                ]}
              >
                {isIos ? 'Touch ID' : 'Fingerprint'}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {!isSuccess ? (
          <AnimatedButton
            disabled={cameraBusy || (effectiveStatus === 'scanning' && !isFaceCameraFlow)}
            reducedMotion={reducedMotion}
            style={[
              styles.primaryBtn,
              {
                backgroundColor: tokens.primary,
                opacity: cameraBusy || (effectiveStatus === 'scanning' && !isFaceCameraFlow) ? 0.78 : 1,
                shadowColor: tokens.primary,
              },
            ]}
            onPress={handlePrimaryButtonPress}
          >
            <Text style={[styles.primaryBtnText, { color: tokens.onPrimary }]}>
              {primaryButtonLabel}
            </Text>
          </AnimatedButton>
        ) : null}

        {/* Secondary action: Re-enroll Face or Cancel standalone enrollment */}
        {!isSuccess && enrollmentOnly && onCancelEnrollmentOnly ? (
          <Pressable
            onPress={onCancelEnrollmentOnly}
            style={styles.secondaryActionBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.secondaryActionText, { color: tokens.textSecondary }]}>
              Cancel
            </Text>
          </Pressable>
        ) : !isSuccess && isFaceCameraFlow && hasEnrolledFace && !isEnrolling ? (
          <Pressable
            onPress={() => void startProtectedEnrollment()}
            style={styles.secondaryActionBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.secondaryActionText, { color: tokens.primary }]}>
              Re-enroll Face ID
            </Text>
          </Pressable>
        ) : null}

        <View
          style={[
            styles.hintBox,
            {
              backgroundColor: tokens.surfaceContainerLow,
            },
          ]}
        >
          <Text style={[styles.hintText, { color: tokens.textSecondary }]}>
            {isSuccess
              ? 'Biometric verification complete'
              : isFaceCameraFlow
                ? 'On-device front-camera Face Recognition · Zero photos stored or uploaded'
                : preferredMethod === 'fingerprint'
                  ? 'Hardware Fingerprint sensor or device PIN / passcode'
                  : copy.hint}
          </Text>
        </View>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  card: {
    width: '100%',
    maxWidth: 388,
    alignItems: 'center',
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 26,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    elevation: 10,
  },
  badgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 16,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  cameraStage: {
    width: 156,
    height: 156,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cameraHaloRing: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 2,
  },
  cameraCircleShell: {
    width: 144,
    height: 144,
    borderRadius: 72,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cameraView: {
    width: 144,
    height: 144,
    borderRadius: 72,
  },
  glyphStage: {
    width: 96,
    height: 96,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  haloRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
  },
  glyphBadge: {
    width: 86,
    height: 86,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  absoluteCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  switcherTrack: {
    width: '100%',
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    padding: SWITCH_PADDING,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    marginBottom: 14,
  },
  switcherTab: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  switcherText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    width: '100%',
    minHeight: 50,
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  secondaryActionBtn: {
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  secondaryActionText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  hintBox: {
    width: '100%',
    marginTop: 12,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintText: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 15,
  },
})
