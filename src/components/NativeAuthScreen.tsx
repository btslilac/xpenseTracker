import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Path } from 'react-native-svg'
import { BRAND_LOGO_DATA_URI } from '../lib/brandLogo'
import { evaluatePasswordStrength, isValidEmail } from '../lib/auth/authSecurity'
import { hapticError, hapticSelection } from '../lib/haptics'
import type { ThemeTokenSet } from '../lib/appearance'
import type { AuthResult, SignUpInput } from '../types'
import {
  AnimatedButton,
  AnimatedSegmentedIndicator,
  MOTION_SPRINGS,
  useMotionReduced,
} from '../motion'

// Official Tabler v3.57.0 outline vector icons via react-native-svg
// (Avoids importing the 6,900-file @tabler/icons-react-native root barrel in Metro on Windows)
type InlineTablerProps = { size?: number; color?: string; stroke?: number }

function IconEye({ size = 20, color = '#64748b', stroke = 1.85 }: InlineTablerProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />
      <Path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6" />
    </Svg>
  )
}

function IconEyeOff({ size = 20, color = '#64748b', stroke = 1.85 }: InlineTablerProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M10.585 10.587a2 2 0 0 0 2.829 2.828" />
      <Path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87" />
      <Path d="M3 3l18 18" />
    </Svg>
  )
}

function IconArrowLeft({ size = 16, color = '#0f172a', stroke = 2 }: InlineTablerProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12l14 0" />
      <Path d="M5 12l6 6" />
      <Path d="M5 12l6 -6" />
    </Svg>
  )
}

function IconCheck({ size = 14, color = '#ffffff', stroke = 2.6 }: InlineTablerProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M5 12l5 5l10 -10" />
    </Svg>
  )
}

function IconMailCheck({ size = 18, color = '#16a34a', stroke = 2 }: InlineTablerProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M11 19h-6a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v6" />
      <Path d="M3 7l9 6l9 -6" />
      <Path d="M15 19l2 2l4 -4" />
    </Svg>
  )
}

export type NativeAuthMode = 'signin' | 'signup' | 'forgotPassword'

export type AuthFormDraft = {
  fullName: string
  email: string
  ageBracket: 'adult_18_plus' | 'under_18'
  guardianName: string
  guardianEmail: string
  acceptedLegal: boolean
  signupStep: 1 | 2
}

const STANDARD_EASING = Easing.bezier(0.2, 0, 0, 1)
const SWITCHER_WIDTH = 272
const SWITCHER_PADDING = 3
const SEGMENT_WIDTH = (SWITCHER_WIDTH - SWITCHER_PADDING * 2) / 2

function GoogleLogoSvg({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <Path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <Path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <Path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </Svg>
  )
}

function ThemedAuthInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  hint,
  tokens,
  isDark,
  isGlass,
  secureTextEntry,
  showPasswordToggle,
  onTogglePassword,
  keyboardType,
  autoComplete,
  textContentType,
  autoCapitalize = 'none',
  returnKeyType = 'next',
  onSubmitEditing,
  rightHeaderElement,
  inputRef,
  shakeStyle,
}: {
  label: string
  value: string
  onChangeText: (val: string) => void
  placeholder: string
  error?: string
  hint?: string
  tokens: ThemeTokenSet
  isDark: boolean
  isGlass: boolean
  secureTextEntry?: boolean
  showPasswordToggle?: boolean
  onTogglePassword?: () => void
  keyboardType?: KeyboardTypeOptions
  autoComplete?: TextInputProps['autoComplete']
  textContentType?: TextInputProps['textContentType']
  autoCapitalize?: TextInputProps['autoCapitalize']
  returnKeyType?: TextInputProps['returnKeyType']
  onSubmitEditing?: () => void
  rightHeaderElement?: React.ReactNode
  inputRef?: React.RefObject<React.ComponentRef<typeof TextInput> | null>
  shakeStyle?: any
}) {
  const [focused, setFocused] = useState(false)

  const inputBg = isDark
    ? isGlass
      ? 'rgba(30, 41, 59, 0.72)'
      : tokens.surfaceContainerHigh
    : isGlass
      ? 'rgba(255, 255, 255, 0.88)'
      : tokens.surfaceContainerLow

  const borderColor = error
    ? tokens.errorOutline
    : focused
      ? tokens.focusOutline
      : tokens.borderInteractive

  return (
    <View style={styles.fieldGroup}>
      <View style={styles.fieldLabelRow}>
        <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>{label}</Text>
        {rightHeaderElement}
      </View>
      <Animated.View
        style={[
          styles.inputWrap,
          {
            backgroundColor: inputBg,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
          },
          shakeStyle,
        ]}
      >
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={tokens.textMuted}
          secureTextEntry={Boolean(secureTextEntry)}
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          textContentType={textContentType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          autoFocus={false}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          selectionColor={tokens.primary}
          style={[
            styles.textInput,
            { color: tokens.textPrimary },
            showPasswordToggle ? styles.textInputWithEye : null,
          ]}
        />
        {showPasswordToggle && onTogglePassword ? (
          <Pressable
            onPress={onTogglePassword}
            accessibilityRole="button"
            accessibilityLabel={secureTextEntry ? 'Show password' : 'Hide password'}
            accessibilityState={{ checked: !secureTextEntry }}
            hitSlop={6}
            style={styles.eyeBtn}
          >
            {secureTextEntry ? (
              <IconEye size={20} color={tokens.textSecondary} stroke={1.85} />
            ) : (
              <IconEyeOff size={20} color={tokens.textSecondary} stroke={1.85} />
            )}
          </Pressable>
        ) : null}
      </Animated.View>
      {hint && !error ? (
        <Text style={[styles.fieldHint, { color: tokens.textMuted }]}>{hint}</Text>
      ) : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.fieldError, { color: tokens.finExpense }]}>
          {error}
        </Text>
      ) : null}
    </View>
  )
}

