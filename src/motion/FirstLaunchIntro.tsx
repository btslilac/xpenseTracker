import React, { useEffect, useRef } from 'react'
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { BRAND_LOGO_DATA_URI } from '../lib/brandLogo'
import { useMotionReduced } from './primitives'
import { MOTION_DURATIONS, MOTION_SCALES, MOTION_SPRINGS } from './tokens'

const STANDARD_EASING = Easing.bezier(0.2, 0, 0, 1)

export type FirstLaunchIntroTheme = {
  bgCanvas: string
  surfaceElevated: string
  primary: string
  primaryContainer: string
  onPrimaryContainer: string
  textPrimary: string
  textSecondary: string
  outlineVariant: string
  isGlass: boolean
  isDark: boolean
}

export function FirstLaunchIntroOverlay({
  visible,
  safeAreaTop = 24,
  reducedMotion = false,
  theme,
  onComplete,
}: {
  visible: boolean
  safeAreaTop?: number
  reducedMotion?: boolean
  theme: FirstLaunchIntroTheme
  onComplete: () => void
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const { width, height } = useWindowDimensions()
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const backdropOpacity = useSharedValue(1)
  const logoScale = useSharedValue(0.96)
  const logoTranslateX = useSharedValue(0)
  const logoTranslateY = useSharedValue(0)
  const logoOpacity = useSharedValue(1)

  const portalScale = useSharedValue(0.55)
  const portalOpacity = useSharedValue(0)
  const ringScale = useSharedValue(0.75)
  const ringOpacity = useSharedValue(0)
  const captionOpacity = useSharedValue(0)
  const captionTranslateY = useSharedValue(8)

  useEffect(() => {
    if (!visible) return
    completedRef.current = false
    let mounted = true

    if (isReduced) {
      logoScale.value = 1
      captionOpacity.value = 1
      captionTranslateY.value = 0
      backdropOpacity.value = withDelay(
        120,
        withTiming(0, { duration: 220, easing: STANDARD_EASING }),
      )
      logoOpacity.value = withDelay(
        120,
        withTiming(0, { duration: 220, easing: STANDARD_EASING }),
      )
      const reducedTimer = setTimeout(() => {
        if (mounted && !completedRef.current) {
          completedRef.current = true
          onCompleteRef.current()
        }
      }, 360)
      return () => {
        mounted = false
        clearTimeout(reducedTimer)
      }
    }

    // Calculate target upper-left header position matching the unified Auth shell (max-width 460px, 22px horizontal padding)
    const shellWidth = Math.min(width, 460)
    const shellLeft = (width - shellWidth) / 2
    const targetLogoCenterX = shellLeft + 22 + 24 // 48x48 header brand badge -> center at +24
    const targetLogoCenterY = Math.max(28, safeAreaTop + 14) + 24
    const deltaX = targetLogoCenterX - width / 2
    const deltaY = targetLogoCenterY - height / 2

    const diagonal = Math.sqrt(width * width + height * height)
    const maxPortalScale = Math.max(6, (diagonal / 120) * 1.12)

    // Step 1: Compact centered appearance + gentle breath
    logoScale.value = withSequence(
      withSpring(MOTION_SCALES.logoBreath, MOTION_SPRINGS.gentle),
      withSpring(1, MOTION_SPRINGS.gentle),
    )

    captionOpacity.value = withDelay(
      110,
      withTiming(1, { duration: MOTION_DURATIONS.introAppear, easing: STANDARD_EASING }),
    )
    captionTranslateY.value = withDelay(
      110,
      withSpring(0, MOTION_SPRINGS.gentle),
    )

    // Step 2: Controlled spring-driven expansion originating directly from the logo
    portalOpacity.value = withDelay(
      150,
      withSequence(
        withTiming(theme.isDark ? 0.42 : 0.55, { duration: 200, easing: STANDARD_EASING }),
        withDelay(340, withTiming(0, { duration: 340, easing: STANDARD_EASING })),
      ),
    )
    portalScale.value = withDelay(
      150,
      withSpring(maxPortalScale, MOTION_SPRINGS.portal),
    )

    ringOpacity.value = withDelay(
      180,
      withSequence(
        withTiming(theme.isDark ? 0.55 : 0.45, { duration: 180, easing: STANDARD_EASING }),
        withTiming(0, { duration: 420, easing: STANDARD_EASING }),
      ),
    )
    ringScale.value = withDelay(
      180,
      withTiming(3.2, { duration: 580, easing: STANDARD_EASING }),
    )

    // Step 3: Continuous handoff — glide brand mark to upper-left Auth header while revealing Auth screen
    const settleDelay = 740
    captionOpacity.value = withDelay(
      settleDelay - 60,
      withTiming(0, { duration: 180, easing: STANDARD_EASING }),
    )
    logoTranslateX.value = withDelay(
      settleDelay,
      withSpring(deltaX, MOTION_SPRINGS.gentle),
    )
    logoTranslateY.value = withDelay(
      settleDelay,
      withSpring(deltaY, MOTION_SPRINGS.gentle),
    )
    logoScale.value = withDelay(
      settleDelay,
      withSpring(48 / 84, MOTION_SPRINGS.gentle),
    )
    backdropOpacity.value = withDelay(
      settleDelay + 80,
      withTiming(0, { duration: MOTION_DURATIONS.introReveal, easing: STANDARD_EASING }),
    )
    logoOpacity.value = withDelay(
      settleDelay + 260,
      withTiming(0, { duration: 160, easing: STANDARD_EASING }),
    )

    const finishTimer = setTimeout(() => {
      if (mounted && !completedRef.current) {
        completedRef.current = true
        onCompleteRef.current()
      }
    }, settleDelay + MOTION_DURATIONS.introReveal + 110)

    return () => {
      mounted = false
      clearTimeout(finishTimer)
    }
  }, [
    backdropOpacity,
    captionOpacity,
    captionTranslateY,
    height,
    isReduced,
    logoOpacity,
    logoScale,
    logoTranslateX,
    logoTranslateY,
    portalOpacity,
    portalScale,
    ringOpacity,
    ringScale,
    safeAreaTop,
    theme.isDark,
    visible,
    width,
  ])

  const backdropAnimatedStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }))

  const portalAnimatedStyle = useAnimatedStyle(() => ({
    opacity: portalOpacity.value,
    transform: [{ scale: portalScale.value }],
  }))

  const ringAnimatedStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }))

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [
      { translateX: logoTranslateX.value },
      { translateY: logoTranslateY.value },
      { scale: logoScale.value },
    ],
  }))

  const captionAnimatedStyle = useAnimatedStyle(() => ({
    opacity: captionOpacity.value,
    transform: [{ translateY: captionTranslateY.value }],
  }))

  if (!visible) return null

  return (
    <View pointerEvents="auto" style={styles.root}>
      <Animated.View
        style={[
          styles.backdrop,
          { backgroundColor: theme.bgCanvas },
          backdropAnimatedStyle,
        ]}
      />

      {/* Expanding brand portal originating from logo center */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.portalCircle,
          {
            backgroundColor: theme.primaryContainer,
            borderColor: theme.primary,
          },
          portalAnimatedStyle,
        ]}
      />

      {/* Concentric brand ripple ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.rippleRing,
          {
            borderColor: theme.primary,
          },
          ringAnimatedStyle,
        ]}
      />

      {/* Actual application brand logo gliding into upper-left Auth header */}
      <Animated.View
        style={[
          styles.logoBadge,
          {
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.outlineVariant,
            borderRadius: theme.isGlass ? 26 : 28,
          },
          logoAnimatedStyle,
        ]}
      >
        <Image
          source={{ uri: BRAND_LOGO_DATA_URI }}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Supporting brand wordmark during centered expansion */}
      <Animated.View pointerEvents="none" style={[styles.captionWrap, captionAnimatedStyle]}>
        <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>XpenseTracker</Text>
        <Text style={[styles.brandSubtitle, { color: theme.textSecondary }]}>
          Your personal financial command center
        </Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10000,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  portalCircle: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
  },
  rippleRing: {
    position: 'absolute',
    width: 108,
    height: 108,
    borderRadius: 36,
    borderWidth: 1.5,
  },
  logoBadge: {
    width: 84,
    height: 84,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 22,
    elevation: 8,
  },
  logoImage: {
    width: 64,
    height: 64,
    borderRadius: 16,
  },
  captionWrap: {
    position: 'absolute',
    top: '50%',
    marginTop: 58,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '500',
  },
})
