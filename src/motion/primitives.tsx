import React, { useEffect, type ReactNode } from 'react'
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { MOTION_DURATIONS, MOTION_SCALES, MOTION_SPRINGS } from './tokens'

const STANDARD_EASING = Easing.bezier(0.2, 0, 0, 1)

/**
 * Combines OS-level Reanimated `useReducedMotion()` with the user's in-app preference.
 */
export function useMotionReduced(appReducedMotion = false): boolean {
  const osReduced = useReducedMotion()
  return Boolean(osReduced || appReducedMotion)
}

/**
 * UI-thread screen wrapper for the root shell.
 */
export function AnimatedScreen({
  children,
  style,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
}) {
  return <Animated.View style={[styles.flex1, style]}>{children}</Animated.View>
}

/**
 * Full-screen UI-thread overlay (auth transitions, session restore splash, biometric lock shield).
 */
export function AnimatedOverlay({
  visible,
  reducedMotion = false,
  backgroundColor,
  style,
  children,
}: {
  visible: boolean
  reducedMotion?: boolean
  backgroundColor?: string
  style?: StyleProp<ViewStyle>
  children: ReactNode
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const opacity = useSharedValue(visible ? 1 : 0)
  const scale = useSharedValue(visible ? 1 : MOTION_SCALES.cardEnter)

  useEffect(() => {
    if (isReduced) {
      opacity.value = visible ? 1 : 0
      scale.value = 1
      return
    }
    opacity.value = withTiming(visible ? 1 : 0, {
      duration: MOTION_DURATIONS.overlayFade,
      easing: STANDARD_EASING,
    })
    scale.value = withSpring(visible ? 1 : MOTION_SCALES.cardEnter, MOTION_SPRINGS.gentle)
  }, [isReduced, opacity, scale, visible])

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  const contentStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  if (!visible) return null

  return (
    <Animated.View
      pointerEvents="auto"
      style={[
        styles.overlayRoot,
        backgroundColor ? { backgroundColor } : null,
        style,
        backdropStyle,
      ]}
    >
      <Animated.View style={[styles.overlayInner, contentStyle]}>{children}</Animated.View>
    </Animated.View>
  )
}

/**
 * Theme-aware Reanimated Modal with backdrop fade and spring card entrance.
 * Consumes no hardcoded theme colors; caller passes themed cardStyle.
 */
export function AnimatedModal({
  visible,
  onRequestClose,
  reducedMotion = false,
  backdropStyle,
  cardStyle,
  children,
}: {
  visible: boolean
  onRequestClose: () => void
  reducedMotion?: boolean
  backdropStyle?: StyleProp<ViewStyle>
  cardStyle?: StyleProp<ViewStyle>
  children: ReactNode
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const progress = useSharedValue(0)

  useEffect(() => {
    if (!visible) {
      progress.value = 0
      return
    }
    if (isReduced) {
      progress.value = 1
      return
    }
    progress.value = withTiming(1, {
      duration: MOTION_DURATIONS.modalOpen,
      easing: STANDARD_EASING,
    })
  }, [isReduced, progress, visible])

  const animatedBackdrop = useAnimatedStyle(() => ({
    opacity: progress.value,
  }))

  const animatedCard = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { scale: MOTION_SCALES.modalEnter + (1 - MOTION_SCALES.modalEnter) * progress.value },
      { translateY: (1 - progress.value) * 10 },
    ],
  }))

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onRequestClose}>
      <Animated.View style={[styles.modalBackdrop, backdropStyle, animatedBackdrop]}>
        <Animated.View style={[styles.modalCardBase, cardStyle, animatedCard]}>
          {children}
        </Animated.View>
      </Animated.View>
    </Modal>
  )
}

/**
 * Tactile UI-thread button with consistent 0.97 spring press feedback.
 */
export function AnimatedButton({
  children,
  style,
  disabled,
  reducedMotion = false,
  onPressIn,
  onPressOut,
  ...rest
}: PressableProps & {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  reducedMotion?: boolean
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const scale = useSharedValue(1)
  const translateY = useSharedValue(0)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }, { scale: scale.value }],
  }))

  const flatStyle = StyleSheet.flatten(style)
  const wrapperLayoutStyle: ViewStyle | null =
    flatStyle && (flatStyle.width !== undefined || flatStyle.alignSelf !== undefined || flatStyle.flex !== undefined)
      ? {
          ...(flatStyle.width !== undefined ? { width: flatStyle.width } : null),
          ...(flatStyle.alignSelf !== undefined ? { alignSelf: flatStyle.alignSelf } : null),
          ...(flatStyle.flex !== undefined ? { flex: flatStyle.flex } : null),
        }
      : null

  return (
    <Animated.View style={[wrapperLayoutStyle, animatedStyle]}>
      <Pressable
        disabled={disabled}
        style={style}
        onPressIn={(e) => {
          if (!disabled && !isReduced) {
            scale.value = withSpring(MOTION_SCALES.press, MOTION_SPRINGS.snappy)
            translateY.value = withSpring(1.2, MOTION_SPRINGS.snappy)
          }
          onPressIn?.(e)
        }}
        onPressOut={(e) => {
          if (!isReduced) {
            scale.value = withSpring(1, MOTION_SPRINGS.snappy)
            translateY.value = withSpring(0, MOTION_SPRINGS.snappy)
          }
          onPressOut?.(e)
        }}
        {...rest}
      >
        {children}
      </Pressable>
    </Animated.View>
  )
}

