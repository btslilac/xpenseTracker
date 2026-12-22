import { StatusBar } from 'expo-status-bar'
import * as SplashScreen from 'expo-splash-screen'
import * as SystemUI from 'expo-system-ui'
import * as WebBrowser from 'expo-web-browser'
import * as ImagePicker from 'expo-image-picker'
import * as Notifications from 'expo-notifications'

// Hold native splash until session + theme + first-launch state are resolved (zero blank frame)
void SplashScreen.preventAutoHideAsync().catch(() => {})
import {
  acknowledgeLoanNotificationsOnAppOpen,
  checkAndPushLoanNotifications,
  initLoanNotifications,
  pushPenaltyAppliedNotification,
} from './src/lib/loanNotifications'
import { generateAndShareAgreementStatementPdf } from './src/lib/pdfStatement'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, ActivityIndicator, AppState, Image, Keyboard, Linking, Platform, Share, StyleSheet, View, BackHandler, useColorScheme, Vibration, Text } from 'react-native'
import {
  AnimatedButton,
  AnimatedCard,
  AnimatedModal,
  AnimatedOverlay,
  AnimatedScreen,
  AnimatedSkeleton,
  FirstLaunchIntroOverlay,
} from './src/motion'
import {
  NativeAuthScreen,
  type AuthFormDraft,
  type NativeAuthMode,
} from './src/components/NativeAuthScreen'
import {
  BiometricUnlockOverlay,
  type BiometricUnlockStatus,
} from './src/components/BiometricUnlockOverlay'
import { loadEnrolledFaceTemplate, saveEnrolledFaceTemplate } from './src/lib/faceBiometricStorage'
import type { EnrolledFaceTemplate } from './src/lib/faceRecognitionEngine'
import {
  BIOMETRIC_AUTH_TYPE,
  BIOMETRIC_LOCK_STORAGE_KEY,
  BIOMETRIC_METHOD_STORAGE_KEY,
  getBiometricCopy,
  normalizeBiometricMethod,
  resolveEffectiveBiometricMode,
  summarizeBiometricCapabilities,
} from './src/lib/biometrics'
import type { BiometricMethod } from './src/types'
import {
  FIRST_LAUNCH_STORAGE_KEY,
  parseFirstLaunchCompleted,
  serializeFirstLaunchCompleted,
  shouldPlayFirstLaunchIntro,
} from './src/lib/firstLaunchState'
import { BRAND_LOGO_DATA_URI } from './src/lib/brandLogo'
import * as LocalAuthentication from 'expo-local-authentication'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { hapticSelection, hapticLight, hapticMedium, hapticSuccess, hapticError } from './src/lib/haptics'
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { WebView } from 'react-native-webview'
import { AppProvider, useApp } from './src/context/AppContext'
import { getNativeGoogleSignin } from './src/native/googleAuth'
import { fetchNativeDynamicPalette, type DynamicColorPayload } from './src/native/dynamicColor'
import { resolveAppearance } from './src/lib/appearance'
import { generateThemeCss, getThemeBridgeVariables } from './src/bridge/themeTokens'
import {
  checkCrossedBudgetAlertThreshold,
  computeBudgetMetrics,
  formatCurrency,
  getAccountSummary,
  normalizeBudgetAlertThresholds,
  normalizeBudgetCycleStartDay,
} from './src/lib/finance'
import { allocateWaterfallPayment, calculateAgreementBalances, isCasualAgreement } from './src/lib/lendingFinance'
import { buildUserDataExportPackage, SMS_DISCLOSURE_VERSION } from './src/lib/legal/complianceDocuments'
import { smsDetectionService, type OsPermissionsSnapshot } from './src/lib/sms/smsDetectionService'
import type { PendingSmsDetection } from './src/lib/sms/smsParser.types'

WebBrowser.maybeCompleteAuthSession()
import {
  getSetupMessage,
  getGoogleNativeWebClientId,
  isGoogleAuthConfigured,
} from './src/lib/supabase'
import { APP_VERSION } from './src/lib/appVersion'
import { checkForAppUpdate } from './src/lib/updateChecker'
import {
  computeDownloadProgress,
  mapPlayInstallStatusToState,
  resolveUpdateSnapshot,
  type UpdateUiSnapshot,
} from './src/lib/inAppUpdateState'
import {
  addNativePlayUpdateListener,
  checkNativePlayUpdate,
  completeNativeFlexibleUpdate,
  getNativeDistributionInfo,
  startNativeFlexibleUpdate,
  startNativeImmediateUpdate,
  unregisterNativePlayUpdateListener,
} from './src/native/inAppUpdate'
import {
  downloadDirectApkUpdate,
  getCachedDirectApk,
  installDirectApkUpdate,
  isDirectApkDownloadActive,
} from './src/lib/directApkUpdater'
import {
  markUpdateVersionAnnounced,
  notifyUpdateReadyInBackground,
  shouldAnnounceUpdateVersion,
} from './src/lib/updateNotifications'
import type { AppReleaseMetadata } from './src/types'
import {
  addPendingExpenseListener,
  getPendingSmsEvents,
  isSmsExpenseCaptureAvailable,
  removePendingSmsEvents,
  scanRecentInboxSmsEvents,
  syncSmsExpenseCaptureConfiguration,
} from './src/native/smsExpenseCapture'
import { buildStitchHtml, buildStitchRoutePayload, type StitchRoute } from './src/stitchBridge'
import { getCachedAnalyticsView } from './src/bridge/payloads/analytics'

const mainRoutes: StitchRoute[] = [
  'dashboard',
  'transactions',
  'analytics',
  'addExpense',
  'profile',
  'lendingDashboard',
  'lendingAgreements',
  'lendingAnalytics',
]
const bottomNavRoutes: StitchRoute[] = ['dashboard', 'analytics', 'addExpense', 'transactions', 'profile']
const authPlatform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'web' ? 'web' : 'android'

const INJECTED_SWIPE_SCRIPT = `
  (function() {
    if (window.__xpSwipeInstalled) { true; } else {
    window.__xpSwipeInstalled = true;
    let touchstartX = 0;
    let touchstartY = 0;
    let blocked = false;
    // Elements that own horizontal gestures: page-level swipe navigation must ignore them.
    const OWNERS = '.swipe-row, [data-no-page-swipe], .overflow-x-auto, .xp-carousel, input, textarea, select, [role="slider"], [data-modal-open]';
    function isHorizScrollable(el) {
      while (el && el !== document.body) {
        if (el.scrollWidth > el.clientWidth + 4) {
          const ox = getComputedStyle(el).overflowX;
          if (ox === 'auto' || ox === 'scroll') return true;
        }
        el = el.parentElement;
      }
      return false;
    }
    document.addEventListener('touchstart', function(e) {
      touchstartX = e.changedTouches[0].screenX;
      touchstartY = e.changedTouches[0].screenY;
      const t = e.target;
      blocked = !!(t && t.closest && t.closest(OWNERS)) || isHorizScrollable(t) || !!window.__xpOpenRow;
    }, {passive: true});
    document.addEventListener('touchend', function(e) {
      if (blocked) { blocked = false; return; }
      let touchendX = e.changedTouches[0].screenX;
      let touchendY = e.changedTouches[0].screenY;
      let diffX = touchendX - touchstartX;
      let diffY = touchendY - touchstartY;
      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 100) {
        if (diffX > 0) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'swipe.right' }));
        } else {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'swipe.left' }));
        }
      }
    }, {passive: true});

    // Theme-aware Scroll-to-Top button (shown after a scroll threshold).
    (function() {
      let scroller = null;
      let btn = null;
      function ensure() {
        if (btn && document.body.contains(btn)) return btn;
        btn = document.createElement('button');
        btn.id = 'xp-scroll-top';
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Scroll to top');
        btn.innerHTML = '<span class="material-symbols-outlined">keyboard_arrow_up</span>';
        btn.addEventListener('click', function() {
          const el = scroller || window;
          const reduced = document.documentElement.classList.contains('reduced-motion') ||
            (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
          el.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
        });
        document.body.appendChild(btn);
        return btn;
      }
      let ticking = false;
      document.addEventListener('scroll', function(e) {
        const target = e.target === document ? null : e.target;
        if (target && target.scrollHeight > target.clientHeight) scroller = target;
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function() {
          ticking = false;
          const y = scroller ? scroller.scrollTop : (window.scrollY || document.documentElement.scrollTop);
          const b = ensure();
          b.classList.toggle('xp-visible', y > 480);
        });
      }, {passive: true, capture: true});
    })();
    // Keep bottom nav hidden while soft keyboard / text input is active,
    // and pin #xpense-top-header flush to visualViewport top so keyboard open never shifts it off-screen
    (function() {
      const TEXT_INPUT_SEL = 'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="button"]):not([type="submit"]):not([type="reset"]), textarea, [contenteditable="true"]';
      let nativeKbOpen = false;
      const vv = window.visualViewport;
      function syncViewportHeaderPin() {
        const offsetTop = vv ? Math.max(0, Math.round(vv.offsetTop)) : 0;
        document.documentElement.style.setProperty('--xp-vv-top', offsetTop + 'px');
      }
      window.__xpSyncHeaderPin = syncViewportHeaderPin;
      if (vv) {
        vv.addEventListener('resize', syncViewportHeaderPin, { passive: true });
        vv.addEventListener('scroll', syncViewportHeaderPin, { passive: true });
      }
      window.addEventListener('scroll', syncViewportHeaderPin, { passive: true });
      window.addEventListener('resize', syncViewportHeaderPin, { passive: true });
      syncViewportHeaderPin();

      window.__xpSetKeyboardOpen = function(open) {
        nativeKbOpen = !!open;
        document.documentElement.classList.toggle('xp-keyboard-open', nativeKbOpen);
        syncViewportHeaderPin();
        setTimeout(syncViewportHeaderPin, 80);
        setTimeout(syncViewportHeaderPin, 260);
      };
      document.addEventListener('focusin', function(e) {
        if (e.target && e.target.matches && e.target.matches(TEXT_INPUT_SEL)) {
          document.documentElement.classList.add('xp-keyboard-open');
          setTimeout(syncViewportHeaderPin, 60);
          setTimeout(syncViewportHeaderPin, 240);
        }
      }, true);
      document.addEventListener('focusout', function() {
        setTimeout(function() {
          if (nativeKbOpen) return;
          const active = document.activeElement;
          const stillEditing = !!(active && active.matches && active.matches(TEXT_INPUT_SEL));
          if (!stillEditing) {
            document.documentElement.classList.remove('xp-keyboard-open');
            syncViewportHeaderPin();
          }
        }, 80);
      }, true);
    })();
    }
  })();
  true;
`;

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootApp />
      </AppProvider>
    </SafeAreaProvider>
  )
}