export function NativeAuthScreen({
  mode,
  onModeChange,
  draft,
  onDraftChange,
  tokens,
  isGlass,
  isDark,
  reducedMotion,
  safeAreaTop,
  safeAreaBottom,
  onSignIn,
  onSignUp,
  onPasswordReset,
  onGoogleSignIn,
  onOpenLegalRoute,
}: {
  mode: NativeAuthMode
  onModeChange: (next: NativeAuthMode) => void
  draft: AuthFormDraft
  onDraftChange: (patch: Partial<AuthFormDraft>) => void
  tokens: ThemeTokenSet
  isGlass: boolean
  isDark: boolean
  reducedMotion: boolean
  safeAreaTop: number
  safeAreaBottom: number
  onSignIn: (email: string, password: string) => Promise<AuthResult>
  onSignUp: (input: SignUpInput) => Promise<AuthResult>
  onPasswordReset: (email: string) => Promise<AuthResult>
  onGoogleSignIn: () => Promise<void>
  onOpenLegalRoute: (route: 'privacyPolicy' | 'termsOfService') => void
}) {
  const isReduced = useMotionReduced(reducedMotion)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showSignInPassword, setShowSignInPassword] = useState(false)
  const [showSignUpPassword, setShowSignUpPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [inFlight, setInFlight] = useState(false)
  const [banner, setBanner] = useState<{ tone: 'error' | 'warning' | 'info' | 'success'; message: string } | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [recoverySubmitted, setRecoverySubmitted] = useState(false)
  const [recoveryCooldown, setRecoveryCooldown] = useState(0)

  const signInPasswordRef = useRef<React.ComponentRef<typeof TextInput> | null>(null)
  const signUpEmailRef = useRef<React.ComponentRef<typeof TextInput> | null>(null)
  const signUpPasswordRef = useRef<React.ComponentRef<typeof TextInput> | null>(null)
  const signUpConfirmRef = useRef<React.ComponentRef<typeof TextInput> | null>(null)

  // Reanimated shared values for form mode transition & scoped wrong-password shake
  const panelOpacity = useSharedValue(1)
  const panelTranslateX = useSharedValue(0)
  const passwordShakeX = useSharedValue(0)

  useEffect(() => {
    setBanner(null)
    setFieldErrors({})
    if (isReduced) {
      panelOpacity.value = 1
      panelTranslateX.value = 0
      return
    }
    panelOpacity.value = 0.01
    panelTranslateX.value = mode === 'signup' ? 12 : -12
    panelOpacity.value = withTiming(1, { duration: 190, easing: STANDARD_EASING })
    panelTranslateX.value = withSpring(0, MOTION_SPRINGS.gentle)
  }, [isReduced, mode, draft.signupStep, panelOpacity, panelTranslateX])

  useEffect(() => {
    if (recoveryCooldown <= 0) return
    const timer = setInterval(() => {
      setRecoveryCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [recoveryCooldown])

  const panelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: panelOpacity.value,
    transform: [{ translateX: panelTranslateX.value }],
  }))

  const passwordShakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: passwordShakeX.value }],
  }))

  const triggerPasswordShake = () => {
    if (isReduced) return
    passwordShakeX.value = withSequence(
      withTiming(-9, { duration: 48 }),
      withTiming(9, { duration: 48 }),
      withTiming(-6, { duration: 44 }),
      withTiming(6, { duration: 44 }),
      withTiming(-3, { duration: 40 }),
      withTiming(0, { duration: 40 }),
    )
  }

  const passwordStrength = useMemo(() => evaluatePasswordStrength(password), [password])

  const clearFieldError = (key: string) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const handleSwitchSegment = (target: 'signin' | 'signup') => {
    if (inFlight || mode === target) return
    void hapticSelection()
    onModeChange(target)
  }

  const handleSignInSubmit = async () => {
    if (inFlight) return
    const cleanEmail = draft.email.trim()
    setBanner(null)
    const nextErrors: Record<string, string> = {}
    if (!isValidEmail(cleanEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
    if (!password) {
      nextErrors.password = 'Enter your password to continue.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setInFlight(true)
    try {
      const res = await onSignIn(cleanEmail, password)
      if (!res.ok) {
        if (res.errorType === 'invalid_credentials') {
          setFieldErrors({ password: res.message || 'Incorrect password. Please try again.' })
          triggerPasswordShake()
          // Scoped haptic feedback ONLY on confirmed wrong password response
          void hapticError()
          signInPasswordRef.current?.focus()
        } else if (res.errorType === 'rate_limited' || res.errorType === 'network') {
          setBanner({ tone: 'warning', message: res.message })
        } else if (res.errorType === 'email_not_confirmed') {
          setBanner({ tone: 'info', message: res.message })
        } else {
          setBanner({ tone: 'error', message: res.message || 'Sign-in could not be completed.' })
        }
      }
    } finally {
      setInFlight(false)
    }
  }

  const handleSignUpNextStep = () => {
    if (inFlight) return
    setBanner(null)
    const nextErrors: Record<string, string> = {}
    if (draft.fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.'
    }
    if (!isValidEmail(draft.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.'
    }
    if (!passwordStrength.isAcceptable) {
      nextErrors.password = passwordStrength.feedback || 'Password must be at least 8 characters long.'
    }
    if (password !== confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }
    setFieldErrors({})
    void hapticSelection()
    onDraftChange({ signupStep: 2 })
  }

  const handleSignUpSubmit = async () => {
    if (inFlight) return
    setBanner(null)
    const cleanEmail = draft.email.trim()
    const nextErrors: Record<string, string> = {}

    if (draft.ageBracket === 'under_18') {
      const gName = draft.guardianName.trim()
      const gEmail = draft.guardianEmail.trim()
      if (gName.length < 2 || !isValidEmail(gEmail)) {
        nextErrors.guardian = 'Enter your parent or legal guardian’s full name and valid email address.'
      } else if (gEmail.toLowerCase() === cleanEmail.toLowerCase()) {
        nextErrors.guardian = 'Guardian email must differ from the minor account email.'
      }
    }
    if (!draft.acceptedLegal) {
      nextErrors.consent = 'Please confirm acceptance of the Terms of Service and Privacy Policy.'
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setInFlight(true)
    try {
      const res = await onSignUp({
        fullName: draft.fullName.trim(),
        email: cleanEmail,
        password,
        ageBracket: draft.ageBracket,
        guardianName: draft.ageBracket === 'under_18' ? draft.guardianName.trim() : undefined,
        guardianEmail: draft.ageBracket === 'under_18' ? draft.guardianEmail.trim() : undefined,
        acceptedLegal: draft.acceptedLegal,
      })
      if (res.ok) {
        if (res.requiresGuardianConsent) {
          setBanner({ tone: 'warning', message: res.message })
        } else if (res.requiresEmailVerification) {
          setBanner({ tone: 'success', message: res.message })
        }
      } else {
        setBanner({
          tone: res.errorType === 'network' ? 'warning' : 'error',
          message: res.message || 'Could not create account.',
        })
      }
    } finally {
      setInFlight(false)
    }
  }

  const handlePasswordResetSubmit = async () => {
    if (inFlight) return
    const cleanEmail = draft.email.trim()
    setBanner(null)
    if (!isValidEmail(cleanEmail)) {
      setFieldErrors({ email: 'Enter a valid email address.' })
      return
    }
    setFieldErrors({})
    setInFlight(true)
    try {
      const res = await onPasswordReset(cleanEmail)
      if (res.ok) {
        setRecoverySubmitted(true)
        setRecoveryCooldown(60)
        setBanner({ tone: 'success', message: res.message })
      } else {
        setBanner({
          tone: res.errorType === 'network' ? 'warning' : 'error',
          message: res.message,
        })
      }
    } finally {
      setInFlight(false)
    }
  }

  const headingCopy = useMemo(() => {
    if (mode === 'forgotPassword') {
      return {
        title: 'Recover your password',
        subtitle: 'Enter your registered email to receive secure reset instructions.',
      }
    }
    if (mode === 'signup') {
      return draft.signupStep === 2
        ? {
            title: 'Privacy & age verification',
            subtitle: 'Step 2 of 2 — Kenya Data Protection Act (2019) confirmation.',
          }
        : {
            title: 'Create your account',
            subtitle: 'Track expenses, budgets, M-PESA alerts, and loans in one place.',
          }
    }
    return {
      title: 'Welcome back',
      subtitle: 'Sign in cleanly to manage your expenses, M-PESA tracking, and budgets.',
    }
  }, [draft.signupStep, mode])

  const cardBg = isGlass
    ? isDark
      ? 'rgba(20, 26, 40, 0.78)'
      : 'rgba(255, 255, 255, 0.82)'
    : tokens.surfaceCard

  const switcherBg = isGlass
    ? isDark
      ? 'rgba(255, 255, 255, 0.08)'
      : 'rgba(15, 23, 42, 0.06)'
    : tokens.surfaceContainerHigh

  const indicatorBg = isGlass ? tokens.primary : tokens.primaryContainer
  const activeTabTextColor = isGlass ? tokens.onPrimary : tokens.onPrimaryContainer

  const bannerToneStyle = banner
    ? banner.tone === 'success'
      ? { bg: tokens.finIncomeBg, border: tokens.borderSubtle, text: tokens.finIncome }
      : banner.tone === 'warning'
        ? { bg: tokens.finWarningBg, border: tokens.borderSubtle, text: tokens.finWarning }
        : banner.tone === 'info'
          ? { bg: tokens.finInfoBg, border: tokens.borderSubtle, text: tokens.finInfo }
          : { bg: tokens.finExpenseBg, border: tokens.errorOutline, text: tokens.finExpense }
    : null

  const strengthColors = [tokens.finExpense, tokens.finWarning, '#eab308', tokens.finIncome]
  const strengthLabels = ['Too weak', 'Weak', 'Fair', 'Strong', 'Very strong']

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: tokens.bgCanvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Subtle Liquid Glass ambient backdrop accents */}
      {isGlass ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View
            style={[
              styles.ambientOrbTop,
              { backgroundColor: tokens.primary, opacity: isDark ? 0.14 : 0.09 },
            ]}
          />
          <View
            style={[
              styles.ambientOrbBottom,
              { backgroundColor: tokens.secondary, opacity: isDark ? 0.11 : 0.08 },
            ]}
          />
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(28, safeAreaTop + 14),
            paddingBottom: Math.max(32, safeAreaBottom + 20),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.shell}>
          {/* 1. LEFT-ALIGNED BRAND HEADER */}
          <View style={styles.brandHeader}>
            <View
              style={[
                styles.brandLogoTile,
                {
                  backgroundColor: tokens.surfaceElevated,
                  borderColor: isGlass || tokens.pureBlack ? tokens.borderSubtle : 'transparent',
                },
              ]}
            >
              <Image
                source={{ uri: BRAND_LOGO_DATA_URI }}
                style={styles.brandLogoImg}
                resizeMode="contain"
              />
            </View>
            <View style={styles.brandTextCol}>
              <Text style={[styles.brandName, { color: tokens.textPrimary }]}>XpenseTracker</Text>
              <Text style={[styles.brandTagline, { color: tokens.textSecondary }]}>
                Personal Finance Command Center
              </Text>
            </View>
          </View>

          {/* 2. LEFT-ALIGNED SIGN IN / CREATE ACCOUNT SWITCHER IMMEDIATELY BENEATH LOGO */}
          {mode === 'forgotPassword' ? (
            <Pressable
              onPress={() => {
                void hapticSelection()
                onModeChange('signin')
              }}
              style={[
                styles.backPill,
                {
                  backgroundColor: tokens.btnSurface,
                  borderColor: tokens.borderInteractive,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Back to Sign in"
            >
              <IconArrowLeft size={16} color={tokens.textPrimary} stroke={2} />
              <Text style={[styles.backPillText, { color: tokens.textPrimary }]}>Back to Sign in</Text>
            </Pressable>
          ) : (
            <View
              accessibilityRole="tablist"
              style={[
                styles.switcherTrack,
                {
                  backgroundColor: switcherBg,
                  borderColor: isGlass ? tokens.borderSubtle : 'transparent',
                },
              ]}
            >
              <AnimatedSegmentedIndicator
                activeIndex={mode === 'signup' ? 1 : 0}
                segmentCount={2}
                segmentWidth={SEGMENT_WIDTH}
                indicatorColor={indicatorBg}
                borderRadius={12}
                reducedMotion={reducedMotion}
              />
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'signin' }}
                onPress={() => handleSwitchSegment('signin')}
                style={styles.switcherTab}
              >
                <Text
                  style={[
                    styles.switcherTabText,
                    { color: mode === 'signin' ? activeTabTextColor : tokens.textSecondary },
                  ]}
                >
                  Sign in
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'signup' }}
                onPress={() => handleSwitchSegment('signup')}
                style={styles.switcherTab}
              >
                <Text
                  style={[
                    styles.switcherTabText,
                    { color: mode === 'signup' ? activeTabTextColor : tokens.textSecondary },
                  ]}
                >
                  Create account
                </Text>
              </Pressable>
            </View>
          )}

          {/* 3. LEFT-ALIGNED HEADING & SUPPORTING DESCRIPTION */}
          <Animated.View style={[styles.headingBlock, panelAnimatedStyle]}>
            <Text style={[styles.headingTitle, { color: tokens.textPrimary }]}>
              {headingCopy.title}
            </Text>
            <Text style={[styles.headingSubtitle, { color: tokens.textSecondary }]}>
              {headingCopy.subtitle}
            </Text>
          </Animated.View>

          {/* 4. FORM SURFACE CARD */}
          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: cardBg,
                borderColor: isGlass || tokens.pureBlack ? tokens.borderSubtle : 'transparent',
                borderRadius: isGlass ? 24 : 28,
              },
              panelAnimatedStyle,
            ]}
          >
            {banner && bannerToneStyle ? (
              <View
                accessibilityLiveRegion="polite"
                style={[
                  styles.banner,
                  {
                    backgroundColor: bannerToneStyle.bg,
                    borderColor: bannerToneStyle.border,
                  },
                ]}
              >
                <Text style={[styles.bannerText, { color: bannerToneStyle.text }]}>
                  {banner.message}
                </Text>
              </View>
            ) : null}

            {/* SIGN IN FORM */}
            {mode === 'signin' ? (
              <View style={styles.formStack}>
                <ThemedAuthInput
                  label="EMAIL ADDRESS"
                  value={draft.email}
                  onChangeText={(val) => {
                    onDraftChange({ email: val })
                    clearFieldError('email')
                  }}
                  placeholder="you@example.com"
                  error={fieldErrors.email}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  keyboardType="email-address"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  onSubmitEditing={() => signInPasswordRef.current?.focus()}
                />

                <ThemedAuthInput
                  label="PASSWORD"
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val)
                    clearFieldError('password')
                  }}
                  placeholder="Enter your password"
                  error={fieldErrors.password}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  secureTextEntry={!showSignInPassword}
                  showPasswordToggle
                  onTogglePassword={() => setShowSignInPassword((v) => !v)}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={() => void handleSignInSubmit()}
                  inputRef={signInPasswordRef}
                  shakeStyle={passwordShakeStyle}
                  rightHeaderElement={
                    <Pressable
                      onPress={() => {
                        void hapticSelection()
                        setRecoverySubmitted(false)
                        onModeChange('forgotPassword')
                      }}
                      hitSlop={8}
                      accessibilityRole="button"
                    >
                      <Text style={[styles.forgotLink, { color: tokens.primary }]}>
                        Forgot password?
                      </Text>
                    </Pressable>
                  }
                />

                <AnimatedButton
                  disabled={inFlight}
                  reducedMotion={reducedMotion}
                  onPress={() => void handleSignInSubmit()}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: tokens.primary,
                      shadowColor: isDark ? '#000' : tokens.primary,
                      opacity: inFlight ? 0.72 : 1,
                    },
                  ]}
                >
                  {inFlight ? (
                    <ActivityIndicator size="small" color={tokens.onPrimary} />
                  ) : null}
                  <Text style={[styles.primaryBtnText, { color: tokens.onPrimary }]}>
                    {inFlight ? 'Signing in…' : 'Sign in'}
                  </Text>
                </AnimatedButton>

                <View style={styles.dividerRow}>
                  <View style={[styles.dividerLine, { backgroundColor: tokens.surfaceDivider }]} />
                  <Text style={[styles.dividerText, { color: tokens.textMuted }]}>OR</Text>
                  <View style={[styles.dividerLine, { backgroundColor: tokens.surfaceDivider }]} />
                </View>

                <AnimatedButton
                  disabled={inFlight}
                  reducedMotion={reducedMotion}
                  onPress={() => void onGoogleSignIn()}
                  style={[
                    styles.googleBtn,
                    {
                      backgroundColor: tokens.btnInCardBg,
                      borderColor: tokens.borderInteractive,
                    },
                  ]}
                >
                  <GoogleLogoSvg size={19} />
                  <Text style={[styles.googleBtnText, { color: tokens.textPrimary }]}>
                    Continue with Google
                  </Text>
                </AnimatedButton>
              </View>
            ) : null}

            {/* CREATE ACCOUNT FORM — STEP 1 (Account Details) */}
            {mode === 'signup' && draft.signupStep === 1 ? (
              <View style={styles.formStack}>
                <View style={styles.stepHeaderRow}>
                  <View
                    style={[
                      styles.stepPill,
                      { backgroundColor: tokens.primaryContainer },
                    ]}
                  >
                    <Text style={[styles.stepPillText, { color: tokens.onPrimaryContainer }]}>
                      STEP 1 OF 2 · CREDENTIALS
                    </Text>
                  </View>
                </View>

                <ThemedAuthInput
                  label="FULL NAME"
                  value={draft.fullName}
                  onChangeText={(val) => {
                    onDraftChange({ fullName: val })
                    clearFieldError('fullName')
                  }}
                  placeholder="Amina Wanjiku"
                  error={fieldErrors.fullName}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  onSubmitEditing={() => signUpEmailRef.current?.focus()}
                />

                <ThemedAuthInput
                  label="EMAIL ADDRESS"
                  value={draft.email}
                  onChangeText={(val) => {
                    onDraftChange({ email: val })
                    clearFieldError('email')
                  }}
                  placeholder="you@example.com"
                  hint="Used for sign-in, password recovery, and data export verification."
                  error={fieldErrors.email}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  keyboardType="email-address"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  inputRef={signUpEmailRef}
                  onSubmitEditing={() => signUpPasswordRef.current?.focus()}
                />

                <ThemedAuthInput
                  label="PASSWORD"
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val)
                    clearFieldError('password')
                  }}
                  placeholder="At least 8 characters"
                  error={fieldErrors.password}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  secureTextEntry={!showSignUpPassword}
                  showPasswordToggle
                  onTogglePassword={() => setShowSignUpPassword((v) => !v)}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="next"
                  inputRef={signUpPasswordRef}
                  onSubmitEditing={() => signUpConfirmRef.current?.focus()}
                />

                {/* 4-Segment Password Strength Meter */}
                <View style={styles.strengthWrap}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3, 4].map((idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.strengthBar,
                          {
                            backgroundColor:
                              idx <= passwordStrength.score
                                ? strengthColors[Math.max(0, passwordStrength.score - 1)]
                                : tokens.surfaceContainerHigh,
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <View style={styles.strengthLabelRow}>
                    <Text style={[styles.strengthLabel, { color: tokens.textSecondary }]}>
                      {password ? strengthLabels[passwordStrength.score] : 'Password strength'}
                    </Text>
                    <Text style={[styles.strengthHint, { color: tokens.textMuted }]}>
                      {password ? passwordStrength.feedback : '8+ chars, uppercase & number'}
                    </Text>
                  </View>
                </View>

                <ThemedAuthInput
                  label="CONFIRM PASSWORD"
                  value={confirmPassword}
                  onChangeText={(val) => {
                    setConfirmPassword(val)
                    clearFieldError('confirmPassword')
                  }}
                  placeholder="Re-enter password"
                  error={fieldErrors.confirmPassword}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  secureTextEntry={!showConfirmPassword}
                  showPasswordToggle
                  onTogglePassword={() => setShowConfirmPassword((v) => !v)}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  inputRef={signUpConfirmRef}
                  onSubmitEditing={handleSignUpNextStep}
                />

                <AnimatedButton
                  disabled={inFlight}
                  reducedMotion={reducedMotion}
                  onPress={handleSignUpNextStep}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: tokens.primary,
                      shadowColor: isDark ? '#000' : tokens.primary,
                    },
                  ]}
                >
                  <Text style={[styles.primaryBtnText, { color: tokens.onPrimary }]}>
                    Continue to Verification
                  </Text>
                </AnimatedButton>

                <View style={styles.dividerRow}>
                  <View style={[styles.dividerLine, { backgroundColor: tokens.surfaceDivider }]} />
                  <Text style={[styles.dividerText, { color: tokens.textMuted }]}>OR</Text>
                  <View style={[styles.dividerLine, { backgroundColor: tokens.surfaceDivider }]} />
                </View>

                <AnimatedButton
                  disabled={inFlight}
                  reducedMotion={reducedMotion}
                  onPress={() => void onGoogleSignIn()}
                  style={[
                    styles.googleBtn,
                    {
                      backgroundColor: tokens.btnInCardBg,
                      borderColor: tokens.borderInteractive,
                    },
                  ]}
                >
                  <GoogleLogoSvg size={19} />
                  <Text style={[styles.googleBtnText, { color: tokens.textPrimary }]}>
                    Continue with Google
                  </Text>
                </AnimatedButton>
              </View>
            ) : null}

            {/* CREATE ACCOUNT FORM — STEP 2 (Kenya DPA Age Confirmation & Consent) */}
            {mode === 'signup' && draft.signupStep === 2 ? (
              <View style={styles.formStack}>
                <View style={styles.stepHeaderRow}>
                  <View style={[styles.stepPill, { backgroundColor: tokens.primaryContainer }]}>
                    <Text style={[styles.stepPillText, { color: tokens.onPrimaryContainer }]}>
                      STEP 2 OF 2 · PRIVACY &amp; CONSENT
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      void hapticSelection()
                      onDraftChange({ signupStep: 1 })
                    }}
                    hitSlop={8}
                  >
                    <Text style={[styles.forgotLink, { color: tokens.primary }]}>Edit details</Text>
                  </Pressable>
                </View>

                <View style={styles.fieldGroup}>
                  <View style={styles.fieldLabelRow}>
                    <Text style={[styles.fieldLabel, { color: tokens.textSecondary }]}>
                      AGE CONFIRMATION
                    </Text>
                    <Text style={[styles.fieldHintInline, { color: tokens.textMuted }]}>
                      Kenya DPA Compliance
                    </Text>
                  </View>
                  <View style={styles.ageRow}>
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ checked: draft.ageBracket === 'adult_18_plus' }}
                      onPress={() => {
                        void hapticSelection()
                        onDraftChange({ ageBracket: 'adult_18_plus' })
                        clearFieldError('guardian')
                      }}
                      style={[
                        styles.agePill,
                        {
                          backgroundColor:
                            draft.ageBracket === 'adult_18_plus'
                              ? tokens.selectedBg
                              : tokens.btnInCardBg,
                          borderColor:
                            draft.ageBracket === 'adult_18_plus'
                              ? tokens.selectedBorder
                              : tokens.borderInteractive,
                          borderWidth: draft.ageBracket === 'adult_18_plus' ? 1.5 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.ageTitle, { color: tokens.textPrimary }]}>18 or older</Text>
                      <Text style={[styles.ageSub, { color: tokens.textSecondary }]}>
                        Standard account
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ checked: draft.ageBracket === 'under_18' }}
                      onPress={() => {
                        void hapticSelection()
                        onDraftChange({ ageBracket: 'under_18' })
                      }}
                      style={[
                        styles.agePill,
                        {
                          backgroundColor:
                            draft.ageBracket === 'under_18'
                              ? tokens.selectedBg
                              : tokens.btnInCardBg,
                          borderColor:
                            draft.ageBracket === 'under_18'
                              ? tokens.selectedBorder
                              : tokens.borderInteractive,
                          borderWidth: draft.ageBracket === 'under_18' ? 1.5 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.ageTitle, { color: tokens.textPrimary }]}>Under 18</Text>
                      <Text style={[styles.ageSub, { color: tokens.textSecondary }]}>
                        Guardian consent
                      </Text>
                    </Pressable>
                  </View>
                  <Text style={[styles.fieldHint, { color: tokens.textMuted }]}>
                    We only record your age bracket — never national IDs or forced full birthdates.
                  </Text>
                </View>

                {draft.ageBracket === 'under_18' ? (
                  <View
                    style={[
                      styles.guardianBox,
                      {
                        backgroundColor: tokens.finWarningBg,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[styles.guardianNote, { color: tokens.textPrimary }]}>
                      Accounts under 18 stay restricted with SMS auto-detection disabled until a parent or legal guardian verifies consent.
                    </Text>
                    <ThemedAuthInput
                      label="PARENT / GUARDIAN FULL NAME"
                      value={draft.guardianName}
                      onChangeText={(val) => {
                        onDraftChange({ guardianName: val })
                        clearFieldError('guardian')
                      }}
                      placeholder="Parent or guardian name"
                      tokens={tokens}
                      isDark={isDark}
                      isGlass={isGlass}
                      autoCapitalize="words"
                    />
                    <ThemedAuthInput
                      label="PARENT / GUARDIAN EMAIL"
                      value={draft.guardianEmail}
                      onChangeText={(val) => {
                        onDraftChange({ guardianEmail: val })
                        clearFieldError('guardian')
                      }}
                      placeholder="guardian@example.com"
                      error={fieldErrors.guardian}
                      tokens={tokens}
                      isDark={isDark}
                      isGlass={isGlass}
                      keyboardType="email-address"
                    />
                  </View>
                ) : null}

                {/* Explicit Legal Consent Checkbox */}
                <View style={styles.consentBlock}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: draft.acceptedLegal }}
                    onPress={() => {
                      void hapticSelection()
                      onDraftChange({ acceptedLegal: !draft.acceptedLegal })
                      clearFieldError('consent')
                    }}
                    style={styles.consentRow}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          backgroundColor: draft.acceptedLegal
                            ? tokens.primary
                            : tokens.surfaceContainerLow,
                          borderColor: draft.acceptedLegal
                            ? tokens.selectedBorder
                            : tokens.borderInteractive,
                          borderWidth: draft.acceptedLegal ? 1.5 : 1,
                        },
                      ]}
                    >
                      {draft.acceptedLegal ? (
                        <IconCheck size={14} color={tokens.onPrimary} stroke={2.6} />
                      ) : null}
                    </View>
                    <Text style={[styles.consentText, { color: tokens.textSecondary }]}>
                      I agree to the{' '}
                      <Text
                        onPress={() => onOpenLegalRoute('termsOfService')}
                        style={[styles.consentLink, { color: tokens.primary }]}
                      >
                        Terms of Service
                      </Text>{' '}
                      and acknowledge the{' '}
                      <Text
                        onPress={() => onOpenLegalRoute('privacyPolicy')}
                        style={[styles.consentLink, { color: tokens.primary }]}
                      >
                        Privacy Policy
                      </Text>{' '}
                      (Kenya Data Protection Act, 2019).
                    </Text>
                  </Pressable>
                  {fieldErrors.consent ? (
                    <Text style={[styles.fieldError, { color: tokens.finExpense }]}>
                      {fieldErrors.consent}
                    </Text>
                  ) : null}
                </View>

                <AnimatedButton
                  disabled={inFlight}
                  reducedMotion={reducedMotion}
                  onPress={() => void handleSignUpSubmit()}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: tokens.primary,
                      shadowColor: isDark ? '#000' : tokens.primary,
                      opacity: inFlight ? 0.72 : 1,
                    },
                  ]}
                >
                  {inFlight ? (
                    <ActivityIndicator size="small" color={tokens.onPrimary} />
                  ) : null}
                  <Text style={[styles.primaryBtnText, { color: tokens.onPrimary }]}>
                    {inFlight ? 'Creating account…' : 'Create account'}
                  </Text>
                </AnimatedButton>
              </View>
            ) : null}

            {/* PASSWORD RECOVERY FORM */}
            {mode === 'forgotPassword' ? (
              <View style={styles.formStack}>
                <ThemedAuthInput
                  label="EMAIL ADDRESS"
                  value={draft.email}
                  onChangeText={(val) => {
                    onDraftChange({ email: val })
                    clearFieldError('email')
                  }}
                  placeholder="you@example.com"
                  error={fieldErrors.email}
                  tokens={tokens}
                  isDark={isDark}
                  isGlass={isGlass}
                  keyboardType="email-address"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="done"
                  onSubmitEditing={() => void handlePasswordResetSubmit()}
                />

                <AnimatedButton
                  disabled={inFlight}
                  reducedMotion={reducedMotion}
                  onPress={() => void handlePasswordResetSubmit()}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: tokens.primary,
                      shadowColor: isDark ? '#000' : tokens.primary,
                      opacity: inFlight ? 0.72 : 1,
                    },
                  ]}
                >
                  {inFlight ? (
                    <ActivityIndicator size="small" color={tokens.onPrimary} />
                  ) : null}
                  <Text style={[styles.primaryBtnText, { color: tokens.onPrimary }]}>
                    {inFlight ? 'Sending…' : 'Send Recovery Instructions'}
                  </Text>
                </AnimatedButton>

                {recoverySubmitted ? (
                  <View
                    style={[
                      styles.recoveryBox,
                      {
                        backgroundColor: tokens.finIncomeBg,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.recoveryTitleRow}>
                      <IconMailCheck size={18} color={tokens.finIncome} stroke={2} />
                      <Text style={[styles.recoveryTitle, { color: tokens.finIncome }]}>
                        Recovery request submitted
                      </Text>
                    </View>
                    <Text style={[styles.recoveryStep, { color: tokens.textSecondary }]}>
                      1. Check your inbox and spam folder for a password reset email.
                    </Text>
                    <Text style={[styles.recoveryStep, { color: tokens.textSecondary }]}>
                      2. Open the secure link to choose a new password, then return here to sign in.
                    </Text>
                    <View style={styles.recoveryFooter}>
                      <Text style={[styles.recoveryCountdown, { color: tokens.textMuted }]}>
                        {recoveryCooldown > 0
                          ? `Resend available in ${recoveryCooldown}s`
                          : 'Didn’t receive it? You can resend now.'}
                      </Text>
                      <Pressable
                        disabled={recoveryCooldown > 0 || inFlight}
                        onPress={() => void handlePasswordResetSubmit()}
                        style={{ opacity: recoveryCooldown > 0 || inFlight ? 0.45 : 1 }}
                      >
                        <Text style={[styles.forgotLink, { color: tokens.primary }]}>
                          Resend email
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            ) : null}
          </Animated.View>

          {/* Compact Left-Aligned Legal Footer (no redundant Sign-in / Sign-up switch link) */}
          <View style={styles.legalFooter}>
            <Pressable onPress={() => onOpenLegalRoute('privacyPolicy')} hitSlop={8}>
              <Text style={[styles.legalLink, { color: tokens.textSecondary }]}>Privacy Policy</Text>
            </Pressable>
            <Text style={[styles.legalDot, { color: tokens.textMuted }]}>·</Text>
            <Pressable onPress={() => onOpenLegalRoute('termsOfService')} hitSlop={8}>
              <Text style={[styles.legalLink, { color: tokens.textSecondary }]}>Terms of Service</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  ambientOrbTop: {
    position: 'absolute',
    top: -80,
    left: -60,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  ambientOrbBottom: {
    position: 'absolute',
    bottom: -90,
    right: -50,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
  },
  shell: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  brandLogoTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  brandLogoImg: {
    width: 36,
    height: 36,
    borderRadius: 10,
  },
  brandTextCol: {
    flex: 1,
  },
  brandName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.35,
  },
  brandTagline: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
  switcherTrack: {
    width: SWITCHER_WIDTH,
    height: 44,
    borderRadius: 15,
    borderWidth: 1,
    padding: SWITCHER_PADDING,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: 20,
    position: 'relative',
  },
  switcherTab: {
    width: SEGMENT_WIDTH,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  switcherTabText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  backPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
    elevation: 2,
  },
  backPillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  headingBlock: {
    marginBottom: 18,
  },
  headingTitle: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  headingSubtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    marginTop: 5,
  },
  card: {
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  banner: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 14,
  },
  bannerText: {
    fontSize: 12.5,
    fontWeight: '600',
    lineHeight: 18,
  },
  formStack: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.7,
  },
  fieldHintInline: {
    fontSize: 11,
    fontWeight: '500',
  },
  inputWrap: {
    height: 52,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  textInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 15,
    fontSize: 15,
    fontWeight: '500',
  },
  textInputWithEye: {
    paddingRight: 50,
  },
  eyeBtn: {
    position: 'absolute',
    right: 4,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  fieldHint: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  fieldError: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
  forgotLink: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  primaryBtn: {
    width: '100%',
    height: 52,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  googleBtn: {
    width: '100%',
    height: 50,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.10,
    shadowRadius: 8,
    elevation: 3,
  },
  googleBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  stepPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  strengthWrap: {
    gap: 6,
    marginTop: -4,
  },
  strengthBars: {
    flexDirection: 'row',
    gap: 6,
    height: 5,
  },
  strengthBar: {
    flex: 1,
    borderRadius: 999,
  },
  strengthLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  strengthLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  strengthHint: {
    fontSize: 11,
    flexShrink: 1,
    textAlign: 'right',
  },
  ageRow: {
    flexDirection: 'row',
    gap: 10,
  },
  agePill: {
    flex: 1,
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
  },
  ageTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  ageSub: {
    fontSize: 11,
    marginTop: 2,
  },
  guardianBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  guardianNote: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 17,
  },
  consentBlock: {
    gap: 6,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  consentText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
  },
  consentLink: {
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  recoveryBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  recoveryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recoveryTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  recoveryStep: {
    fontSize: 12,
    lineHeight: 17,
  },
  recoveryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  recoveryCountdown: {
    fontSize: 11,
    fontWeight: '600',
  },
  legalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    paddingLeft: 4,
  },
  legalLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  legalDot: {
    fontSize: 12,
  },
})