/**
 * Subtle UI-thread card reveal for native surfaces.
 */
export function AnimatedCard({
  children,
  style,
  reducedMotion = false,
}: {
  children: ReactNode
  style?: StyleProp<ViewStyle>
  reducedMotion?: boolean
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const progress = useSharedValue(isReduced ? 1 : 0)

  useEffect(() => {
    if (isReduced) {
      progress.value = 1
      return
    }
    progress.value = withSpring(1, MOTION_SPRINGS.gentle)
  }, [isReduced, progress])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 8 }],
  }))

  return <Animated.View style={[style, animatedStyle]}>{children}</Animated.View>
}

/**
 * Theme-aware UI-thread pulsing skeleton placeholder.
 */
export function AnimatedSkeleton({
  style,
  backgroundColor,
  reducedMotion = false,
}: {
  style?: StyleProp<ViewStyle>
  backgroundColor: string
  reducedMotion?: boolean
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const opacity = useSharedValue(0.65)

  useEffect(() => {
    if (isReduced) {
      opacity.value = 0.65
      return
    }
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: MOTION_DURATIONS.skeletonCycle / 2, easing: STANDARD_EASING }),
        withTiming(0.55, { duration: MOTION_DURATIONS.skeletonCycle / 2, easing: STANDARD_EASING }),
      ),
      -1,
      false,
    )
  }, [isReduced, opacity])

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }))

  return <Animated.View style={[{ backgroundColor }, style, animatedStyle]} />
}

/**
 * Reusable Reanimated horizontal progress bar that animates smoothly only when
 * `progress` (0..1) changes, respecting reduced-motion preferences.
 */
export function AnimatedProgressBar({
  progress,
  trackColor,
  fillColor,
  height = 8,
  reducedMotion = false,
  accessibilityLabel,
  style,
}: {
  progress: number
  trackColor: string
  fillColor: string
  height?: number
  reducedMotion?: boolean
  accessibilityLabel?: string
  style?: StyleProp<ViewStyle>
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0))
  const widthPct = useSharedValue(clamped * 100)

  useEffect(() => {
    const next = clamped * 100
    if (isReduced) {
      widthPct.value = next
      return
    }
    widthPct.value = withSpring(next, MOTION_SPRINGS.progress)
  }, [clamped, isReduced, widthPct])

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(100, widthPct.value))}%`,
  }))

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={[
        {
          width: '100%',
          height,
          borderRadius: height,
          backgroundColor: trackColor,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          {
            height: '100%',
            borderRadius: height,
            backgroundColor: fillColor,
          },
          fillStyle,
        ]}
      />
    </View>
  )
}

/**
 * Reusable Reanimated sliding active-pill indicator for two-option / multi-option switchers.
 */
export function AnimatedSegmentedIndicator({
  activeIndex,
  segmentCount = 2,
  segmentWidth,
  indicatorColor,
  borderRadius = 12,
  reducedMotion = false,
}: {
  activeIndex: number
  segmentCount?: number
  segmentWidth: number
  indicatorColor: string
  borderRadius?: number
  reducedMotion?: boolean
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const safeIndex = Math.max(0, Math.min(segmentCount - 1, activeIndex))
  const translateX = useSharedValue(safeIndex * segmentWidth)

  useEffect(() => {
    const target = safeIndex * segmentWidth
    if (isReduced) {
      translateX.value = target
      return
    }
    translateX.value = withSpring(target, MOTION_SPRINGS.switcher)
  }, [isReduced, safeIndex, segmentWidth, translateX])

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }))

  if (segmentWidth <= 0) return null

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: 3,
          bottom: 3,
          left: 3,
          width: segmentWidth,
          borderRadius,
          backgroundColor: indicatorColor,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.16,
          shadowRadius: 5,
          elevation: 3,
        },
        indicatorStyle,
      ]}
    />
  )
}

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  overlayRoot: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  overlayInner: {
    width: '100%',
    alignItems: 'center',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCardBase: {
    width: '100%',
    maxWidth: 420,
  },
})