function RootApp() {
  const {
    addCategory,
    updateCategory,
    deleteCategory,
    reorderCategories,
    addTransaction,
    deleteTransaction,
    currentAccount,
    isAuthenticated,
    isReady,
    authProviders,
    lastSignInAt,
    signInWithGoogleIdToken,
    signInWithGoogleOAuth,
    signInWithEmail,
    signUpWithEmail,
    requestPasswordReset,
    verifyGuardianConsentCode,
    submitPrivacyRequest,
    withdrawSmsConsent,
    signOut,
    signOutAllDevices,
    updateSettings,
    deleteAccount,
    loanAgreements,
    loanPayments,
    lendingProfile,
    addLoanAgreement,
    updateLoanAgreement,
    applySuggestedPenalty,
    ignoreSuggestedPenalty,
    updatePenaltyTerms,
    addPenaltyRollover,
    renewLoanAgreement,
    archiveLoanAgreement,
    unarchiveLoanAgreement,
    addLoanPayment,
    reverseLoanPayment,
    updateLendingProfile,
    setLendingEnabled,
    setHideSettledLoans,
    setAppearance,
    resetAppearance,
    retrySync,
    localAppearance,
    syncStatus,
  } = useApp()

  const [authStack, setAuthStack] = useState<StitchRoute[]>(['signin'])
  const [authParams, setAuthParams] = useState<Record<string, string>>({})
  const [authDraft, setAuthDraft] = useState<AuthFormDraft>({
    fullName: '',
    email: '',
    ageBracket: 'adult_18_plus',
    guardianName: '',
    guardianEmail: '',
    acceptedLegal: false,
    signupStep: 1,
  })
  const [firstLaunchChecked, setFirstLaunchChecked] = useState(false)
  const [hasCompletedFirstLaunch, setHasCompletedFirstLaunch] = useState(true)
  const splashHiddenRef = useRef(false)
  const [authTransition, setAuthTransition] = useState<{ title: string; subtitle: string } | null>(null)
  const authRoute = authStack[authStack.length - 1] || 'signin'
  const setAuthRoute = useCallback((route: StitchRoute, params: Record<string, string> = {}) => {
    setAuthParams(params)
    setAuthStack([route])
  }, [])

  useEffect(() => {
    let mounted = true
    void AsyncStorage.getItem(FIRST_LAUNCH_STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return
        setHasCompletedFirstLaunch(parseFirstLaunchCompleted(raw))
        setFirstLaunchChecked(true)
      })
      .catch(() => {
        if (!mounted) return
        setHasCompletedFirstLaunch(true)
        setFirstLaunchChecked(true)
      })
    return () => {
      mounted = false
    }
  }, [])

  const handleFirstLaunchIntroComplete = useCallback(() => {
    setHasCompletedFirstLaunch(true)
    void AsyncStorage.setItem(FIRST_LAUNCH_STORAGE_KEY, serializeFirstLaunchCompleted()).catch(() => {})
  }, [])
  const isMinorRestricted = Boolean(
    currentAccount?.settings.compliance?.isMinor &&
    currentAccount?.settings.compliance?.guardianConsentStatus !== 'verified'
  )
  const [routeStack, setRouteStack] = useState<StitchRoute[]>(['dashboard'])
  const [currentParams, setCurrentParams] = useState<Record<string, string>>({})
  const navDirectionRef = useRef<'tab' | 'forward' | 'back'>('tab')
  const preferredWorkspaceRef = useRef<'expenses' | 'lending'>('expenses')
  const isSyncingCapturedExpenses = useRef(false)
  const updateSnapshotRef = useRef<UpdateUiSnapshot | null>(null)
  const updateCheckInFlightRef = useRef(false)
  const pendingApkInstallVersionRef = useRef<string | null>(null)
  const appStateRef = useRef(AppState.currentState)
  const insets = useSafeAreaInsets()
  const colorScheme = useColorScheme()

  // Immediate WebView HTML tracking (UI-thread transitions handled by Reanimated)
  const activeWebSourceRef = useRef<{ routeKey: string; html: string }>({ routeKey: '', html: '' })
  const [statusBarOverride, setStatusBarOverride] = useState<'light' | 'dark' | null>(null)

  // OS Permissions Diagnostics (silent check) + SMS Classification Queue + Budget Overrun
  const [osPermissions, setOsPermissions] = useState<OsPermissionsSnapshot>({
    notificationsGranted: false,
    smsGranted: false,
    notificationListenerGranted: false,
    overlayGranted: false,
    platform: authPlatform,
  })
  const [activeSmsDetection, setActiveSmsDetection] = useState<{
    detection: PendingSmsDetection
    queueCount: number
  } | null>(null)
  const presentedSmsKeyRef = useRef<string | null>(null)
  const activeSmsDetectionRef = useRef(activeSmsDetection)
  activeSmsDetectionRef.current = activeSmsDetection
  const authTransitionRef = useRef(authTransition)
  authTransitionRef.current = authTransition
  const pendingSmsCreateLinkRef = useRef<string | null>(null)
  const [budgetOverrunPrompt, setBudgetOverrunPrompt] = useState<{
    amount: number
    monthlyBudget: number
    currentExpenses: number
  } | null>(null)

  // Webview ref for programmatic injections (modals, theme live-apply, etc.)
  const webViewRef = useRef<any>(null)
  const isWebViewLoadedRef = useRef(false)
  const [webLoadTick, setWebLoadTick] = useState(0)
  const latestReleaseRef = useRef<AppReleaseMetadata | null>(null)
  const webModalOpenRef = useRef(false)
  const queuedWebScriptRef = useRef<string | null>(null)
  const pendingConfirmMapRef = useRef<Record<string, () => void>>({})

  // Biometric App Lock & Native Fallback Feedback State (used only when WebView is unavailable)
  const [isAppLocked, setIsAppLocked] = useState(false)
  const [biometricUnlockStatus, setBiometricUnlockStatus] = useState<BiometricUnlockStatus>('idle')
  const [localBiometricMethod, setLocalBiometricMethod] = useState<BiometricMethod>('auto')
  const [supportedBiometricTypes, setSupportedBiometricTypes] = useState<number[]>([])
  const isAuthenticatingRef = useRef(false)
  const unlockDismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const biometricMethodRef = useRef<BiometricMethod>('auto')
  const supportedBiometricTypesRef = useRef<number[]>([])
  const reducedMotionRef = useRef(false)
  const [enrolledFaceTemplate, setEnrolledFaceTemplate] = useState<EnrolledFaceTemplate | null>(null)
  const [isFaceEnrollModalOpen, setIsFaceEnrollModalOpen] = useState(false)
  const enrolledFaceTemplateRef = useRef<EnrolledFaceTemplate | null>(null)
  enrolledFaceTemplateRef.current = enrolledFaceTemplate
  const faceAccountId = currentAccount?.id || 'default'
  useEffect(() => {
    let active = true
    void loadEnrolledFaceTemplate(faceAccountId)
      .then((tpl) => { if (active) setEnrolledFaceTemplate(tpl) })
      .catch(() => { if (active) setEnrolledFaceTemplate(null) })
    return () => { active = false }
  }, [faceAccountId])
  const [nativeFallbackModal, setNativeFallbackModal] = useState<{
    variant: 'success' | 'error' | 'warning' | 'info' | 'offline'
    title: string
    message: string
    confirmLabel: string
    cancelLabel?: string
    onConfirm?: () => void
  } | null>(null)

  const showAppToast = useCallback((
    message: string,
    variant: 'success' | 'error' | 'warning' | 'info' | 'offline' = 'info',
    queueForNextLoad = false
  ) => {
    const script = `if (window.__stitchToast) { window.__stitchToast(${JSON.stringify({ message, variant })}); }`
    if (queueForNextLoad || !isWebViewLoadedRef.current || !webViewRef.current) {
      queuedWebScriptRef.current = script
    } else {
      webViewRef.current.injectJavaScript(`${script} true;`)
    }
  }, [])

  const showAppFeedback = useCallback((opts: {
    variant?: 'success' | 'error' | 'warning' | 'info' | 'offline'
    title: string
    message: string
    primaryLabel?: string
    queueForNextLoad?: boolean
  }) => {
    const payload = {
      variant: opts.variant || 'info',
      title: opts.title,
      message: opts.message,
      primaryLabel: opts.primaryLabel || 'OK',
    }
    if ((isWebViewLoadedRef.current || activeWebSourceRef.current.html) && webViewRef.current) {
      const script = `if (window.__stitchFeedback) { window.__stitchFeedback(${JSON.stringify(payload)}); }`
      if (opts.queueForNextLoad || !isWebViewLoadedRef.current) {
        queuedWebScriptRef.current = script
      } else {
        webViewRef.current.injectJavaScript(`${script} true;`)
      }
    } else {
      setNativeFallbackModal({
        variant: payload.variant,
        title: payload.title,
        message: payload.message,
        confirmLabel: payload.primaryLabel,
      })
    }
  }, [])

  const showAppConfirm = useCallback((opts: {
    variant?: 'danger' | 'warning' | 'info'
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
    onConfirm: () => void
  }) => {
    if (isWebViewLoadedRef.current && webViewRef.current) {
      const actionId = `cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      pendingConfirmMapRef.current[actionId] = opts.onConfirm
      const payload = {
        variant: opts.variant || 'info',
        title: opts.title,
        message: opts.message,
        confirmLabel: opts.confirmLabel || 'Confirm',
        cancelLabel: opts.cancelLabel || 'Cancel',
        actionId,
      }
      webViewRef.current.injectJavaScript(`if (window.__stitchConfirm) { window.__stitchConfirm(${JSON.stringify(payload)}); } true;`)
    } else {
      setNativeFallbackModal({
        variant: opts.variant === 'danger' ? 'error' : (opts.variant || 'info'),
        title: opts.title,
        message: opts.message,
        confirmLabel: opts.confirmLabel || 'Confirm',
        cancelLabel: opts.cancelLabel || 'Cancel',
        onConfirm: opts.onConfirm,
      })
    }
  }, [])

  const preferredBiometricMethod: BiometricMethod = Platform.OS === 'android'
    ? 'fingerprint'
    : normalizeBiometricMethod(currentAccount?.settings?.biometricMethod ?? localBiometricMethod)
  biometricMethodRef.current = preferredBiometricMethod
  supportedBiometricTypesRef.current = supportedBiometricTypes

  const biometricCapabilities = useMemo(
    () => summarizeBiometricCapabilities(supportedBiometricTypes),
    [supportedBiometricTypes]
  )
  // Always use the phone's own OS biometrics (BiometricPrompt / Face ID) — no in-app face matching.
  const useCameraFaceUnlock = false
  const activeBiometricMode = useMemo(
    () => resolveEffectiveBiometricMode(preferredBiometricMethod, supportedBiometricTypes),
    [preferredBiometricMethod, supportedBiometricTypes]
  )

  const handleSelectBiometricMethod = useCallback(async (method: BiometricMethod) => {
    const normalized = normalizeBiometricMethod(method)
    setLocalBiometricMethod(normalized)
    biometricMethodRef.current = normalized
    void AsyncStorage.setItem(BIOMETRIC_METHOD_STORAGE_KEY, normalized).catch(() => {})
    if (currentAccount) {
      await updateSettings({ biometricMethod: normalized }).catch(() => {})
    }
  }, [currentAccount, updateSettings])

  const authenticateWithBiometrics = useCallback(async (overrideMethod?: BiometricMethod) => {
    if (isAuthenticatingRef.current) return
    if (unlockDismissTimerRef.current) {
      clearTimeout(unlockDismissTimerRef.current)
      unlockDismissTimerRef.current = null
    }
    isAuthenticatingRef.current = true
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync()
      const isEnrolled = await LocalAuthentication.isEnrolledAsync()
      if (!hasHardware || !isEnrolled) {
        setBiometricUnlockStatus('idle')
        setIsAppLocked(false)
        return
      }
      const mode = Platform.OS === 'android' ? 'fingerprint' : resolveEffectiveBiometricMode(
        overrideMethod ?? biometricMethodRef.current,
        supportedBiometricTypesRef.current
      )
      const copy = getBiometricCopy(mode, Platform.OS === 'ios')
      setBiometricUnlockStatus('scanning')

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: copy.promptMessage,
        promptSubtitle: mode === 'face' ? 'Use your phone\'s Face Unlock' : 'Touch the fingerprint sensor',
        requireConfirmation: false,
        fallbackLabel: 'Use Device Passcode',
        disableDeviceFallback: false,
        cancelLabel: 'Cancel',
        biometricsSecurityLevel: mode === 'fingerprint' ? 'strong' : 'weak',
      })
      if (result.success) {
        void hapticSuccess()
        setBiometricUnlockStatus('success')
        const holdMs = reducedMotionRef.current ? 240 : 760
        unlockDismissTimerRef.current = setTimeout(() => {
          setIsAppLocked(false)
          setBiometricUnlockStatus('idle')
          unlockDismissTimerRef.current = null
        }, holdMs)
      } else {
        setBiometricUnlockStatus(result.error === 'user_cancel' || result.error === 'app_cancel' ? 'idle' : 'failed')
        if (result.error !== 'user_cancel' && result.error !== 'app_cancel') {
          void hapticError()
        }
      }
    } catch (err) {
      console.warn('Biometric authentication error:', err)
      setBiometricUnlockStatus('failed')
      void hapticError()
    } finally {
      isAuthenticatingRef.current = false
    }
  }, [])

  // Check initial app lock state & supported biometric hardware from AsyncStorage / OS
  useEffect(() => {
    let mounted = true
    const checkInitialLock = async () => {
      try {
        const [storedLock, storedMethod, hasHardware, isEnrolled, authTypes] = await Promise.all([
          AsyncStorage.getItem(BIOMETRIC_LOCK_STORAGE_KEY),
          AsyncStorage.getItem(BIOMETRIC_METHOD_STORAGE_KEY),
          LocalAuthentication.hasHardwareAsync(),
          LocalAuthentication.isEnrolledAsync(),
          LocalAuthentication.supportedAuthenticationTypesAsync().catch(() => [] as number[]),
        ])
        if (!mounted) return
        const normMethod = normalizeBiometricMethod(storedMethod)
        setLocalBiometricMethod(normMethod)
        biometricMethodRef.current = normMethod
        setSupportedBiometricTypes(authTypes as number[])
        supportedBiometricTypesRef.current = authTypes as number[]

        if (storedLock === 'true' && hasHardware && isEnrolled) {
          setIsAppLocked(true)
          void authenticateWithBiometrics(normMethod)
        }
      } catch (e) {
        console.warn('Initial lock check failed:', e)
      }
    }
    void checkInitialLock()
    return () => {
      mounted = false
      if (unlockDismissTimerRef.current) {
        clearTimeout(unlockDismissTimerRef.current)
      }
    }
  }, [authenticateWithBiometrics])

  // Sync biometric lock & method settings to AsyncStorage
  useEffect(() => {
    if (currentAccount?.settings?.biometricLock !== undefined) {
      void AsyncStorage.setItem(
        BIOMETRIC_LOCK_STORAGE_KEY,
        currentAccount.settings.biometricLock ? 'true' : 'false'
      )
    }
    if (currentAccount?.settings?.biometricMethod !== undefined) {
      const norm = normalizeBiometricMethod(currentAccount.settings.biometricMethod)
      setLocalBiometricMethod(norm)
      biometricMethodRef.current = norm
      void AsyncStorage.setItem(BIOMETRIC_METHOD_STORAGE_KEY, norm)
    }
  }, [currentAccount?.settings?.biometricLock, currentAccount?.settings?.biometricMethod])

  // AppState listener for background / foreground resume + dynamic Monet refresh
  const [dynamicPayload, setDynamicPayload] = useState<DynamicColorPayload | null>(null)

  const refreshDynamicPalette = useCallback(async () => {
    try {
      const payload = await fetchNativeDynamicPalette()
      setDynamicPayload(payload)
    } catch {
      // keep existing payload
    }
  }, [])

  useEffect(() => {
    void refreshDynamicPalette()
  }, [refreshDynamicPalette])

  const refreshOsPermissionsSilently = useCallback(async () => {
    const snap = await smsDetectionService.checkPermissionsStatus()
    setOsPermissions((prev) =>
      prev.notificationsGranted === snap.notificationsGranted &&
        prev.smsGranted === snap.smsGranted &&
        prev.notificationListenerGranted === snap.notificationListenerGranted &&
        prev.overlayGranted === snap.overlayGranted &&
        prev.platform === snap.platform
        ? prev
        : snap
    )
    return snap
  }, [])

  const presentNextSmsDetection = useCallback(async (uid: string) => {
    const { detection, totalPending } = await smsDetectionService.getNextPendingDetection(uid)
    setActiveSmsDetection(detection ? { detection, queueCount: totalPending } : null)
  }, [])

  const syncNativeSmsQueue = useCallback(async () => {
    if (
      !currentAccount ||
      isMinorRestricted ||
      !currentAccount.settings?.smsTransactionDetection ||
      isSyncingCapturedExpenses.current
    ) {
      return
    }
    isSyncingCapturedExpenses.current = true
    try {
      const [pendingEvents, inboxEvents] = await Promise.all([
        getPendingSmsEvents(),
        scanRecentInboxSmsEvents(),
      ])
      const allEvents = [...pendingEvents, ...inboxEvents]
      if (allEvents.length > 0) {
        await smsDetectionService.ingestNativeCapturedSms(currentAccount.id, allEvents)
        if (pendingEvents.length > 0) {
          await removePendingSmsEvents(pendingEvents.map((e) => e.id))
        }
      }
      await presentNextSmsDetection(currentAccount.id)
    } catch {
      // Do not log raw SMS details
    } finally {
      isSyncingCapturedExpenses.current = false
    }
  }, [currentAccount, presentNextSmsDetection])

  useEffect(() => {
    smsDetectionService.setLedgerContext(currentAccount?.transactions || [], loanPayments || [])
  }, [currentAccount?.transactions, loanPayments])

  useEffect(() => {
    void refreshOsPermissionsSilently()
  }, [refreshOsPermissionsSilently])

  const pushUpdateModalToWeb = useCallback((snapshot: UpdateUiSnapshot, openIfClosed: boolean) => {
    updateSnapshotRef.current = snapshot
    const fnName = openIfClosed ? '__stitchUpdateModal' : '__stitchUpdateModalSync'
    const script = `if (window.${fnName}) { window.${fnName}(${JSON.stringify(snapshot)}); } true;`
    if (isWebViewLoadedRef.current && webViewRef.current) {
      webViewRef.current.injectJavaScript(script)
    } else if (openIfClosed) {
      queuedWebScriptRef.current = script
    }
  }, [])

  const reconcileInAppUpdateState = useCallback(async (opts: { interactive?: boolean; forceOpenModal?: boolean } = {}) => {
    // Preserve active in-app APK download progress if the user reopens the modal mid-download
    if (
      isDirectApkDownloadActive() &&
      updateSnapshotRef.current?.channel === 'direct_apk' &&
      updateSnapshotRef.current.state === 'DOWNLOADING'
    ) {
      if (opts.forceOpenModal || opts.interactive) {
        pushUpdateModalToWeb(updateSnapshotRef.current, true)
      }
      return updateSnapshotRef.current
    }
    if (updateCheckInFlightRef.current) return updateSnapshotRef.current
    updateCheckInFlightRef.current = true
    try {
      const [playInfo, backendOutcome] = await Promise.all([
        checkNativePlayUpdate(),
        checkForAppUpdate(),
      ])
      if (backendOutcome.latestRelease) {
        latestReleaseRef.current = backendOutcome.latestRelease
      }
      const cachedDirectApk =
        backendOutcome.status === 'update_available' && backendOutcome.latestRelease
          ? getCachedDirectApk(backendOutcome.latestRelease.version)
          : null

      const snapshot = resolveUpdateSnapshot({
        currentVersion: APP_VERSION,
        playInfo,
        backendRelease: backendOutcome.latestRelease,
        backendHasNewerVersion: backendOutcome.status === 'update_available',
        buildChannel: playInfo.buildChannel,
        readyDirectApkVersion: cachedDirectApk?.version || null,
        readyDirectApkBytes: cachedDirectApk?.sizeBytes,
      })
      updateSnapshotRef.current = snapshot

      if (opts.interactive) {
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchUpdateCenterResult) { window.__stitchUpdateCenterResult(${JSON.stringify(backendOutcome)}); } true;`
        )
        if (snapshot.state === 'INSTALL_CONFIRMATION' || snapshot.state === 'DOWNLOADED') {
          webViewRef.current?.injectJavaScript(
            `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('ready'); } true;`
          )
        }
      }

      // 1. If an update finished downloading (Play Core flexible or cached direct APK),
      //    ALWAYS prompt for explicit user confirmation to install — never auto-restart!
      if (snapshot.state === 'INSTALL_CONFIRMATION' || snapshot.state === 'DOWNLOADED') {
        pushUpdateModalToWeb(snapshot, true)
        return snapshot
      }

      // 2. If user explicitly requested update modal or check found a new version
      if (snapshot.state === 'UPDATE_AVAILABLE' || snapshot.state === 'DOWNLOADING' || snapshot.state === 'PENDING') {
        if (opts.forceOpenModal || opts.interactive) {
          pushUpdateModalToWeb(snapshot, true)
        } else if ((snapshot.channel === 'google_play' || snapshot.channel === 'direct_apk') && snapshot.availableVersion) {
          const shouldAnnounce = await shouldAnnounceUpdateVersion(snapshot.availableVersion)
          if (shouldAnnounce) {
            await markUpdateVersionAnnounced(snapshot.availableVersion)
            pushUpdateModalToWeb(snapshot, true)
          }
        }
        return snapshot
      }

      if (opts.interactive) {
        if (backendOutcome.status === 'up_to_date') {
          showAppFeedback({
            variant: 'success',
            title: 'Up to Date',
            message: backendOutcome.message,
          })
        } else {
          showAppFeedback({
            variant: backendOutcome.status === 'offline' ? 'offline' : 'warning',
            title: 'Update Check',
            message: backendOutcome.message,
          })
        }
      }
      return snapshot
    } finally {
      updateCheckInFlightRef.current = false
    }
  }, [pushUpdateModalToWeb, showAppFeedback])

  // Subscribe to real Google Play Core InstallStateUpdatedListener events (progress + background completion)
  useEffect(() => {
    const unsubscribe = addNativePlayUpdateListener((event) => {
      const prev = updateSnapshotRef.current
      const mappedState = mapPlayInstallStatusToState(event.status)
      const progress = computeDownloadProgress(event.bytesDownloaded, event.totalBytesToDownload)
      const isReadyNow = event.status === 'DOWNLOADED'
      const nextState = isReadyNow ? 'INSTALL_CONFIRMATION' : mappedState

      const statusMessage =
        isReadyNow
          ? 'ExpenseTracker has downloaded the latest version successfully.'
          : event.status === 'DOWNLOADING'
            ? (progress.percent !== null ? `Downloading via Google Play (${progress.percent}%)…` : 'Downloading update via Google Play…')
            : event.status === 'PENDING'
              ? 'Waiting for Google Play to begin download…'
              : event.status === 'INSTALLING'
                ? 'Installing update through Google Play…'
                : event.status === 'FAILED'
                  ? 'Download failed. Check your connection or device storage and try again.'
                  : prev?.statusMessage || 'Update status changed.'

      const nextSnapshot: UpdateUiSnapshot = {
        ...(prev || {
          channel: 'google_play',
          flowType: 'flexible',
          currentVersion: APP_VERSION,
          availableVersion: latestReleaseRef.current?.version || 'latest',
          releaseTitle: latestReleaseRef.current?.releaseTitle || 'New version available',
          releaseNotes: latestReleaseRef.current?.releaseNotes || 'Bug fixes and stability improvements.',
          isMandatory: Boolean(latestReleaseRef.current?.isMandatory),
        }),
        state: nextState,
        progress,
        statusMessage,
      }
      updateSnapshotRef.current = nextSnapshot

      if (isReadyNow) {
        if (appStateRef.current !== 'active') {
          // User left ExpenseTracker while downloading -> send OS notification (no auto-restart)
          void notifyUpdateReadyInBackground(nextSnapshot.availableVersion || 'latest')
        } else {
          pushUpdateModalToWeb(nextSnapshot, true)
        }
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('ready'); } true;`
        )
        return
      }

      if (event.status === 'DOWNLOADING' || event.status === 'PENDING') {
        pushUpdateModalToWeb(nextSnapshot, false)
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('downloading'); } true;`
        )
      } else if (event.status === 'FAILED') {
        pushUpdateModalToWeb(nextSnapshot, true)
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('reset'); } true;`
        )
      }
    })

    return () => {
      unsubscribe()
      unregisterNativePlayUpdateListener()
    }
  }, [pushUpdateModalToWeb])

  // Check Play Core update state once when authenticated app becomes ready
  const didInitialUpdateCheckRef = useRef(false)
  useEffect(() => {
    if (!isReady || !isAuthenticated || didInitialUpdateCheckRef.current) return
    didInitialUpdateCheckRef.current = true
    void reconcileInAppUpdateState({ interactive: false })
  }, [isReady, isAuthenticated, reconcileInAppUpdateState])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      appStateRef.current = nextAppState
      if (nextAppState === 'active') {
        void refreshDynamicPalette()
        void refreshOsPermissionsSilently()
        void syncNativeSmsQueue()
        // User opened/resumed the app: acknowledge delivered persistent due-date reminders & clear icon badge
        void acknowledgeLoanNotificationsOnAppOpen()
        // If user just returned from granting "Install unknown apps" permission, resume APK installer
        if (pendingApkInstallVersionRef.current) {
          const pendingVersion = pendingApkInstallVersionRef.current
          void getNativeDistributionInfo().then((dist) => {
            if (dist.canRequestPackageInstalls && pendingApkInstallVersionRef.current === pendingVersion) {
              pendingApkInstallVersionRef.current = null
              void installDirectApkUpdate(pendingVersion).catch(() => {})
            }
          })
        }
        // Re-verify update state on resume (surfaces Ready-to-Install confirmation if finished in background)
        if (isAuthenticated) {
          void reconcileInAppUpdateState({ interactive: false })
        }
      }
      const bioEnabled = currentAccount?.settings?.biometricLock
      if (bioEnabled && isAuthenticated) {
        if (nextAppState.match(/inactive|background/)) {
          setIsAppLocked(true)
        } else if (nextAppState === 'active') {
          setIsAppLocked(true)
          void authenticateWithBiometrics()
        }
      }
    })
    return () => {
      subscription.remove()
    }
  }, [currentAccount?.settings?.biometricLock, isAuthenticated, authenticateWithBiometrics, reconcileInAppUpdateState, refreshDynamicPalette, refreshOsPermissionsSilently, syncNativeSmsQueue])

  // Initialize opt-in SMS detection listener & restore any queued local detections
  useEffect(() => {
    if (isAuthenticated && !isMinorRestricted && currentAccount?.settings?.smsTransactionDetection) {
      smsDetectionService.start(currentAccount.id, (pending, totalPending) => {
        if (pending) {
          setActiveSmsDetection({ detection: pending, queueCount: totalPending })
        }
      })
      void syncNativeSmsQueue()
      void presentNextSmsDetection(currentAccount.id)
    } else {
      smsDetectionService.stop()
      setActiveSmsDetection(null)
    }
    return () => {
      smsDetectionService.stop()
    }
  }, [isAuthenticated, isMinorRestricted, currentAccount?.id, currentAccount?.settings?.smsTransactionDetection, syncNativeSmsQueue, presentNextSmsDetection])

  const navigate = useCallback((route: StitchRoute, params?: Record<string, string>) => {
    if (!isAuthenticated) {
      const publicRoutes: StitchRoute[] = ['signin', 'signup', 'forgotPassword', 'privacyPolicy', 'termsOfService']
      if (publicRoutes.includes(route)) {
        navDirectionRef.current = 'forward'
        setAuthParams(params || {})
        setAuthStack((prev) => (prev[prev.length - 1] === route ? prev : [...prev, route]))
      }
      return
    }
    navDirectionRef.current = mainRoutes.includes(route) ? 'tab' : 'forward'
    if (route === 'dashboard' && (params?.workspace === 'expenses' || params?.workspace === 'lending')) {
      preferredWorkspaceRef.current = params.workspace
    }
    if (route === 'notifications') {
      void refreshOsPermissionsSilently()
    }
    setRouteStack((current) => {
      const active = current[current.length - 1]
      if (mainRoutes.includes(route)) {
        setCurrentParams(params || {})
        return [route]
      }
      if (active === route && JSON.stringify(params) === JSON.stringify(currentParams)) {
        return current
      }
      setCurrentParams(params || {})
      return [...current, route]
    })
  }, [isAuthenticated, currentParams, refreshOsPermissionsSilently])

  const goBack = useCallback(() => {
    navDirectionRef.current = 'back'
    if (!isAuthenticated) {
      setAuthStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : ['signin']))
      return
    }
    pendingSmsCreateLinkRef.current = null
    setRouteStack((current) => (current.length > 1 ? current.slice(0, -1) : ['dashboard']))
  }, [isAuthenticated])

  // Clear persistent reminder badge on initial authenticated app launch, then schedule upcoming 3x/day reminders
  const didAckOnLaunchRef = useRef(false)
  useEffect(() => {
    if (!isReady || !currentAccount) {
      return
    }
    if (!didAckOnLaunchRef.current) {
      didAckOnLaunchRef.current = true
      void acknowledgeLoanNotificationsOnAppOpen()
    }
    if (loanAgreements.length === 0) {
      return
    }

    void checkAndPushLoanNotifications(
      loanAgreements,
      loanPayments,
      currentAccount.settings.currency || 'KES',
      false,
      currentAccount.settings.notifications
    )
  }, [isReady, currentAccount, loanAgreements, loanPayments])

  // Handle mobile notification tap interactions (Loan reminders + Update Ready)
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data
      if (data && typeof data === 'object' && 'action' in data && data.action === 'update.ready') {
        // Re-verify real Play Core DOWNLOADED state before showing install confirmation
        void reconcileInAppUpdateState({ interactive: false, forceOpenModal: true })
        return
      }
      if (data && typeof data === 'object' && 'route' in data) {
        const route = String(data.route) as StitchRoute
        const params: Record<string, string> = {}
        if (data.id) params.id = String(data.id)
        if (data.filter) params.filter = String(data.filter)
        navigate(route, params)
      }
    })

    return () => {
      subscription.remove()
    }
  }, [navigate, reconcileInAppUpdateState])

  useEffect(() => {
    const backAction = () => {
      if (webModalOpenRef.current && webViewRef.current) {
        webViewRef.current.injectJavaScript('window.__stitchCloseTopModal && window.__stitchCloseTopModal(); true;')
        return true
      }

      if (!isAuthenticated) {
        if (authStack.length > 1) {
          navDirectionRef.current = 'back'
          setAuthStack((prev) => prev.slice(0, -1))
          return true
        }
        return false
      }

      setRouteStack((current) => {
        if (current.length > 1) {
          // Pop route
          return current.slice(0, -1)
        }
        if (current[0] !== 'dashboard') {
          // Go home if on a root tab that isn't home
          return ['dashboard']
        }
        // Let it quit on dashboard
        BackHandler.exitApp()
        return current
      })
      return true
    }

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction)
    return () => backHandler.remove()
  }, [isAuthenticated, authStack.length])

  useEffect(() => {
    if (!isAuthenticated) {
      setRouteStack(['dashboard'])
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (authPlatform !== 'android') {
      return
    }

    try {
      const nativeAuth = getNativeGoogleSignin()
      if (nativeAuth?.GoogleSignin) {
        nativeAuth.GoogleSignin.configure({
          webClientId: getGoogleNativeWebClientId(),
        })
      }
    } catch (e) {
      console.warn('GoogleSignin.configure skipped (likely running in Expo Go):', e)
    }
  }, [])

  useEffect(() => {
    if (authPlatform !== 'android' || !isSmsExpenseCaptureAvailable()) {
      return
    }

    void syncSmsExpenseCaptureConfiguration(isMinorRestricted ? null : (currentAccount ?? null))
    if (!isMinorRestricted && currentAccount?.settings?.smsTransactionDetection) {
      void syncNativeSmsQueue()
    }
  }, [currentAccount, isMinorRestricted, syncNativeSmsQueue])

  useEffect(() => {
    if (!isSmsExpenseCaptureAvailable()) {
      return
    }
    return addPendingExpenseListener(() => {
      void syncNativeSmsQueue()
    })
  }, [syncNativeSmsQueue])

  const currentRoute = isAuthenticated ? routeStack[routeStack.length - 1] : authRoute
  const webViewKey = useMemo(
    () => `main-view-${isAuthenticated ? currentAccount?.id ?? 'user' : 'guest'}`,
    [currentAccount?.id, isAuthenticated],
  )

  useEffect(() => {
    // Reset any route-specific or scroll-induced status bar overrides when navigating
    setStatusBarOverride((prev) => (prev === null ? prev : null))
  }, [currentRoute])

  const userAppearance = currentAccount?.settings.appearance ?? localAppearance
  const systemColorScheme = useColorScheme()
  const [osReduceMotion, setOsReduceMotion] = useState(false)
  const keyboardVisibleRef = useRef(false)
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const syncKb = (open: boolean) => {
      keyboardVisibleRef.current = open
      webViewRef.current?.injectJavaScript(
        `if (window.__xpSetKeyboardOpen) { window.__xpSetKeyboardOpen(${open ? 'true' : 'false'}); } else { document.documentElement.classList.toggle('xp-keyboard-open', ${open ? 'true' : 'false'}); } true;`
      )
    }
    const subShow = Keyboard.addListener(showEvent, () => syncKb(true))
    const subHide = Keyboard.addListener(hideEvent, () => syncKb(false))
    return () => {
      subShow.remove()
      subHide.remove()
    }
  }, [])
  useEffect(() => {
    let mounted = true
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (mounted) setOsReduceMotion(Boolean(value)) }).catch(() => { })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => setOsReduceMotion(Boolean(value)))
    return () => { mounted = false; sub.remove() }
  }, [])
  const resolvedAppearance = useMemo(
    () => resolveAppearance(userAppearance, systemColorScheme, dynamicPayload, osReduceMotion),
    [userAppearance, systemColorScheme, dynamicPayload, osReduceMotion],
  )
  reducedMotionRef.current = resolvedAppearance.reducedMotion
  const themeVars = useMemo(() => getThemeBridgeVariables(resolvedAppearance), [resolvedAppearance])
  const themeCss = useMemo(() => generateThemeCss(resolvedAppearance), [resolvedAppearance])

  const effectiveColorScheme = resolvedAppearance.resolvedColorScheme
  const visualStyle = resolvedAppearance.style

  // Status Bar visibility logic:
  // - Dark mode uses 'light' (white) icons.
  // - On Dashboard at top: Hero banner is dark photo background, requiring 'light' (white) icons.
  // - Scrolled down on Dashboard in light mode: overridden dynamically to 'dark' (black) icons.
  // - All other screens in light mode: default to 'dark' (black) icons over light header surfaces.
  const activeStatusBarStyle: 'light' | 'dark' = (
    statusBarOverride ??
    (effectiveColorScheme === 'dark'
      ? 'light'
      : currentRoute === 'dashboard'
        ? 'light'
        : 'dark')
  )

  // Stable key excluding live appearance changes so toggling styles/palettes updates WebView in-place without reload
  const coreAccountKey = useMemo(() => {
    if (!currentAccount) return 'guest'
    const { appearance: _ignored, ...restSettings } = currentAccount.settings
    return JSON.stringify({
      id: currentAccount.id,
      settings: restSettings,
      categories: currentAccount.categories,
      transactions: currentAccount.transactions,
    })
  }, [currentAccount])

  const currentAccountRef = useRef(currentAccount)
  currentAccountRef.current = currentAccount
  const resolvedAppearanceRef = useRef(resolvedAppearance)
  resolvedAppearanceRef.current = resolvedAppearance
  const dynamicPayloadRef = useRef(dynamicPayload)
  dynamicPayloadRef.current = dynamicPayload
  const syncStatusRef = useRef(syncStatus)
  syncStatusRef.current = syncStatus

  const currentThemeSignature = `${resolvedAppearance.style}|${resolvedAppearance.resolvedColorScheme}|${resolvedAppearance.pureBlackActive}|${resolvedAppearance.colorTheme}|${resolvedAppearance.reducedMotion}|${JSON.stringify(dynamicPayload?.colors ?? null)}`
  const htmlThemeSignatureRef = useRef<string>(currentThemeSignature)

  const htmlCacheRef = useRef<Map<string, { deps: unknown[]; html: string }>>(new Map())

  const html = useMemo(() => {
    // Per-route HTML cache: revisiting a screen with unchanged data skips payload + template rebuild.
    // Navigation direction is swapped via O(1) attribute replacement so tab/back/forward never miss cache.
    const cacheDeps: unknown[] = [
      coreAccountKey, JSON.stringify(currentParams), JSON.stringify(authParams), isAuthenticated,
      JSON.stringify(osPermissions), insets.top, insets.bottom, loanAgreements, loanPayments, lendingProfile,
      currentThemeSignature,
    ]
    const cached = htmlCacheRef.current.get(currentRoute)
    if (cached && cached.deps.length === cacheDeps.length && cached.deps.every((dep, index) => Object.is(dep, cacheDeps[index]))) {
      htmlThemeSignatureRef.current = currentThemeSignature
      return cached.html.replace(
        /data-nav-dir="(?:tab|forward|back)"/,
        `data-nav-dir="${navDirectionRef.current}"`,
      )
    }
    const built = buildHtmlForRoute()
    htmlCacheRef.current.set(currentRoute, { deps: cacheDeps, html: built })
    if (htmlCacheRef.current.size > 20) {
      const oldest = htmlCacheRef.current.keys().next().value
      if (oldest !== undefined) htmlCacheRef.current.delete(oldest)
    }
    return built
    function buildHtmlForRoute() {
      const ra = resolvedAppearanceRef.current
      const dp = dynamicPayloadRef.current
      htmlThemeSignatureRef.current = `${ra.style}|${ra.resolvedColorScheme}|${ra.pureBlackActive}|${ra.colorTheme}|${ra.reducedMotion}|${JSON.stringify(dp?.colors ?? null)}`
      return buildStitchHtml(
        currentRoute,
        currentAccountRef.current ?? undefined,
        {
          ...(isAuthenticated ? currentParams : authParams),
          workspace: currentParams.workspace || preferredWorkspaceRef.current,
          _navDirection: navDirectionRef.current,
          _helpTooltipsDisabled: String(Boolean(currentAccount?.settings.compliance?.helpTooltipsDisabled)),
          _notifGranted: String(osPermissions.notificationsGranted),
          _smsGranted: String(osPermissions.smsGranted),
          _listenerGranted: String(osPermissions.notificationListenerGranted),
          _platform: osPermissions.platform,
          _safeAreaTop: String(insets.top),
          _safeAreaBottom: String(insets.bottom),
          _colorScheme: ra.resolvedColorScheme,
          _colorSchemePref: ra.colorScheme,
          _systemColorScheme: systemColorScheme === 'dark' ? 'dark' : 'light',
          _visualStyle: ra.style,
          _pureBlack: String(ra.pureBlackPreference),
          _colorTheme: ra.colorTheme,
          _reducedMotion: String(ra.reducedMotion),
          _dynamicPaletteJson: dp ? JSON.stringify(dp) : '',
          _syncMetaJson: JSON.stringify(syncStatusRef.current),
          _latestReleaseJson: latestReleaseRef.current ? JSON.stringify(latestReleaseRef.current) : '',
          _authProvidersJson: JSON.stringify(authProviders),
          _lastSignInAt: lastSignInAt || '',
          _supportedBiometricsJson: JSON.stringify(supportedBiometricTypes),
        },
        {
          agreements: loanAgreements,
          payments: loanPayments,
          profile: lendingProfile,
        },
      )
    }
  }, [
    coreAccountKey,
    currentRoute,
    currentParams,
    authParams,
    isAuthenticated,
    osPermissions,
    insets.top,
    insets.bottom,
    loanAgreements,
    loanPayments,
    lendingProfile,
  ])

  const activeRouteKey = useMemo(
    () => `${isAuthenticated ? 'auth' : 'guest'}:${currentRoute}:${JSON.stringify(isAuthenticated ? currentParams : authParams)}`,
    [authParams, currentParams, currentRoute, isAuthenticated],
  )

  // Zero-delay route presentation: route changes update WebView source on the exact render frame
  // (no 45ms animation gate or secondary setDisplayHtml render). When already viewing Home or
  // Lending Reports, background data refreshes update the DOM in-place without reloading WebView.
  const displayHtml = useMemo(() => {
    const canPatchInPlace =
      isAuthenticated &&
      (currentRoute === 'dashboard' || currentRoute === 'lendingAnalytics') &&
      activeWebSourceRef.current.routeKey === activeRouteKey &&
      Boolean(activeWebSourceRef.current.html) &&
      isWebViewLoadedRef.current &&
      Boolean(webViewRef.current)

    if (!canPatchInPlace) {
      activeWebSourceRef.current = { routeKey: activeRouteKey, html }
    }
    return activeWebSourceRef.current.html || html
  }, [activeRouteKey, currentRoute, html, isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated || !isWebViewLoadedRef.current || !webViewRef.current) return
    if (activeWebSourceRef.current.routeKey !== activeRouteKey) return
    if (activeWebSourceRef.current.html === html) return

    if (currentRoute === 'dashboard' || currentRoute === 'lendingAnalytics') {
      const livePayload = buildStitchRoutePayload(
        currentRoute,
        currentAccountRef.current ?? undefined,
        {
          ...currentParams,
          workspace: currentParams.workspace || preferredWorkspaceRef.current,
        },
        {
          agreements: loanAgreements,
          payments: loanPayments,
          profile: lendingProfile,
        },
      )
      const updaterFn =
        currentRoute === 'dashboard'
          ? '__stitchUpdateDashboardData'
          : '__stitchUpdateLendingAnalytics'
      webViewRef.current.injectJavaScript(
        `if (window.${updaterFn}) { window.${updaterFn}(${JSON.stringify(livePayload)}); } true;`
      )
    }
  }, [activeRouteKey, currentParams, currentRoute, html, isAuthenticated, lendingProfile, loanAgreements, loanPayments])

  // Push honest sync/freshness metadata in-place without invalidating cached route HTML
  useEffect(() => {
    if (!isWebViewLoadedRef.current || !webViewRef.current) return
    const syncJson = JSON.stringify(syncStatus)
    webViewRef.current.injectJavaScript(
      `if (window.__applyXpenseSyncStatus) { window.__applyXpenseSyncStatus(${syncJson}); } true;`
    )
  }, [syncStatus])

  // Present active SMS detection via centralized WebView modal ONLY after WebView finished loading
  useEffect(() => {
    if (
      !activeSmsDetection ||
      !isAuthenticated ||
      isAppLocked ||
      !displayHtml ||
      !isWebViewLoadedRef.current ||
      !currentAccount ||
      currentRoute === 'createAgreement' ||
      !webViewRef.current
    ) {
      return
    }
    const key = `${activeSmsDetection.detection.id}:${currentRoute}:${webLoadTick}`
    if (presentedSmsKeyRef.current === key) return
    presentedSmsKeyRef.current = key

    const currency = currentAccount.settings.currency || 'KES'
    const expCats = currentAccount.categories
      .filter((c) => c.type === 'expense')
      .map((c) => ({ id: c.id, name: c.name, icon: c.icon || 'category' }))
    const incCats = currentAccount.categories
      .filter((c) => c.type === 'income')
      .map((c) => ({ id: c.id, name: c.name, icon: c.icon || 'payments' }))

    const activeAgreements = loanAgreements.filter((a) => !a.archivedAt && a.status !== 'settled')
    const mapAgr = (a: (typeof activeAgreements)[number]) => {
      const bal = calculateAgreementBalances(a, loanPayments)
      const casual = isCasualAgreement(a)
      return {
        id: a.id,
        counterpartyName: a.counterpartyName,
        subtitle: casual ? `Casual (${a.relationship || 'Peer'})` : `Loan Agreement (${a.agreementReference})`,
        remainingFormatted: formatCurrency(bal.totalRemaining, currency),
      }
    }

    const modalPayload = {
      queueCount: activeSmsDetection.queueCount,
      detection: activeSmsDetection.detection,
      categories: { expense: expCats, income: incCats },
      agreements: {
        borrowed: activeAgreements.filter((a) => a.direction === 'borrowed').map(mapAgr),
        lent: activeAgreements.filter((a) => a.direction === 'lent').map(mapAgr),
      },
    }

    const injectModal = `if (window.__stitchSmsClassification) { window.__stitchSmsClassification(${JSON.stringify(modalPayload)}); }`
    webViewRef.current.injectJavaScript(`${injectModal} true;`)
  }, [activeSmsDetection, isAuthenticated, isAppLocked, displayHtml, webLoadTick, currentAccount, currentRoute, loanAgreements, loanPayments])

  // Apply appearance changes in-place without reloading WebView HTML
  useEffect(() => {
    if (!displayHtml) return
    if (htmlThemeSignatureRef.current === currentThemeSignature) return
    htmlThemeSignatureRef.current = currentThemeSignature
    const updatePayload = JSON.stringify({
      htmlClass: themeVars.htmlClass,
      themeCss,
      visualStyle: themeVars.visualStyle,
      colorScheme: themeVars.colorScheme,
      resolvedAppearance,
      tokens: themeVars.tokens,
    })
    webViewRef.current?.injectJavaScript(`if (window.__applyXpenseTheme) { window.__applyXpenseTheme(${updatePayload}); } true;`)
  }, [currentThemeSignature, displayHtml, resolvedAppearance, themeCss, themeVars])

  const webViewSource = useMemo(
    () => ({ html: displayHtml || html, baseUrl: 'https://stitch.withgoogle.com/' }),
    [displayHtml, html]
  )

  function resolveCategoryId(label: string, type: 'expense' | 'income') {
    if (!currentAccount) {
      return ''
    }
    const lower = label.toLowerCase()
    const match = currentAccount.categories.find((category) => {
      if (category.type !== type) {
        return false
      }
      const name = category.name.toLowerCase()
      return name.includes(lower) || lower.includes(name)
    })
    return match?.id ?? currentAccount.categories.find((category) => category.type === type)?.id ?? ''
  }

  async function handleNativeGoogleSignIn() {
    // 1. Try Native Google Sign-In if available (standalone APK / custom dev build with Play Services)
    try {
      const nativeAuth = getNativeGoogleSignin()
      if (authPlatform === 'android' && nativeAuth?.GoogleSignin) {
        await nativeAuth.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
        const response = await nativeAuth.GoogleSignin.signIn()

        if (nativeAuth.isCancelledResponse(response)) {
          return
        }

        if (nativeAuth.isSuccessResponse(response) && response.data.idToken) {
          const result = await signInWithGoogleIdToken(response.data.idToken)
          if (!result.ok) {
            showAppFeedback({ variant: 'error', title: 'Google sign-in', message: result.message })
          }
          return
        }
      }
    } catch (nativeErr: any) {
      console.warn('Native Google sign-in was unavailable or failed; falling back to web OAuth:', nativeErr)
      const nativeAuth = getNativeGoogleSignin()
      if (nativeAuth && nativeAuth.isErrorWithCode(nativeErr) && nativeErr.code === nativeAuth.statusCodes.SIGN_IN_CANCELLED) {
        return
      }
    }

    // 2. Seamless Fallback: WebBrowser OAuth (Universal for Expo Go, iOS, Android, and web)
    try {
      const result = await signInWithGoogleOAuth()
      if (!result.ok && result.message !== 'Sign-in cancelled.') {
        showAppFeedback({ variant: 'error', title: 'Google sign-in', message: result.message })
      }
    } catch (fallbackErr: any) {
      console.error('OAuth fallback error:', fallbackErr)
      showAppFeedback({
        variant: 'error',
        title: 'Google sign-in',
        message: fallbackErr?.message || 'Please verify your internet connection.',
      })
    }
  }

  async function handlePickProfileAvatar() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        showAppFeedback({
          variant: 'warning',
          title: 'Permission required',
          message: 'Please allow photo library access to choose a profile picture.',
        })
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.25,
        base64: true,
      })

      if (result.canceled || !result.assets?.[0]) {
        return
      }

      const asset = result.assets[0]
      if (!asset.base64) {
        showAppFeedback({ variant: 'error', title: 'Image not saved', message: 'Please try selecting the image again.' })
        return
      }

      const mimeType = asset.mimeType || 'image/jpeg'
      await updateSettings({
        avatarDataUrl: `data:${mimeType};base64,${asset.base64}`,
      })
    } catch (error) {
      console.warn('Profile avatar picker failed', error)
      showAppFeedback({
        variant: 'error',
        title: 'Profile photo failed',
        message: 'Could not open the gallery. Please try again.',
      })
    }
  }

  async function handleMessage(raw: string) {
    try {
      const message = JSON.parse(raw) as Record<string, unknown>
      const type = String(message.type ?? '')

      if (type === 'ui.modal.state') {
        webModalOpenRef.current = Number(message.openCount || 0) > 0
        return
      }

      if (type === 'ui.confirm.result') {
        const actionId = String(message.actionId || '')
        const confirmed = Boolean(message.confirmed)
        const callback = pendingConfirmMapRef.current[actionId]
        if (actionId) delete pendingConfirmMapRef.current[actionId]
        if (confirmed && callback) callback()
        return
      }

      if (type === 'dashboard.workspace.set') {
        preferredWorkspaceRef.current = message.workspace === 'lending' ? 'lending' : 'expenses'
        return
      }

      if (type === 'help.email.support') {
        const subject = encodeURIComponent('XpenseTracker Support Request')
        const body = encodeURIComponent(`Account: ${String(message.email || currentAccount?.settings.email || '')}\nApp Version: v${APP_VERSION}\n\nDescribe your issue:\n`)
        const mailUrl = `mailto:support@xpensetracker.app?subject=${subject}&body=${body}`
        try {
          const canOpen = await Linking.canOpenURL(mailUrl)
          if (canOpen) {
            await Linking.openURL(mailUrl)
          } else {
            showAppFeedback({
              variant: 'info',
              title: 'Support Email',
              message: 'Please send an email to support@xpensetracker.app from your preferred mail app.',
            })
          }
        } catch {
          showAppFeedback({
            variant: 'info',
            title: 'Support Email',
            message: 'Reach our team directly at support@xpensetracker.app.',
          })
        }
        return
      }

      if (type === 'help.copy.email') {
        showAppFeedback({
          variant: 'info',
          title: 'Support Address',
          message: 'Contact support anytime at support@xpensetracker.app.',
        })
        return
      }

      if (type === 'notifications.permissions.refresh') {
        const snap = await refreshOsPermissionsSilently()
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchUpdateNotificationPerms) { window.__stitchUpdateNotificationPerms(${JSON.stringify(snap)}); } true;`
        )
        showAppToast('Device permission status refreshed.', 'info')
        return
      }

      if (type === 'notifications.permissions.request') {
        if (isMinorRestricted) {
          showAppFeedback({
            variant: 'warning',
            title: 'Guardian Verification Required',
            message: 'Automated SMS transaction permissions are paused until a parent or guardian verifies consent under Kenya DPA.',
          })
          return
        }
        const proceedRequest = async () => {
          const perm = await smsDetectionService.requestPermissions()
          const snap = await refreshOsPermissionsSilently()
          webViewRef.current?.injectJavaScript(
            `if (window.__stitchUpdateNotificationPerms) { window.__stitchUpdateNotificationPerms(${JSON.stringify(snap)}); } true;`
          )
          if (!perm.ok && perm.reason) {
            if (perm.neverAskAgain) {
              showAppConfirm({
                variant: 'warning',
                title: 'Open App Settings',
                message: perm.reason,
                confirmLabel: 'Open Settings',
                cancelLabel: 'Later',
                onConfirm: () => {
                  void Linking.openSettings()
                },
              })
            } else {
              showAppFeedback({ variant: 'warning', title: 'Permissions Needed', message: perm.reason })
            }
          } else if (perm.ok) {
            showAppToast('SMS & notification permissions active.', 'success')
          }
        }
        showAppConfirm({
          variant: 'info',
          title: 'Prominent SMS & Notification Disclosure',
          message: 'XpenseTracker requests READ_SMS and RECEIVE_SMS permissions ONLY to parse Kenyan M-PESA, Fuliza, and bank alert messages locally on your device. Raw SMS inbox text is never uploaded to cloud servers or shared. You can decline and still paste SMS text manually.',
          confirmLabel: 'Agree & Continue',
          cancelLabel: 'Use Manual Paste',
          onConfirm: () => { void proceedRequest() },
        })
        return
      }

      if (type === 'sms.manual.import' && currentAccount) {
        const rawText = String(message.rawText || '')
        const res = await smsDetectionService.ingestManualPastedMessages(currentAccount.id, rawText)
        await presentNextSmsDetection(currentAccount.id)
        if (res.importedCount > 0) {
          showAppToast(`Parsed ${res.importedCount} transaction(s) for review.`, 'success')
        } else if (res.skippedDuplicates > 0) {
          showAppToast('Those SMS transactions were already recorded or queued.', 'info')
        } else {
          showAppFeedback({
            variant: 'info',
            title: 'No Transaction Found',
            message: 'Could not recognize an M-PESA, Fuliza, or Kenyan bank transaction format in the pasted text.',
          })
        }
        return
      }

      if (type === 'sms.classify.reopen') {
        presentedSmsKeyRef.current = null
        if (currentAccount) {
          await presentNextSmsDetection(currentAccount.id)
        }
        return
      }

      if (type === 'sms.classify.defer') {
        presentedSmsKeyRef.current = null
        setActiveSmsDetection(null)
        return
      }

      if (type === 'sms.classify.submit' && currentAccount) {
        const detectionId = String(message.detectionId || '')
        const payload = (message.payload && typeof message.payload === 'object' ? message.payload : {}) as Record<string, unknown>
        const action = String(payload.action || 'dismiss')
        const target =
          activeSmsDetection?.detection.id === detectionId
            ? activeSmsDetection.detection
            : (await smsDetectionService.loadPendingQueue(currentAccount.id)).find((d) => d.id === detectionId)

        if (!target) {
          setActiveSmsDetection(null)
          return
        }

        const parsed = target.parsed
        presentedSmsKeyRef.current = null

        if (action === 'expense' || action === 'income') {
          const txKind = action === 'income' ? 'income' : 'expense'
          const requestedCatId = String(payload.categoryId || '')
          const requestedCatName = String(payload.categoryName || '')
          const matchedCat =
            currentAccount.categories.find((c) => c.id === requestedCatId && c.type === txKind) ||
            currentAccount.categories.find((c) => c.type === txKind && c.name.toLowerCase() === requestedCatName.toLowerCase()) ||
            currentAccount.categories.find((c) => c.type === txKind)

          const categoryId = matchedCat?.id ?? resolveCategoryId(requestedCatName || 'General', txKind)
          const notePrefix = txKind === 'income' ? 'From' : 'To'
          const fulizaSuffix = parsed.fulizaDetails?.isFulizaInvolved
            ? txKind === 'income'
              ? ` • Fuliza Auto-Recovered: ${formatCurrency(parsed.fulizaDetails.fulizaAmount || 0, parsed.currency)}`
              : ` • Fuliza Funded: ${formatCurrency(parsed.fulizaDetails.fulizaAmount || 0, parsed.currency)}`
            : ''
          const noteText = `${parsed.provider} ${notePrefix} ${parsed.counterpartyName}${parsed.referenceCode ? ` (Ref: ${parsed.referenceCode})` : ''}${fulizaSuffix}`

          let triggerBudgetOverrun = false
          let overrunAmount = parsed.amount
          let crossedAlertThreshold: number | null = null
          let effectiveBudgetForPrompt = Number(currentAccount.settings.monthlyBudget) || 0
          let expensesAfterCycle = 0
          if (
            txKind === 'expense' &&
            currentAccount.settings.budgetConfigured &&
            Number(currentAccount.settings.monthlyBudget) > 0
          ) {
            const metrics = computeBudgetMetrics(currentAccount)
            const expensesBefore = metrics.currentCycleSpent
            expensesAfterCycle = expensesBefore + parsed.amount
            effectiveBudgetForPrompt = metrics.effectiveMonthlyBudget
            crossedAlertThreshold = checkCrossedBudgetAlertThreshold(
              expensesBefore,
              expensesAfterCycle,
              effectiveBudgetForPrompt,
              metrics.alertThresholds
            )
            if (expensesAfterCycle > effectiveBudgetForPrompt) {
              triggerBudgetOverrun = true
              overrunAmount = Math.max(parsed.amount, expensesAfterCycle - effectiveBudgetForPrompt)
            }
          }

          await addTransaction({
            amount: parsed.amount,
            categoryId,
            note: noteText,
            date: parsed.smsTimestamp || new Date().toISOString(),
            type: txKind,
            paymentMethod: parsed.provider || 'MPESA',
            recurring: false,
          })
          await smsDetectionService.markDetectionStatus(currentAccount.id, target.id, 'posted')
          if (crossedAlertThreshold && crossedAlertThreshold < 100 && !triggerBudgetOverrun) {
            showAppToast(
              `Budget alert: ${crossedAlertThreshold}% of your cycle cap reached.`,
              'info'
            )
          } else {
            showAppToast(
              `${txKind === 'income' ? 'Income' : 'Expense'} of ${formatCurrency(parsed.amount, parsed.currency)} recorded.`,
              'success'
            )
          }
          await presentNextSmsDetection(currentAccount.id)

          if (triggerBudgetOverrun) {
            setBudgetOverrunPrompt({
              amount: overrunAmount,
              monthlyBudget: effectiveBudgetForPrompt,
              currentExpenses: expensesAfterCycle,
            })
          }
          return
        }

        if (action === 'repayment_owed' || action === 'repayment_lent') {
          const agreementId = String(payload.agreementId || '')
          const agr = loanAgreements.find((a) => a.id === agreementId)
          if (!agr) {
            showAppFeedback({ variant: 'error', title: 'Not Found', message: 'Selected loan agreement could not be found.' })
            return
          }
          const balances = calculateAgreementBalances(agr, loanPayments)
          const alloc = allocateWaterfallPayment(
            parsed.amount,
            balances.remainingPenalty,
            balances.remainingInterest,
            balances.remainingPrincipal
          )
          await addLoanPayment({
            agreementId: agr.id,
            idempotencyKey: parsed.fingerprint,
            amount: parsed.amount,
            penaltyComponent: alloc.penaltyComponent,
            interestComponent: alloc.interestComponent,
            principalComponent: alloc.principalComponent,
            paymentDate: parsed.smsTimestamp || new Date().toISOString(),
            paymentMethod: parsed.provider || 'MPESA',
            referenceNumber: parsed.referenceCode,
            notes: `Auto-linked from ${parsed.provider} SMS (${parsed.counterpartyName})`,
          })
          await smsDetectionService.markDetectionStatus(currentAccount.id, target.id, 'posted')
          showAppToast(`Repayment credited to ${agr.counterpartyName}.`, 'success')
          await presentNextSmsDetection(currentAccount.id)
          return
        }

        if (action === 'lent' || action === 'borrowed') {
          const mode = String(payload.mode) === 'formal' ? 'formal' : 'casual'
          pendingSmsCreateLinkRef.current = target.id
          await smsDetectionService.markDetectionStatus(currentAccount.id, target.id, 'awaiting_details')
          setActiveSmsDetection(null)
          navigate('createAgreement', {
            mode,
            origin: mode,
            modeLocked: 'true',
            direction: action === 'lent' ? 'lent' : 'borrowed',
            counterpartyName: parsed.counterpartyName || '',
            counterpartyPhone: parsed.counterpartyPhone || '',
            principalAmount: String(parsed.amount),
            notes: `${parsed.provider} ${parsed.channel}${parsed.referenceCode ? ` • Ref: ${parsed.referenceCode}` : ''}`,
          })
          return
        }

        // 'other_transfer' | 'other_refund' | 'dismiss'
        await smsDetectionService.markDetectionStatus(currentAccount.id, target.id, 'dismissed')
        showAppToast('Transaction marked as reviewed.', 'info')
        await presentNextSmsDetection(currentAccount.id)
        return
      }

      if (type === 'navigate') {
        const route = String(message.route) as StitchRoute
        const params: Record<string, string> = {}
        Object.entries(message).forEach(([key, value]) => {
          if (key === 'type' || key === 'route' || key === 'params') return
          if (value !== undefined && value !== null && typeof value !== 'object') {
            params[key] = String(value)
          }
        })
        if (message.params && typeof message.params === 'object' && !Array.isArray(message.params)) {
          Object.entries(message.params as Record<string, unknown>).forEach(([key, value]) => {
            if (value !== undefined && value !== null && typeof value !== 'object') {
              params[key] = String(value)
            }
          })
        }
        navigate(route, params)
        return
      }

      if (type === 'back' || type === 'nav.back') {
        goBack()
        return
      }

      if (type === 'status_bar.set_style') {
        const requested = message.style === 'light' || message.style === 'dark' ? (message.style as 'light' | 'dark') : null
        setStatusBarOverride((prev) => (prev === requested ? prev : requested))
        return
      }

      if (type === 'haptic') {
        if (resolvedAppearanceRef.current.reducedMotion) {
          return
        }
        if (message.style === 'heavy') {
          void hapticMedium()
        } else if (message.style === 'selection') {
          void hapticSelection()
        } else if (message.style === 'success') {
          void hapticSuccess()
        } else if (message.style === 'error') {
          void hapticError()
        } else {
          void hapticLight()
        }
        return
      }

      if (type === 'swipe.left' || type === 'swipe.right') {
        const activeRoute = routeStack[routeStack.length - 1]
        const currentIndex = bottomNavRoutes.indexOf(activeRoute)

        if (currentIndex !== -1) {
          if (type === 'swipe.left' && currentIndex < bottomNavRoutes.length - 1) {
            navigate(bottomNavRoutes[currentIndex + 1])
          } else if (type === 'swipe.right' && currentIndex > 0) {
            navigate(bottomNavRoutes[currentIndex - 1])
          }
        }
        return
      }

      if (type === 'auth.switch') {
        const nextMode = String(message.mode)
        const prefillEmail = message.email ? String(message.email).trim() : ''
        const allowedMode: StitchRoute =
          nextMode === 'signup' ? 'signup' : nextMode === 'forgotPassword' ? 'forgotPassword' : 'signin'
        navDirectionRef.current = allowedMode === 'signin' ? 'back' : 'forward'
        setAuthRoute(allowedMode, prefillEmail ? { email: prefillEmail } : {})
        return
      }

      if (type === 'auth.google') {
        await handleNativeGoogleSignIn()
        return
      }

      if (type === 'auth.email') {
        const mode = String(message.mode)
        const email = String(message.email || '').trim()
        const password = String(message.password || '')

        if (mode === 'signup') {
          const result = await signUpWithEmail({
            fullName: String(message.fullName || ''),
            email,
            password,
            ageBracket: message.ageBracket === 'under_18' ? 'under_18' : 'adult_18_plus',
            guardianName: message.guardianName ? String(message.guardianName) : undefined,
            guardianEmail: message.guardianEmail ? String(message.guardianEmail) : undefined,
            acceptedLegal: Boolean(message.acceptedLegal),
          })
          webViewRef.current?.injectJavaScript(
            `if (window.__stitchAuthResult) { window.__stitchAuthResult(${JSON.stringify(result)}); } true;`
          )
          if (result.ok && result.requiresGuardianConsent) {
            showAppFeedback({
              variant: 'info',
              title: 'Guardian Consent Required',
              message: result.message,
            })
          }
          return
        }

        const result = await signInWithEmail(email, password)
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchAuthResult) { window.__stitchAuthResult(${JSON.stringify(result)}); } true;`
        )
        if (!result.ok && result.errorType === 'invalid_credentials') {
          // Strict haptic scoping: trigger single haptic feedback ONLY on confirmed wrong password response
          void hapticError()
        }
        return
      }

      if (type === 'auth.password.reset') {
        const email = String(message.email || '').trim()
        const result = await requestPasswordReset(email)
        webViewRef.current?.injectJavaScript(
          `if (window.__stitchAuthResult) { window.__stitchAuthResult(${JSON.stringify(result)}); } true;`
        )
        return
      }

      if (type === 'signout') {
        if (authPlatform === 'android') {
          try {
            const nativeAuth = getNativeGoogleSignin()
            if (nativeAuth?.GoogleSignin) {
              await nativeAuth.GoogleSignin.signOut()
            }
          } catch { }
        }
        await signOut()
        setAuthRoute('signin')
        return
      }

      if (type === 'auth.signout.all') {
        if (authPlatform === 'android') {
          try {
            const nativeAuth = getNativeGoogleSignin()
            if (nativeAuth?.GoogleSignin) {
              await nativeAuth.GoogleSignin.signOut()
            }
          } catch { }
        }
        const res = await signOutAllDevices()
        setAuthRoute('signin')
        showAppToast(res.message || 'Signed out of all devices.', 'info', true)
        return
      }

      if (type === 'profile.avatar.pick') {
        console.log('[Bridge] profile.avatar.pick')
        await handlePickProfileAvatar()
        return
      }

      if (type === 'transaction.create' && currentAccount) {
        const transactionType = String(message.transactionType) === 'income' ? 'income' : 'expense'
        const categoryId = resolveCategoryId(String(message.category ?? ''), transactionType)
        const numericAmount = typeof message.amount === 'number' ? message.amount : Number(String(message.amount ?? 0).replace(/,/g, ''))

        let triggerBudgetOverrun = false
        let overrunAmount = numericAmount
        let crossedAlertThreshold: number | null = null
        let effectiveBudgetForPrompt = Number(currentAccount.settings.monthlyBudget) || 0
        let expensesAfterCycle = 0
        if (
          transactionType === 'expense' &&
          currentAccount.settings.budgetConfigured &&
          Number(currentAccount.settings.monthlyBudget) > 0
        ) {
          const metrics = computeBudgetMetrics(currentAccount)
          const expensesBefore = metrics.currentCycleSpent
          expensesAfterCycle = expensesBefore + numericAmount
          effectiveBudgetForPrompt = metrics.effectiveMonthlyBudget
          crossedAlertThreshold = checkCrossedBudgetAlertThreshold(
            expensesBefore,
            expensesAfterCycle,
            effectiveBudgetForPrompt,
            metrics.alertThresholds
          )
          if (expensesAfterCycle > effectiveBudgetForPrompt) {
            triggerBudgetOverrun = true
            overrunAmount = Math.max(numericAmount, expensesAfterCycle - effectiveBudgetForPrompt)
          }
        }

        // Optimistic Navigation: Start background task and navigate immediately
        void addTransaction({
          amount: numericAmount,
          categoryId,
          note: String(message.note ?? ''),
          date: String(message.date ?? new Date().toISOString()),
          type: transactionType,
          paymentMethod: String(message.paymentMethod || currentAccount.settings.defaultPaymentMethod || 'MPESA'),
          recurring: false,
        }).catch(err => {
          showAppFeedback({ variant: 'error', title: 'Save Failed', message: 'Could not save transaction. Please try again.' })
          console.error('[Bridge] addTransaction failed:', err)
        })

        if (triggerBudgetOverrun) {
          setBudgetOverrunPrompt({
            amount: overrunAmount,
            monthlyBudget: effectiveBudgetForPrompt,
            currentExpenses: expensesAfterCycle,
          })
        } else {
          if (crossedAlertThreshold && crossedAlertThreshold < 100) {
            showAppToast(`Budget alert: you've reached ${crossedAlertThreshold}% of your cycle budget.`, 'info', true)
          }
          setRouteStack(['transactions'])
        }
        return
      }

      if (type === 'analytics.period' && currentAccount) {
        // Historical report navigation: build only the requested period, reuse cached ones, and
        // push the result into the already-loaded page (no WebView reload).
        const viewKey = message.view === 'weekly' || message.view === 'yearly' ? message.view : 'monthly'
        const year = Number(message.year)
        const month = Number(message.month)
        const day = Number(message.day) || 1
        if (Number.isFinite(year) && Number.isFinite(month)) {
          const view = getCachedAnalyticsView(currentAccount, viewKey, year, month, day)
          webViewRef.current?.injectJavaScript(
            `if (window.__xpAnalyticsApply) { window.__xpAnalyticsApply(${JSON.stringify({ requestId: message.requestId, viewKey, view })}); } true;`
          )
        }
        return
      }

      if (type === 'transaction.delete') {
        const id = String(message.id ?? '')
        if (!id || id === 'undefined') {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Missing transaction ID.' })
          return
        }
        void deleteTransaction(id).catch(err => {
          showAppFeedback({ variant: 'error', title: 'Delete Failed', message: 'Could not delete transaction.' })
          console.error('[Bridge] deleteTransaction failed:', err)
        })
        return
      }

      if (type === 'category.create') {
        const name = String(message.name ?? '').trim()
        if (!name) {
          showAppFeedback({ variant: 'warning', title: 'Missing name', message: 'Please enter a category name.' })
          return
        }

        // Optimistic Navigation
        void addCategory({
          name,
          icon: String(message.icon ?? 'category'),
          color: String(message.color ?? '#1A237E'),
          type: String(message.categoryType ?? 'expense') === 'income' ? 'income' : 'expense',
        }).catch(err => {
          showAppFeedback({ variant: 'error', title: 'Save Failed', message: 'Could not create category.' })
          console.error('[Bridge] addCategory failed:', err)
        })

        setRouteStack((current) => {
          const idx = current.lastIndexOf('categories')
          if (idx >= 0) return current.slice(0, idx + 1)
          return [...current.filter((r) => r !== 'addCategory' && r !== 'editCategory'), 'categories']
        })
        return
      }

      if (type === 'category.update') {
        const id = String(message.id ?? '')
        const name = String(message.name ?? '').trim()
        if (!id || !name) {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Invalid category data.' })
          return
        }

        // Optimistic Navigation
        void updateCategory(id, {
          name,
          icon: String(message.icon ?? 'category'),
          color: String(message.color ?? '#1A237E'),
          type: String(message.categoryType ?? 'expense') === 'income' ? 'income' : 'expense',
        }).catch(err => {
          showAppFeedback({ variant: 'error', title: 'Update Failed', message: 'Could not update category.' })
          console.error('[Bridge] updateCategory failed:', err)
        })

        setRouteStack((current) => {
          const idx = current.lastIndexOf('categories')
          if (idx >= 0) return current.slice(0, idx + 1)
          return [...current.filter((r) => r !== 'addCategory' && r !== 'editCategory'), 'categories']
        })
        return
      }

      if (type === 'category.reorder' && message.ids) {
        reorderCategories(message.ids as string[])
        return
      }

      if (type === 'category.delete') {
        const id = String(message.id ?? '')
        console.log('[Bridge] Deleting category:', id)
        if (!id || id === 'undefined') {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Missing category ID or invalid data.' })
          return
        }
        const result = await deleteCategory(id)
        if (!result.ok) {
          showAppFeedback({ variant: 'warning', title: 'Cannot delete', message: result.message })
        }
        return
      }

      if (type === 'settings.profile.save') {
        const nextCurrency = String(message.currency || currentAccount?.settings.currency || 'KES').trim().toUpperCase()
        const nextWeekStart = message.weekStartDay === 'sunday' ? 'sunday' : 'monday'
        const rawPayMethod = String(message.defaultPaymentMethod || currentAccount?.settings.defaultPaymentMethod || 'MPESA')
        const nextPayMethod = (['MPESA', 'Cash', 'Bank', 'Card'].includes(rawPayMethod) ? rawPayMethod : 'MPESA') as 'MPESA' | 'Cash' | 'Bank' | 'Card'
        const rawEmergency = (message.emergencyContact && typeof message.emergencyContact === 'object')
          ? (message.emergencyContact as Record<string, unknown>)
          : null

        // Optimistic Navigation
        void updateSettings({
          fullName: String(message.fullName ?? ''),
          email: String(message.email ?? ''),
          phoneNumber: String(message.phoneNumber ?? ''),
          dob: String(message.dob ?? ''),
          currency: nextCurrency,
          weekStartDay: nextWeekStart,
          defaultPaymentMethod: nextPayMethod,
          mpesaNumber: String(message.mpesaNumber ?? '').trim(),
          monthlyIncomeGoal: Math.max(0, Number(message.monthlyIncomeGoal ?? currentAccount?.settings.monthlyIncomeGoal ?? 0) || 0),
          savingsGoal: Math.max(0, Number(message.savingsGoal ?? currentAccount?.settings.savingsGoal ?? 0) || 0),
          emergencyContact: rawEmergency
            ? {
              name: String(rawEmergency.name ?? '').trim(),
              phone: String(rawEmergency.phone ?? '').trim(),
              relationship: String(rawEmergency.relationship ?? '').trim(),
            }
            : currentAccount?.settings.emergencyContact,
        }).catch(err => {
          showAppFeedback({ variant: 'error', title: 'Save Failed', message: 'Could not update profile.' })
          console.error('[Bridge] updateSettings Profile failed:', err)
        })
        showAppToast('Personal information saved.', 'success', true)
        goBack()
        return
      }

      if (type === 'settings.budget.save') {
        console.log('[Bridge] settings.budget.save payload:', message)
        const normalizedCategoryBudgets = Array.isArray(message.categoryBudgets)
          ? (message.categoryBudgets as Array<Record<string, unknown>>).map((cb) => ({
            categoryId: String(cb.categoryId || ''),
            amount: Math.max(0, Math.round(Number(cb.amount) || 0)),
            expenseClass: cb.expenseClass === 'fixed' ? ('fixed' as const) : ('flexible' as const),
            rollover: typeof cb.rollover === 'boolean' ? cb.rollover : undefined,
          })).filter((cb) => cb.categoryId && cb.amount > 0)
          : undefined
        // Optimistic Navigation
        void updateSettings({
          monthlyBudget: Math.max(0, Math.round(Number(message.monthlyBudget ?? 0))),
          categoryBudgets: normalizedCategoryBudgets,
          budgetAlertThresholds: Array.isArray(message.budgetAlertThresholds)
            ? normalizeBudgetAlertThresholds(message.budgetAlertThresholds as number[])
            : undefined,
          budgetCycleStartDay: message.budgetCycleStartDay !== undefined
            ? normalizeBudgetCycleStartDay(Number(message.budgetCycleStartDay))
            : undefined,
          budgetRolloverEnabled: typeof message.budgetRolloverEnabled === 'boolean'
            ? message.budgetRolloverEnabled
            : undefined,
        }).catch(err => {
          showAppFeedback({ variant: 'error', title: 'Save Failed', message: 'Could not update budget.' })
          console.error('[Bridge] updateSettings Budget failed:', err)
        })
        showAppToast('Budget preferences saved.', 'success', true)
        goBack()
        return
      }

      if (type === 'settings.notifications.save') {
        const freq = message.reminderFrequency === 'daily' || message.reminderFrequency === 'important_only'
          ? message.reminderFrequency
          : 'weekly'
        await updateSettings({
          notifications: {
            billReminders: Boolean(message.billReminders),
            weeklyDigest: Boolean(message.weeklyDigest),
            monthlySummary: Boolean(message.monthlySummary),
            unusualSpendAlerts: Boolean(message.unusualSpendAlerts),
            loanReminders: Boolean(message.loanReminders ?? true),
            reminderFrequency: freq,
            quietHoursEnabled: Boolean(message.quietHoursEnabled),
            quietHoursStart: String(message.quietHoursStart || '22:00'),
            quietHoursEnd: String(message.quietHoursEnd || '07:00'),
            snoozedUntil: message.snoozedUntil ? String(message.snoozedUntil) : undefined,
          },
        })
        showAppToast('Notification preferences saved.', 'success', true)
        goBack()
        return
      }

      if (type === 'settings.appearance.save') {
        await setAppearance({
          style: (message.style as any) || 'liquid-glass',
          colorScheme: (message.colorScheme as any) || 'system',
          pureBlack: message.pureBlack !== undefined ? Boolean(message.pureBlack) : undefined,
          colorTheme: (message.colorTheme as any) || undefined,
          reducedMotion: Boolean(message.reducedMotion),
        })
        if (!message.live) {
          goBack()
        }
        return
      }

      if (type === 'settings.appearance.reset') {
        await resetAppearance()
        return
      }

      if (type === 'settings.currency.save') {
        const nextCurrency = String(message.currency || 'KES').trim().toUpperCase()
        if (nextCurrency) {
          await updateSettings({ currency: nextCurrency })
        }
        return
      }

      if (type === 'settings.sync.retry' || type === 'sync.retry') {
        const result = await retrySync()
        const nextMeta = {
          ...syncStatusRef.current,
          pendingCount: result.remaining,
          isRefreshing: false,
          lastRefreshError: result.ok ? undefined : syncStatusRef.current.lastRefreshError,
        }
        const injectPayload = JSON.stringify({
          ok: result.ok,
          message: result.message,
          syncStatus: nextMeta,
        })
        webViewRef.current?.injectJavaScript(
          `if (window.__onSyncResult) { window.__onSyncResult(${injectPayload}); } if (window.__applyXpenseSyncStatus) { window.__applyXpenseSyncStatus(${JSON.stringify(nextMeta)}); } true;`
        )
        if (type === 'sync.retry') {
          showAppToast(result.message, result.ok ? 'success' : 'warning')
        }
        return
      }

      if (type === 'settings.lending.toggle') {
        await setLendingEnabled(Boolean(message.enabled))
        return
      }

      if (type === 'settings.lending.hideSettled.toggle') {
        const hide = Boolean(message.hideSettled)
        await setHideSettledLoans(hide)
        showAppToast(hide ? 'Settled loans hidden from active lists.' : 'Settled loans kept visible.', 'info')
        return
      }

      if (type === 'settings.sms.toggle') {
        const enabled = Boolean(message.enabled)
        if (enabled) {
          if (isMinorRestricted) {
            webViewRef.current?.injectJavaScript(
              `if(window.__stitchSetSmsToggleState){window.__stitchSetSmsToggleState(false);} var t=document.getElementById('toggle-sms-detection'); if(t) t.checked=false; true;`
            )
            showAppFeedback({
              variant: 'warning',
              title: 'Parental Consent Required',
              message: 'Under Kenya DPA Section 33, automated SMS transaction detection is locked until a parent or guardian verifies consent in Privacy & Data Center.',
            })
            return
          }

          const enableAfterConsent = async () => {
            const perm = await smsDetectionService.requestPermissions()
            const snap = await refreshOsPermissionsSilently()
            if (perm.ok && currentAccount) {
              const nowIso = new Date().toISOString()
              await updateSettings({
                smsTransactionDetection: true,
                compliance: {
                  ...currentAccount.settings.compliance,
                  smsDisclosureVersion: SMS_DISCLOSURE_VERSION,
                  smsConsentGrantedAt: nowIso,
                  smsConsentWithdrawnAt: null,
                },
              })
              smsDetectionService.start(currentAccount.id, (pending, totalPending) => {
                if (pending) setActiveSmsDetection({ detection: pending, queueCount: totalPending })
              })
              void syncNativeSmsQueue()
              webViewRef.current?.injectJavaScript(
                `if (window.__stitchUpdateNotificationPerms) { window.__stitchUpdateNotificationPerms(${JSON.stringify(snap)}); } if(window.__stitchSetSmsToggleState){window.__stitchSetSmsToggleState(true);} true;`
              )
              showAppToast('Local SMS transaction detection enabled.', 'success')
            } else {
              await updateSettings({ smsTransactionDetection: false })
              webViewRef.current?.injectJavaScript(
                `if(window.__stitchSetSmsToggleState){window.__stitchSetSmsToggleState(false);} var t=document.getElementById('toggle-sms-detection'); if(t) t.checked=false; if(window.__stitchUpdateNotificationPerms){window.__stitchUpdateNotificationPerms(${JSON.stringify(snap)});} true;`
              )
              if (perm.neverAskAgain) {
                showAppConfirm({
                  variant: 'warning',
                  title: 'SMS Permission Blocked',
                  message: perm.reason || 'Open App Settings -> Permissions -> SMS to allow M-PESA & bank alert detection.',
                  confirmLabel: 'Open Settings',
                  cancelLabel: 'Cancel',
                  onConfirm: () => {
                    void Linking.openSettings()
                  },
                })
              } else {
                showAppFeedback({
                  variant: 'warning',
                  title: 'Permission Required',
                  message: perm.reason || 'SMS read and receive permissions are required to detect transactions, or you can paste SMS text manually.',
                })
              }
            }
          }

          webViewRef.current?.injectJavaScript(
            `if(window.__stitchSetSmsToggleState){window.__stitchSetSmsToggleState(false);} var t=document.getElementById('toggle-sms-detection'); if(t) t.checked=false; true;`
          )
          showAppConfirm({
            variant: 'info',
            title: 'Allow Local SMS Transaction Parsing?',
            message: 'XpenseTracker asks Android for READ_SMS and RECEIVE_SMS strictly to detect Kenyan M-PESA, Fuliza, and bank alerts locally on your device. Raw SMS inbox text is never uploaded or shared. You may decline and use Manual Paste instead.',
            confirmLabel: 'I Consent & Continue',
            cancelLabel: 'Decline',
            onConfirm: () => { void enableAfterConsent() },
          })
        } else {
          smsDetectionService.stop()
          await withdrawSmsConsent()
          showAppToast('SMS consent withdrawn & local SMS buffer cleared.', 'info')
        }
        return
      }

      if (type === 'settings.tooltips.toggle') {
        await updateSettings({
          compliance: {
            ...currentAccount?.settings.compliance,
            helpTooltipsDisabled: Boolean(message.disabled),
          },
        })
        showAppToast(Boolean(message.disabled) ? 'Helpful tooltips hidden.' : 'Helpful tooltips enabled.', 'info')
        return
      }

      if (type === 'privacy.export' && currentAccount) {
        const format = String(message.format || 'json') === 'csv' ? 'csv' : 'json'
        const pkg = buildUserDataExportPackage({
          account: currentAccount,
          loanAgreements,
          loanPayments,
          consents: currentAccount.settings.compliance,
        })
        const content = format === 'csv' ? pkg.csvString : pkg.jsonString
        try {
          await Share.share({
            title: `XpenseTracker Data Export (${format.toUpperCase()})`,
            message: content,
          })
        } catch {
          showAppFeedback({
            variant: 'error',
            title: 'Export Share Failed',
            message: 'Could not open system share sheet on this device.',
          })
        }
        return
      }

      if (type === 'privacy.sms.withdraw') {
        smsDetectionService.stop()
        await withdrawSmsConsent()
        showAppToast('SMS consent withdrawn & local SMS cache cleared.', 'success')
        return
      }

      if (type === 'privacy.request.submit') {
        const reqType = String(message.requestType || 'rectification') as any
        const details = String(message.details || '')
        const res = await submitPrivacyRequest(reqType, details)
        showAppFeedback({
          variant: 'success',
          title: 'Compliance Request Recorded',
          message: res.message,
        })
        return
      }

      if (type === 'privacy.guardian.verify') {
        const res = await verifyGuardianConsentCode(
          String(message.token || ''),
          String(message.guardianEmail || ''),
          message.decision === 'revoked' ? 'revoked' : 'verified'
        )
        showAppFeedback({
          variant: res.ok ? 'success' : 'error',
          title: res.ok ? 'Guardian Verification Updated' : 'Verification Failed',
          message: res.message,
        })
        return
      }

      if (type === 'settings.biometric.method') {
        const nextMethod = normalizeBiometricMethod(String(message.method || 'auto'))
        void hapticSelection()
        await handleSelectBiometricMethod(nextMethod)
        if (nextMethod === 'face' && useCameraFaceUnlock && !enrolledFaceTemplateRef.current && currentAccount?.settings?.biometricLock) {
          setIsFaceEnrollModalOpen(true)
        }
        return
      }

      if (type === 'settings.biometric.enroll_face') {
        if (!useCameraFaceUnlock) {
          showAppToast('This device uses native Face ID — no setup needed in XpenseTracker.', 'info')
          return
        }
        setIsFaceEnrollModalOpen(true)
        return
      }

      if (type === 'settings.biometric.toggle') {
        const enabled = Boolean(message.enabled)
        if (enabled) {
          try {
            const hasHardware = await LocalAuthentication.hasHardwareAsync()
            const isEnrolled = await LocalAuthentication.isEnrolledAsync()
            if (!hasHardware || !isEnrolled) {
              void hapticError()
              showAppFeedback({
                variant: 'warning',
                title: 'Biometrics Not Available',
                message: 'Your device does not have biometric hardware enrolled. Please set up Face ID or Fingerprint in your device Settings.',
              })
              await updateSettings({ biometricLock: false })
              await AsyncStorage.setItem('@xpensetracker_biometric_lock', 'false')
              return
            }
            void hapticSelection()
            await updateSettings({ biometricLock: true })
            await AsyncStorage.setItem('@xpensetracker_biometric_lock', 'true')
            showAppFeedback({
              variant: 'success',
              title: 'App Lock Enabled',
              message: 'Biometric authentication will now be required when opening or resuming XpenseTracker.',
            })
          } catch (e) {
            void hapticError()
            showAppFeedback({ variant: 'error', title: 'Error', message: 'Failed to configure biometric security.' })
          }
        } else {
          void hapticSelection()
          await updateSettings({ biometricLock: false })
          await AsyncStorage.setItem('@xpensetracker_biometric_lock', 'false')
        }
        return
      }

      if (type === 'open_relationship_dropdown') {
        const selected = String(message.selected || 'Friend')
        webViewRef.current?.injectJavaScript(`if (window.__stitchDropdown) { window.__stitchDropdown({ title: 'Select Relationship', subtitle: 'Choose your relationship with this contact', value: ${JSON.stringify(selected)}, options: [{ value: 'Family', label: 'Family', icon: 'family_restroom', subtitle: 'Immediate or extended family member' }, { value: 'Friend', label: 'Friend', icon: 'group', subtitle: 'Close friend or peer' }, { value: 'Co-worker', label: 'Co-worker', icon: 'work', subtitle: 'Colleague, associate, or business partner' }, { value: 'Business Partner', label: 'Business Partner', icon: 'handshake', subtitle: 'Vendor, partner, or client contact' }, { value: 'Other', label: 'Other', icon: 'person', subtitle: 'Other personal contact' }], onSelect: function(v) { if (window.__onRelationshipSelected) window.__onRelationshipSelected(v); } }); } true;`)
        return
      }

      if (type === 'lending.profile.policy.save') {
        await updateLendingProfile({
          defaultGracePeriodDays: Math.max(0, Math.floor(Number(message.defaultGracePeriodDays) || 0)),
          rolloverEnabled: Boolean(message.rolloverEnabled),
          renewalEnabled: Boolean(message.renewalEnabled),
        })
        showAppToast('Rollover & Renewal policy saved.', 'success', true)
        return
      }

      if (type === 'lending.profile.save') {
        await updateLendingProfile({
          profileType: (message.profileType as any) || 'individual',
          ownerName: String(message.ownerName || ''),
          companyName: String(message.companyName || ''),
          mobileNumber: String(message.mobileNumber || ''),
          emailAddress: String(message.emailAddress || ''),
          officeAddress: String(message.officeAddress || ''),
          businessIdentifier: String(message.businessIdentifier || ''),
          ...(message.defaultGracePeriodDays !== undefined
            ? { defaultGracePeriodDays: Math.max(0, Math.floor(Number(message.defaultGracePeriodDays) || 0)) }
            : {}),
          ...(message.rolloverEnabled !== undefined ? { rolloverEnabled: Boolean(message.rolloverEnabled) } : {}),
          ...(message.renewalEnabled !== undefined ? { renewalEnabled: Boolean(message.renewalEnabled) } : {}),
        })
        showAppToast('Lending profile details saved successfully.', 'success', true)
        goBack()
        return
      }

      if (type === 'lending.agreement.create') {
        try {
          const category = (message.agreementCategory as any) === 'formal' ? 'formal' : 'casual'
          const created = await addLoanAgreement({
            agreementCategory: category,
            direction: message.direction as any,
            relationship: message.relationship as any,
            counterpartyName: String(message.counterpartyName || ''),
            counterpartyPhone: String(message.counterpartyPhone || ''),
            counterpartyEmail: String(message.counterpartyEmail || ''),
            principalAmount: Number(message.principalAmount || 0),
            currencyCode: currentAccount?.settings.currency || 'KES',
            agreementDate: String(message.agreementDate || new Date().toISOString()),
            dueDate: message.dueDate ? String(message.dueDate) : undefined,
            repaymentFrequency: (message.repaymentFrequency as any) || 'one_time',
            interestType: category === 'casual' ? 'none' : ((message.interestType as any) || 'none'),
            agreedInterestAmount: category === 'casual' ? 0 : Number(message.agreedInterestAmount || 0),
            interestRate: category === 'casual' ? undefined : (message.interestRate ? Number(message.interestRate) : undefined),
            interestCalculationPeriod: category === 'casual' ? undefined : (message.interestCalculationPeriod ? String(message.interestCalculationPeriod) : undefined),
            penaltyType: category === 'casual' ? 'none' : ((message.penaltyType as any) || 'none'),
            penaltyRate: category === 'casual' ? undefined : (message.penaltyRate ? Number(message.penaltyRate) : undefined),
            penaltyAmount: category === 'casual' ? undefined : (message.penaltyAmount ? Number(message.penaltyAmount) : undefined),
            penaltyGraceDays: category === 'casual' ? undefined : (message.penaltyGraceDays ? Number(message.penaltyGraceDays) : undefined),
            notes: String(message.notes || ''),
          })
          if (pendingSmsCreateLinkRef.current && currentAccount) {
            await smsDetectionService.markDetectionStatus(currentAccount.id, pendingSmsCreateLinkRef.current, 'posted')
            pendingSmsCreateLinkRef.current = null
            void presentNextSmsDetection(currentAccount.id)
          }
          showAppToast(category === 'casual' ? 'Casual record saved.' : 'Loan agreement created.', 'success', true)
          navDirectionRef.current = 'forward'
          setCurrentParams({ id: created.id, origin: category })
          setRouteStack((current) => [
            ...current.filter((r) => r !== 'createAgreement'),
            'agreementDetails',
          ])
        } catch (err: any) {
          console.error('[Bridge] lending.agreement.create failed:', err)
          showAppFeedback({
            variant: 'error',
            title: 'Save Failed',
            message: err?.message ? `Could not save record: ${err.message}` : 'Failed to create record.',
          })
        }
        return
      }

      if (type === 'lending.agreement.update') {
        const id = String(message.id || '')
        const existing = loanAgreements.find((a) => a.id === id)
        if (!id || !existing) {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Agreement not found.' })
          return
        }
        try {
          const isCasual = existing.agreementCategory !== 'formal'
          await updateLoanAgreement(id, {
            direction: message.direction as any,
            relationship: message.relationship as any,
            counterpartyName: String(message.counterpartyName || ''),
            counterpartyPhone: String(message.counterpartyPhone || ''),
            counterpartyEmail: String(message.counterpartyEmail || ''),
            principalAmount: Number(message.principalAmount || existing.principalAmount),
            agreementDate: String(message.agreementDate || existing.agreementDate),
            dueDate: message.dueDate ? String(message.dueDate) : undefined,
            repaymentFrequency: (message.repaymentFrequency as any) || existing.repaymentFrequency,
            interestType: isCasual ? 'none' : ((message.interestType as any) || 'none'),
            agreedInterestAmount: isCasual ? 0 : Number(message.agreedInterestAmount || 0),
            interestRate: isCasual ? undefined : (message.interestRate ? Number(message.interestRate) : undefined),
            interestCalculationPeriod: isCasual ? undefined : (message.interestCalculationPeriod ? String(message.interestCalculationPeriod) : undefined),
            ...(isCasual
              ? {}
              : {
                penaltyType: (message.penaltyType as any) || existing.penaltyType || 'none',
                penaltyRate: message.penaltyRate !== undefined ? Number(message.penaltyRate) : existing.penaltyRate,
                penaltyGraceDays: message.penaltyGraceDays !== undefined ? Number(message.penaltyGraceDays) : existing.penaltyGraceDays,
              }),
            notes: String(message.notes || ''),
          })
          showAppToast('Agreement updated.', 'success', true)
          goBack()
        } catch (err) {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Failed to update agreement.' })
        }
        return
      }

      if (type === 'lending.penalty.apply') {
        const id = String(message.id || '')
        const amt = Number(message.amount ?? 0)
        if (id && amt > 0) {
          await applySuggestedPenalty(id, amt, message.reason ? String(message.reason) : undefined)
          showAppToast('Suggested penalty applied immediately.', 'success', true)
        }
        return
      }

      if (type === 'lending.penalty.ignore') {
        const id = String(message.id || '')
        const suggestedAmt = Number(message.suggestedAmount ?? 0)
        if (id) {
          await ignoreSuggestedPenalty(id, suggestedAmt, message.reason ? String(message.reason) : undefined)
          showAppToast('Penalty suggestion ignored.', 'info', true)
        }
        return
      }

      if (type === 'lending.penalty.update') {
        const id = String(message.id || '')
        if (id) {
          await updatePenaltyTerms(id, {
            penaltyAmount: Number(message.penaltyAmount ?? 0),
            penaltyType: (message.penaltyType as any) || 'none',
            penaltyRate: Number(message.penaltyRate ?? 0),
            penaltyGraceDays: Number(message.penaltyGraceDays ?? 0),
            reason: message.reason ? String(message.reason) : undefined,
          })
          showAppToast('Penalty terms updated.', 'success', true)
        }
        return
      }

      if (type === 'lending.penalty.rollover.add') {
        const id = String(message.id || '')
        const agr = loanAgreements.find((a) => a.id === id)
        if (!id || !agr) {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Agreement not found.' })
          return
        }
        try {
          const result = await addPenaltyRollover(id, {
            chargeMode: message.chargeMode === 'percentage' ? 'percentage' : 'fixed',
            percentageBase: message.percentageBase === 'full_amount' ? 'full_amount' : 'principal',
            rateOrFee: Number(message.rateOrFee || 0),
            daysInput: Number(message.daysInput || 1),
            extension: message.extension === '1_month' ? '1_month' : '1_week',
            effectiveDate: message.effectiveDate ? String(message.effectiveDate) : undefined,
            reason: message.reason ? String(message.reason) : undefined,
          })
          const cur = currentAccount?.settings.currency || agr.currencyCode || 'KES'
          void pushPenaltyAppliedNotification({
            agreementId: agr.id,
            counterpartyName: agr.counterpartyName,
            direction: agr.direction,
            calculatedPenalty: result.calculatedPenalty,
            calculationSummary: result.calculationSummary,
            newDueDateIso: result.newDueDateIso,
            originalDueDateIso: result.originalDueDateIso,
            currency: cur,
          })
          showAppToast(
            `Added ${formatCurrency(result.calculatedPenalty, cur)} penalty & rolled due date to ${result.newDueDateIso}.`,
            'success',
            true
          )
        } catch (err: any) {
          showAppFeedback({
            variant: 'error',
            title: 'Penalty Rollover Failed',
            message: err?.message || 'Could not apply penalty rollover. Please verify your entries.',
          })
        }
        return
      }

      if (type === 'lending.statement.pdf') {
        const id = String(message.id || '')
        const agr = loanAgreements.find((a) => a.id === id)
        if (!id || !agr) {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Agreement not found.' })
          return
        }
        showAppToast('Generating A4 PDF statement…', 'info')
        const res = await generateAndShareAgreementStatementPdf({
          agreement: agr,
          payments: loanPayments,
          profile: lendingProfile,
          accountOwnerName: currentAccount?.settings.fullName,
          accountEmail: currentAccount?.settings.email,
          accountPhone: currentAccount?.settings.phoneNumber,
          accountMpesaNumber: currentAccount?.settings.mpesaNumber,
          emergencyContact: currentAccount?.settings.emergencyContact,
          currency: currentAccount?.settings.currency || agr.currencyCode || 'KES',
        })
        if (!res.ok) {
          showAppFeedback({
            variant: 'error',
            title: 'PDF Export Failed',
            message: res.message,
          })
        }
        return
      }

      if (type === 'lending.agreement.renew') {
        const id = String(message.id || '')
        if (!id) return
        try {
          await renewLoanAgreement(id, {
            newDueDate: String(message.newDueDate || ''),
            revisedFrequency: (message.revisedFrequency as any) || undefined,
            additionalInterestAmount: Number(message.additionalInterestAmount || 0),
            waivedPenaltyAmount: Number(message.waivedPenaltyAmount || 0),
            waiverReason: message.waiverReason ? String(message.waiverReason) : undefined,
            notes: message.notes ? String(message.notes) : undefined,
          })
          showAppToast('Agreement renewed with updated schedule.', 'success', true)
        } catch (err: any) {
          showAppFeedback({
            variant: 'error',
            title: 'Renewal Failed',
            message: err?.message || 'Could not renew agreement. Please check the revised terms.',
          })
        }
        return
      }

      if (type === 'lending.agreement.archive') {
        const id = String(message.id || '')
        if (id) {
          const agr = loanAgreements.find((a) => a.id === id)
          const category = agr?.agreementCategory === 'formal' ? 'formal' : 'casual'
          await archiveLoanAgreement(id)
          const hiding = Boolean(currentAccount?.settings?.lending?.hideSettledLoans)
          showAppToast(hiding ? 'Agreement marked as settled and hidden.' : 'Agreement marked as settled.', 'success', true)
          navigate('lendingAgreements', { category })
        }
        return
      }

      if (type === 'lending.agreement.unarchive') {
        const id = String(message.id || '')
        if (id) {
          await unarchiveLoanAgreement(id)
          showAppToast('Agreement restored to active tracking.', 'success', true)
          goBack()
        }
        return
      }

      if (type === 'lending.payment.create') {
        try {
          await addLoanPayment({
            agreementId: String(message.agreementId || ''),
            idempotencyKey: '',
            amount: Number(message.amount || 0),
            penaltyComponent: Number(message.penaltyComponent || 0),
            principalComponent: Number(message.principalComponent || 0),
            interestComponent: Number(message.interestComponent || 0),
            paymentDate: String(message.paymentDate || new Date().toISOString()),
            paymentMethod: String(message.paymentMethod || 'UPI'),
            referenceNumber: String(message.referenceNumber || ''),
            notes: String(message.notes || ''),
          })
          showAppToast('Repayment has been successfully recorded.', 'success', true)
          goBack()
        } catch (err) {
          showAppFeedback({ variant: 'error', title: 'Error', message: 'Failed to record repayment.' })
        }
        return
      }

      if (type === 'lending.notifications.check') {
        const summary = await checkAndPushLoanNotifications(
          loanAgreements,
          loanPayments,
          currentAccount?.settings.currency || 'KES',
          true
        )
        showAppFeedback({
          variant: summary.overdueCount > 0 ? 'warning' : 'info',
          title: 'Loan Reminders',
          message: `Checked ${loanAgreements.length} loan agreements.\nOverdue Loans: ${summary.overdueCount}\nDue Within 7 Days: ${summary.dueThisWeekCount}\nImmediate Alerts Sent: ${summary.notificationsPushed}\nScheduled 3×/Day Reminders: ${summary.scheduledCount}`,
        })
        return
      }

      if (type === 'updates.check') {
        await reconcileInAppUpdateState({ interactive: true })
        return
      }

      if (type === 'updates.download') {
        await reconcileInAppUpdateState({ interactive: false, forceOpenModal: true })
        return
      }

      if (type === 'updates.start') {
        const flowType = message.flowType === 'immediate' ? 'immediate' : 'flexible'
        const currentSnap = updateSnapshotRef.current

        if (currentSnap?.channel === 'direct_apk') {
          if (isDirectApkDownloadActive()) {
            pushUpdateModalToWeb(currentSnap, true)
            return
          }
          const targetUrl = String(currentSnap.storeUrl || latestReleaseRef.current?.storeUrl || '').trim()
          const targetVersion = String(message.version || currentSnap.availableVersion || '').trim()

          const initialDlSnap: UpdateUiSnapshot = {
            ...currentSnap,
            state: 'DOWNLOADING',
            progress: computeDownloadProgress(0, 0),
            statusMessage: 'Starting download inside ExpenseTracker…',
          }
          pushUpdateModalToWeb(initialDlSnap, true)
          webViewRef.current?.injectJavaScript(
            `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('downloading'); } true;`
          )

          void (async () => {
            try {
              const downloaded = await downloadDirectApkUpdate({
                url: targetUrl,
                version: targetVersion,
                onProgress: (progress) => {
                  const statusMessage =
                    progress.percent !== null
                      ? `Downloading update (${progress.percent}%)…`
                      : 'Downloading update package…'
                  pushUpdateModalToWeb(
                    {
                      ...currentSnap,
                      state: 'DOWNLOADING',
                      progress,
                      statusMessage,
                    },
                    false
                  )
                },
              })

              const readySnap: UpdateUiSnapshot = {
                ...currentSnap,
                state: 'INSTALL_CONFIRMATION',
                progress: computeDownloadProgress(downloaded.sizeBytes, downloaded.sizeBytes),
                statusMessage: 'ExpenseTracker has downloaded the update package and verified it is ready to install.',
              }
              updateSnapshotRef.current = readySnap
              webViewRef.current?.injectJavaScript(
                `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('ready'); } true;`
              )

              if (appStateRef.current !== 'active') {
                void notifyUpdateReadyInBackground(readySnap.availableVersion || targetVersion || 'latest')
              } else {
                pushUpdateModalToWeb(readySnap, true)
              }
            } catch (err: any) {
              const failedSnap: UpdateUiSnapshot = {
                ...currentSnap,
                state: 'FAILED',
                statusMessage:
                  err?.message || 'Download could not finish. Check your internet connection or storage space and try again.',
              }
              pushUpdateModalToWeb(failedSnap, true)
              webViewRef.current?.injectJavaScript(
                `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('reset'); } true;`
              )
            }
          })()
          return
        }

        if (currentSnap?.channel === 'google_play') {
          try {
            const pendingSnap: UpdateUiSnapshot = {
              ...currentSnap,
              state: 'PENDING',
              progress: computeDownloadProgress(0, 0),
              statusMessage: 'Connecting to Google Play to start update…',
            }
            pushUpdateModalToWeb(pendingSnap, true)
            const res = flowType === 'immediate'
              ? await startNativeImmediateUpdate()
              : await startNativeFlexibleUpdate()
            if (res.status === 'DOWNLOADED') {
              pushUpdateModalToWeb({
                ...currentSnap,
                state: 'INSTALL_CONFIRMATION',
                progress: computeDownloadProgress(1, 1),
                statusMessage: 'ExpenseTracker has downloaded the latest version successfully.',
              }, true)
            } else if (res.status === 'CANCELED') {
              pushUpdateModalToWeb({
                ...currentSnap,
                state: 'UPDATE_AVAILABLE',
                statusMessage: 'Update cancelled. You can update whenever you are ready.',
              }, false)
            } else if (res.status === 'FAILED') {
              pushUpdateModalToWeb({
                ...currentSnap,
                state: 'FAILED',
                statusMessage: 'Google Play could not start the update. Check connectivity and storage.',
              }, true)
            }
          } catch (err: any) {
            pushUpdateModalToWeb({
              ...currentSnap,
              state: 'FAILED',
              statusMessage: err?.message || 'Unable to start Google Play update.',
            }, true)
          }
          return
        }
        await reconcileInAppUpdateState({ interactive: false, forceOpenModal: true })
        return
      }

      if (type === 'updates.install') {
        const currentSnap = updateSnapshotRef.current
        if (currentSnap?.channel === 'direct_apk') {
          const targetVersion = String(message.version || currentSnap.availableVersion || '').trim()
          try {
            const res = await installDirectApkUpdate(targetVersion)
            if (res.status === 'PERMISSION_REQUIRED') {
              pendingApkInstallVersionRef.current = targetVersion
              pushUpdateModalToWeb(
                {
                  ...currentSnap,
                  state: 'INSTALL_CONFIRMATION',
                  statusMessage:
                    'Allow "Install unknown apps" for ExpenseTracker in the Android settings screen, then return here to finish installing.',
                },
                true
              )
            } else {
              pendingApkInstallVersionRef.current = null
              pushUpdateModalToWeb(
                {
                  ...currentSnap,
                  state: 'INSTALL_CONFIRMATION',
                  statusMessage: 'Android installer opened. Confirm installation in the system prompt to complete the update.',
                },
                false
              )
            }
          } catch (err: any) {
            pushUpdateModalToWeb(
              {
                ...currentSnap,
                state: 'FAILED',
                statusMessage: err?.message || 'Could not launch the Android installer. Tap Try Again to re-download.',
              },
              true
            )
          }
          return
        }

        try {
          await completeNativeFlexibleUpdate()
        } catch (err: any) {
          showAppFeedback({
            variant: 'warning',
            title: 'Installation Not Ready',
            message: err?.message || 'Could not complete installation yet. Please try again.',
          })
        }
        return
      }

      if (type === 'updates.later') {
        const ver = String(message.version || updateSnapshotRef.current?.availableVersion || '')
        if (ver) {
          void markUpdateVersionAnnounced(ver)
        }
        return
      }

      if (type === 'updates.open_external') {
        // Explicit user-confirmed release page ONLY for non-Play sideloaded installations
        const targetUrl = String(message.storeUrl || latestReleaseRef.current?.storeUrl || '').trim()
        if (targetUrl && /^https:\/\//i.test(targetUrl)) {
          try {
            await Linking.openURL(targetUrl)
            webViewRef.current?.injectJavaScript(
              `if (window.__stitchUpdateDownloadState) { window.__stitchUpdateDownloadState('opened'); } true;`
            )
          } catch {
            showAppFeedback({
              variant: 'error',
              title: 'Could Not Open Release',
              message: `Please open the official release URL manually:\n${targetUrl}`,
            })
          }
        }
        return
      }

      if (type === 'settings.account.delete') {
        showAppConfirm({
          variant: 'danger',
          title: 'Delete Account',
          message: 'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently removed.',
          confirmLabel: 'Delete Permanently',
          cancelLabel: 'Cancel',
          onConfirm: () => {
            void deleteAccount().then((result) => {
              if (result && !result.ok) {
                showAppFeedback({ variant: 'error', title: 'Error', message: result.message })
              } else {
                setAuthRoute('signin')
                showAppToast('Account permanently deleted.', 'info', true)
              }
            }).catch(() => {
              showAppFeedback({
                variant: 'error',
                title: 'Error',
                message: 'Failed to delete account. Please try again.',
              })
            })
          },
        })
        return
      }
    } catch (error) {
      showAppFeedback({
        variant: 'error',
        title: 'Something went wrong',
        message: 'The requested action could not be completed.',
      })
      console.warn('Failed to handle Stitch message', error)
    }
  }

  const appBg = themeVars.tokens.bgCanvas

  useEffect(() => {
    if (Platform.OS !== 'web') {
      void SystemUI.setBackgroundColorAsync(appBg).catch(() => { })
    }
  }, [appBg])

  // Dismiss auth transition overlay immediately once authenticated dashboard has rendered (no artificial wait)
  useEffect(() => {
    if (!authTransition) return
    if (isAuthenticated && currentAccount && isWebViewLoadedRef.current) {
      setAuthTransition(null)
      return
    }
    // Safety fallback if sign-in gets cancelled or fails silently
    const guard = setTimeout(() => {
      setAuthTransition(null)
    }, 6000)
    return () => clearTimeout(guard)
  }, [authTransition, isAuthenticated, currentAccount, webLoadTick])

  // Hide native splash screen on the exact frame theme + session + first-launch state are ready
  useEffect(() => {
    if (!isReady || !firstLaunchChecked || splashHiddenRef.current) return
    splashHiddenRef.current = true
    void SplashScreen.hideAsync().catch(() => {})
  }, [firstLaunchChecked, isReady])

  // Content-shaped, theme-aware dashboard skeleton shell during initial boot or post-login bootstrap
  // (replaces isolated welcome/loading spinner card; respects Liquid Glass & Material themes)
  if (!isReady || !firstLaunchChecked || (isAuthenticated && !currentAccount)) {
    const isDarkBoot = effectiveColorScheme === 'dark'
    const skelColor = themeVars.tokens.surfaceContainer
    const cardBg = themeVars.tokens.surfaceCard
    const cardBorder = themeVars.tokens.outlineVariant
    const rm = resolvedAppearance.reducedMotion
    return (
      <View style={[styles.root, { backgroundColor: appBg }]}>
        <StatusBar style={isDarkBoot ? 'light' : 'dark'} animated={true} />
        <View style={{ paddingTop: Math.max(24, insets.top + 12), paddingHorizontal: 20, gap: 16 }}>
          {/* Hero skeleton */}
          <AnimatedSkeleton
            backgroundColor={skelColor}
            reducedMotion={rm}
            style={{ width: '100%', height: 196, borderRadius: 28, borderWidth: 1, borderColor: cardBorder }}
          />
          {/* Budget overview card skeleton */}
          <View style={{ backgroundColor: cardBg, borderRadius: 24, borderWidth: 1, borderColor: cardBorder, padding: 18, gap: 12 }}>
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ width: '38%', height: 12, borderRadius: 6 }} />
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ width: '62%', height: 32, borderRadius: 10 }} />
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ width: '100%', height: 10, borderRadius: 999 }} />
          </View>
          {/* Cash-flow 3-column summary skeleton */}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ flex: 1, height: 82, borderRadius: 18 }} />
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ flex: 1, height: 82, borderRadius: 18 }} />
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ flex: 1, height: 82, borderRadius: 18 }} />
          </View>
          {/* Recent activity rows skeleton */}
          <View style={{ gap: 10 }}>
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ width: '100%', height: 64, borderRadius: 18 }} />
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ width: '100%', height: 64, borderRadius: 18 }} />
            <AnimatedSkeleton backgroundColor={skelColor} reducedMotion={rm} style={{ width: '100%', height: 64, borderRadius: 18 }} />
          </View>
        </View>
      </View>
    )
  }

  const showNativeAuth =
    !isAuthenticated &&
    (authRoute === 'signin' || authRoute === 'signup' || authRoute === 'forgotPassword')

  const showFirstLaunchIntro = shouldPlayFirstLaunchIntro({
    hasCompletedStored: hasCompletedFirstLaunch,
    isAuthenticated,
  })

  return (
    <View style={{ flex: 1, backgroundColor: appBg }}>
      <StatusBar style={showNativeAuth ? (effectiveColorScheme === 'dark' ? 'light' : 'dark') : activeStatusBarStyle} animated={true} />
      {showNativeAuth ? (
        <NativeAuthScreen
          mode={authRoute as NativeAuthMode}
          onModeChange={(nextMode) => {
            navDirectionRef.current = nextMode === 'signin' ? 'back' : 'forward'
            setAuthRoute(nextMode)
          }}
          draft={authDraft}
          onDraftChange={(patch) => setAuthDraft((prev) => ({ ...prev, ...patch }))}
          tokens={themeVars.tokens}
          isGlass={resolvedAppearance.style === 'liquid-glass'}
          isDark={effectiveColorScheme === 'dark'}
          reducedMotion={resolvedAppearance.reducedMotion}
          safeAreaTop={insets.top}
          safeAreaBottom={insets.bottom}
          onSignIn={signInWithEmail}
          onSignUp={signUpWithEmail}
          onPasswordReset={requestPasswordReset}
          onGoogleSignIn={handleNativeGoogleSignIn}
          onOpenLegalRoute={(legalRoute) => {
            navDirectionRef.current = 'forward'
            setAuthStack((prev) => [...prev, legalRoute])
          }}
        />
      ) : (
      <SafeAreaView style={[styles.root, { backgroundColor: appBg }]} edges={['left', 'right', 'bottom']}>
        <AnimatedScreen style={[styles.webviewWrap, { backgroundColor: appBg }]}>
          <WebView
            ref={webViewRef}
            key={webViewKey}
            originWhitelist={['*']}
            source={webViewSource}
            injectedJavaScript={INJECTED_SWIPE_SCRIPT}
            javaScriptEnabled
            domStorageEnabled
            cacheEnabled={true}
            cacheMode="LOAD_CACHE_ELSE_NETWORK"
            onLoadStart={() => {
              isWebViewLoadedRef.current = false
              webModalOpenRef.current = false
              presentedSmsKeyRef.current = null
            }}
            onLoadEnd={() => {
              isWebViewLoadedRef.current = true
              if (activeSmsDetectionRef.current || authTransitionRef.current) {
                setWebLoadTick((n) => n + 1)
              }
              if (syncStatusRef.current && webViewRef.current) {
                webViewRef.current.injectJavaScript(
                  `if (window.__applyXpenseSyncStatus) { window.__applyXpenseSyncStatus(${JSON.stringify(syncStatusRef.current)}); } true;`
                )
              }
              if (queuedWebScriptRef.current && webViewRef.current) {
                const pending = queuedWebScriptRef.current
                queuedWebScriptRef.current = null
                webViewRef.current.injectJavaScript(`${pending} true;`)
              }
            }}
            onError={() => {
              // handled gracefully by WebView shell
            }}
            onRenderProcessGone={() => {
              isWebViewLoadedRef.current = false
              webViewRef.current?.reload?.()
            }}
            onContentProcessDidTerminate={() => {
              isWebViewLoadedRef.current = false
              webViewRef.current?.reload?.()
            }}
            onMessage={(event: any) => {
              void handleMessage(event.nativeEvent.data)
            }}
            setSupportMultipleWindows={false}
            style={[styles.webview, { backgroundColor: appBg }]}
            containerStyle={{ backgroundColor: appBg }}
            androidLayerType="hardware"
            androidHardwareAccelerationDisabled={false}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
            overScrollMode="content"
          />
        </AnimatedScreen>
      </SafeAreaView>
      )}

      {/* First-Launch Branded Logo Expansion Intro (plays strictly once on fresh install) */}
      <FirstLaunchIntroOverlay
        visible={showFirstLaunchIntro}
        safeAreaTop={insets.top}
        reducedMotion={resolvedAppearance.reducedMotion}
        theme={{
          bgCanvas: themeVars.tokens.bgCanvas,
          surfaceElevated: themeVars.tokens.surfaceElevated,
          primary: themeVars.tokens.primary,
          primaryContainer: themeVars.tokens.primaryContainer,
          onPrimaryContainer: themeVars.tokens.onPrimaryContainer,
          textPrimary: themeVars.tokens.textPrimary,
          textSecondary: themeVars.tokens.textSecondary,
          outlineVariant: themeVars.tokens.outlineVariant,
          isGlass: resolvedAppearance.style === 'liquid-glass',
          isDark: effectiveColorScheme === 'dark',
        }}
        onComplete={handleFirstLaunchIntroComplete}
      />

      {/* Budget Overrun Borrowing Flow Modal (Reanimated) */}
      {budgetOverrunPrompt && (
        <AnimatedModal
          visible={true}
          reducedMotion={resolvedAppearance.reducedMotion}
          onRequestClose={() => setBudgetOverrunPrompt(null)}
          cardStyle={[styles.modalCard, { backgroundColor: themeVars.tokens.surfaceElevated, borderColor: themeVars.tokens.borderSubtle, borderWidth: resolvedAppearance.style === 'liquid-glass' || themeVars.tokens.pureBlack ? 1 : 0 }]}
        >
          <Text style={[styles.modalTitle, { color: themeVars.tokens.textPrimary }]}>
            Budget Limit Exceeded
          </Text>
          <Text style={[styles.modalBody, { color: themeVars.tokens.textSecondary }]}>
            This expense brings your monthly spending to KSh {budgetOverrunPrompt.currentExpenses.toLocaleString()}, exceeding your monthly budget of KSh {budgetOverrunPrompt.monthlyBudget.toLocaleString()}.
          </Text>
          <Text style={[styles.modalPrompt, { color: themeVars.tokens.textPrimary }]}>
            Did you borrow funds to cover this expense?
          </Text>
          <View style={styles.modalBtnCol}>
            <AnimatedButton
              reducedMotion={resolvedAppearance.reducedMotion}
              style={[styles.modalBtn, { backgroundColor: '#0d9488' }]}
              onPress={() => {
                const amountToBorrow = budgetOverrunPrompt.amount
                setBudgetOverrunPrompt(null)
                navigate('createAgreement', {
                  mode: 'casual',
                  origin: 'casual',
                  modeLocked: 'true',
                  direction: 'borrowed',
                  principalAmount: String(amountToBorrow),
                  notes: 'Casual borrowing to cover budget limit overrun',
                })
              }}
            >
              <Text style={styles.modalBtnText}>Borrowed from Friend / Peer (Casual)</Text>
            </AnimatedButton>
            <AnimatedButton
              reducedMotion={resolvedAppearance.reducedMotion}
              style={[styles.modalBtn, { backgroundColor: themeVars.tokens.primary }]}
              onPress={() => {
                const amountToBorrow = budgetOverrunPrompt.amount
                setBudgetOverrunPrompt(null)
                navigate('createAgreement', {
                  mode: 'formal',
                  origin: 'formal',
                  modeLocked: 'true',
                  direction: 'borrowed',
                  principalAmount: String(amountToBorrow),
                  notes: 'Institutional borrowing to cover budget limit overrun',
                })
              }}
            >
              <Text style={[styles.modalBtnText, { color: themeVars.tokens.onPrimary }]}>Borrowed from Institution (Loan Agreement)</Text>
            </AnimatedButton>
            <AnimatedButton
              reducedMotion={resolvedAppearance.reducedMotion}
              style={[styles.modalBtn, styles.modalBtnCancel, { backgroundColor: themeVars.tokens.btnInCardBg, elevation: 2 }]}
              onPress={() => {
                setBudgetOverrunPrompt(null)
                setRouteStack(['transactions'])
              }}
            >
              <Text style={[styles.modalBtnCancelText, { color: themeVars.tokens.textSecondary }]}>
                No, Used Savings (Dismiss)
              </Text>
            </AnimatedButton>
          </View>
        </AnimatedModal>
      )}
      {/* Native Fallback Modal (Reanimated; used only when WebView is unavailable, e.g. splash or lock state) */}
      {nativeFallbackModal && (
        <AnimatedModal
          visible={true}
          reducedMotion={resolvedAppearance.reducedMotion}
          onRequestClose={() => setNativeFallbackModal(null)}
          cardStyle={[styles.modalCard, { backgroundColor: themeVars.tokens.surfaceElevated, borderColor: themeVars.tokens.borderSubtle, borderWidth: resolvedAppearance.style === 'liquid-glass' || themeVars.tokens.pureBlack ? 1 : 0, borderRadius: resolvedAppearance.style === 'material-expressive' ? 28 : 24 }]}
        >
          <Text style={[styles.modalTitle, { color: themeVars.tokens.textPrimary }]}>
            {nativeFallbackModal.title}
          </Text>
          <Text style={[styles.modalBody, { color: themeVars.tokens.textSecondary }]}>
            {nativeFallbackModal.message}
          </Text>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
            {nativeFallbackModal.cancelLabel ? (
              <AnimatedButton
                reducedMotion={resolvedAppearance.reducedMotion}
                style={{
                  paddingVertical: 11,
                  paddingHorizontal: 18,
                  borderRadius: 14,
                  backgroundColor: themeVars.tokens.btnInCardBg,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.12,
                  shadowRadius: 5,
                  elevation: 2,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                onPress={() => setNativeFallbackModal(null)}
              >
                <Text style={[styles.modalBtnCancelText, { color: themeVars.tokens.textSecondary }]}>
                  {nativeFallbackModal.cancelLabel}
                </Text>
              </AnimatedButton>
            ) : null}
            <AnimatedButton
              reducedMotion={resolvedAppearance.reducedMotion}
              style={{
                paddingVertical: 11,
                paddingHorizontal: 18,
                borderRadius: 14,
                backgroundColor: themeVars.tokens.primary,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.22,
                shadowRadius: 8,
                elevation: 4,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              onPress={() => {
                const cb = nativeFallbackModal.onConfirm
                setNativeFallbackModal(null)
                if (cb) cb()
              }}
            >
              <Text style={{ color: themeVars.tokens.onPrimary, fontWeight: '700', fontSize: 13 }}>
                {nativeFallbackModal.confirmLabel}
              </Text>
            </AnimatedButton>
          </View>
        </AnimatedModal>
      )}

      {/* Biometric Privacy Shield App Lock Overlay with Apple-style Face ID / Fingerprint Success Animation */}
      <BiometricUnlockOverlay
        visible={Boolean((isAppLocked || isFaceEnrollModalOpen) && isAuthenticated)}
        enrollmentOnly={isFaceEnrollModalOpen && !isAppLocked}
        accountId={faceAccountId}
        enrolledFaceTemplate={enrolledFaceTemplate}
        useCameraFaceUnlock={useCameraFaceUnlock}
        onAuthorizeFaceEnrollment={async () => {
          try {
            const [hw, enrolled] = await Promise.all([
              LocalAuthentication.hasHardwareAsync(),
              LocalAuthentication.isEnrolledAsync(),
            ])
            const level = await LocalAuthentication.getEnrolledLevelAsync().catch(() => 0)
            if (!hw && !enrolled && !level) return true
            const res = await LocalAuthentication.authenticateAsync({
              promptMessage: 'Confirm identity to enroll Face Recognition',
              disableDeviceFallback: false,
              cancelLabel: 'Cancel',
            })
            return Boolean(res.success)
          } catch {
            return false
          }
        }}
        onFaceEnrollmentSaved={async (tpl) => {
          await saveEnrolledFaceTemplate(tpl)
          setEnrolledFaceTemplate(tpl)
        }}
        onFaceVerifiedSuccess={() => {
          void hapticSuccess()
          setBiometricUnlockStatus('success')
          if (unlockDismissTimerRef.current) clearTimeout(unlockDismissTimerRef.current)
          unlockDismissTimerRef.current = setTimeout(() => {
            setIsAppLocked(false)
            setIsFaceEnrollModalOpen(false)
            setBiometricUnlockStatus('idle')
            unlockDismissTimerRef.current = null
          }, resolvedAppearance.reducedMotion ? 240 : 760)
        }}
        onCancelEnrollmentOnly={() => setIsFaceEnrollModalOpen(false)}
        status={biometricUnlockStatus}
        activeMode={activeBiometricMode}
        preferredMethod={preferredBiometricMethod}
        onSelectMethod={(method) => {
          void LocalAuthentication.cancelAuthenticate().catch(() => {})
          isAuthenticatingRef.current = false
          setBiometricUnlockStatus('idle')
          void handleSelectBiometricMethod(method).then(() => {
            if (method === 'fingerprint' || method === 'face') void authenticateWithBiometrics(method)
          })
        }}
        onPressUnlock={() => void authenticateWithBiometrics(preferredBiometricMethod)}
        tokens={themeVars.tokens}
        isDark={effectiveColorScheme === 'dark'}
        isGlass={resolvedAppearance.style === 'liquid-glass'}
        reducedMotion={resolvedAppearance.reducedMotion}
        backgroundColor={appBg}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  webviewWrap: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  webview: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  modalCardDark: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  modalTextDark: {
    color: '#f8fafc',
  },
  modalBody: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 12,
  },
  modalBodyDark: {
    color: '#94a3b8',
  },
  modalPrompt: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 16,
  },
  modalInfoCard: {
    backgroundColor: '#f1f5f9',
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  modalInfoCardDark: {
    backgroundColor: '#0f172a',
    borderColor: '#334155',
    borderWidth: 1,
  },
  modalInfoAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 4,
  },
  modalInfoSub: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  modalBtnCol: {
    gap: 9,
  },
  modalBtn: {
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  modalBtnCancel: {
    backgroundColor: '#f1f5f9',
    marginTop: 4,
  },
  modalBtnCancelDark: {
    backgroundColor: '#334155',
  },
  modalBtnCancelText: {
    color: '#475569',
    fontSize: 13,
    fontWeight: '600',
  },
  // App Lock Screen Styles
  lockContainer: {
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
  lockContent: {
    width: '100%',
    maxWidth: 384,
    alignItems: 'center',
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 26,
    paddingVertical: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
  lockBadgePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 16,
  },
  lockBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  lockIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: '#e0e7ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  lockIconCircleDark: {
    backgroundColor: '#312e81',
  },
  lockEmoji: {
    fontSize: 34,
  },
  lockTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  lockSubtitle: {
    fontSize: 13.5,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 26,
    paddingHorizontal: 6,
  },
  lockPrimaryBtn: {
    width: '100%',
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: '#4f46e5',
    paddingVertical: 15,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 4,
  },
  lockPrimaryBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  lockHintBox: {
    width: '100%',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockHint: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 17,
  },

  // Dropdown Modal Styles
  dropdownCard: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 24,
    backgroundColor: '#ffffff',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  dropdownCardDark: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
  },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  dropdownHeaderDark: {
    borderBottomColor: '#334155',
  },
  dropdownCloseText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
    padding: 4,
  },
  dropdownList: {
    gap: 10,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  dropdownItemDark: {
    borderColor: '#334155',
    backgroundColor: '#0f172a',
  },
  dropdownItemSelected: {
    borderColor: '#0d9488',
    backgroundColor: '#f0fdfa',
  },
  dropdownItemSelectedDark: {
    borderColor: '#0d9488',
    backgroundColor: '#134e4a',
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dropdownItemIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  dropdownItemIconWrapActive: {
    backgroundColor: '#ccfbf1',
  },
  dropdownItemEmoji: {
    fontSize: 18,
  },
  dropdownItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  dropdownItemDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  dropdownCheckmark: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0d9488',
    marginLeft: 8,
  },
  authSplashRoot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  authTransitionOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  authSplashCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 32,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.22)',
    maxWidth: 320,
    width: '100%',
  },
  authSplashCardDark: {
    backgroundColor: 'rgba(15,23,42,0.88)',
    borderColor: 'rgba(148,163,184,0.18)',
  },
  authSplashLogo: {
    width: 64,
    height: 64,
    borderRadius: 16,
    marginBottom: 14,
  },
  authSplashTitle: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  authSplashStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  authSplashSub: {
    fontSize: 13,
    fontWeight: '500',
  },
})
