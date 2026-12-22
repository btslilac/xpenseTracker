export type TransactionType = 'expense' | 'income'

export type ReminderFrequency = 'daily' | 'weekly' | 'important_only'

export type NotificationSettings = {
  billReminders: boolean
  weeklyDigest: boolean
  unusualSpendAlerts: boolean
  loanReminders?: boolean
  monthlySummary?: boolean
  reminderFrequency?: ReminderFrequency
  quietHoursEnabled?: boolean
  quietHoursStart?: string // HH:MM (24h, e.g. '22:00')
  quietHoursEnd?: string   // HH:MM (24h, e.g. '07:00')
  snoozedUntil?: string    // ISO timestamp
}

export type VisualStyle = 'liquid-glass' | 'material-expressive' | 'material'
export type ResolvedVisualStyle = 'liquid-glass' | 'material-expressive'
export type ColorSchemePreference = 'system' | 'light' | 'dark'
export type ColorThemeId = 'wallpaper' | 'concept' | 'violet' | 'coral'

export type AppearanceSettings = {
  style: VisualStyle
  colorScheme: ColorSchemePreference
  pureBlack?: boolean
  colorTheme?: ColorThemeId
  reducedMotion?: boolean
  updatedAt?: string
}

export type NativeDynamicMonetColors = {
  accent1_100: string
  accent1_200: string
  accent1_500: string
  accent1_600: string
  accent1_700: string
  accent1_800: string
  accent1_900: string
  accent2_100: string
  accent2_200: string
  accent2_500: string
  accent2_600: string
  accent2_700: string
  accent2_900: string
  accent3_100: string
  accent3_200: string
  accent3_600: string
  accent3_700: string
  accent3_900: string
  neutral1_10: string
  neutral1_50: string
  neutral1_100: string
  neutral1_800: string
  neutral1_900: string
  neutral1_1000: string
  neutral2_100: string
  neutral2_200: string
  neutral2_400: string
  neutral2_500: string
  neutral2_700: string
  neutral2_800: string
  neutral2_900: string
}

export type DynamicColorPayload = {
  supported: boolean
  sdkInt?: number
  reason?: string
  colors?: NativeDynamicMonetColors
}

export type SyncMetadata = {
  isOnline: boolean
  pendingCount: number
  lastSyncedAt?: string
  isRefreshing?: boolean
  isSyncing?: boolean
  lastRefreshError?: string
}

export type LendingSettings = {
  enabled: boolean
  hideSettledLoans?: boolean
}

export type AgeBracket = 'adult_18_plus' | 'under_18'
export type GuardianConsentStatus = 'not_required' | 'pending' | 'verified' | 'revoked'

export type UserConsentMetadata = {
  ageBracket?: AgeBracket
  isMinor?: boolean
  guardianConsentStatus?: GuardianConsentStatus
  guardianName?: string
  guardianEmail?: string
  guardianConsentToken?: string
  termsVersion?: string
  privacyVersion?: string
  smsDisclosureVersion?: string
  termsAcceptedAt?: string
  privacyAcceptedAt?: string
  smsConsentGrantedAt?: string | null
  smsConsentWithdrawnAt?: string | null
  helpTooltipsDisabled?: boolean
}

export type AuthErrorType =
  | 'invalid_credentials'
  | 'email_not_confirmed'
  | 'rate_limited'
  | 'network'
  | 'validation'
  | 'guardian_consent_required'
  | 'unknown'

export type AuthResult = {
  ok: boolean
  message: string
  errorType?: AuthErrorType
  retryAfterSeconds?: number
  requiresEmailVerification?: boolean
  requiresGuardianConsent?: boolean
}

export type SignUpInput = {
  fullName: string
  email: string
  password: string
  ageBracket: AgeBracket
  guardianName?: string
  guardianEmail?: string
  acceptedLegal: boolean
}

export type PrivacyRequestType =
  | 'access_export'
  | 'rectification'
  | 'restriction'
  | 'deletion'
  | 'guardian_verification'

export type Category = {
  id: string
  name: string
  icon: string
  color: string
  type: TransactionType
  order: number
}

export type Transaction = {
  id: string
  amount: number
  categoryId: string
  note: string
  date: string
  type: TransactionType
  paymentMethod: string
  recurring: boolean
}

export type WeekStartDay = 'monday' | 'sunday'
export type DefaultPaymentMethod = 'MPESA' | 'Cash' | 'Bank' | 'Card'

export type EmergencyContact = {
  name?: string
  phone?: string
  relationship?: string
}

export type BudgetExpenseClass = 'fixed' | 'flexible'

export type CategoryBudget = {
  categoryId: string
  amount: number
  expenseClass?: BudgetExpenseClass
  rollover?: boolean
}

export type BiometricMethod = 'auto' | 'face' | 'fingerprint'

export type UserSettings = {
  fullName: string
  email: string
  avatarDataUrl?: string
  currency: string
  weekStartDay?: WeekStartDay
  defaultPaymentMethod?: DefaultPaymentMethod
  mpesaNumber?: string
  emergencyContact?: EmergencyContact
  monthlyBudget: number
  budgetConfigured?: boolean
  budgetAlertThresholds?: number[]
  budgetCycleStartDay?: number
  budgetRolloverEnabled?: boolean
  monthlyIncomeGoal: number
  savingsGoal: number
  phoneNumber?: string
  dob?: string
  notifications: NotificationSettings
  categoryBudgets?: CategoryBudget[]
  appearance?: AppearanceSettings
  lending?: LendingSettings
  smsTransactionDetection?: boolean
  biometricLock?: boolean
  biometricMethod?: BiometricMethod
  compliance?: UserConsentMetadata
}

export type Account = {
  id: string
  createdAt: string
  settings: UserSettings
  categories: Category[]
  transactions: Transaction[]
}

export type UserDocument = {
  createdAt: string
  settings: UserSettings
}

export type CategoryDraft = Pick<Category, 'name' | 'icon' | 'color' | 'type'>

export type TransactionDraft = Omit<Transaction, 'id'>

export type RouteName = 'dashboard' | 'transactions' | 'analytics' | 'categories' | 'settings' | 'add'

// ---------------------------------------------------------------------------
// Lending & Borrowing Types
// ---------------------------------------------------------------------------

export type LoanDirection = 'lent' | 'borrowed'
export type AgreementCategory = 'casual' | 'formal'
export type CasualRelationship = 'Family' | 'Friend' | 'Co-worker' | 'Business Partner' | 'Other'
export type InterestType = 'none' | 'fixed' | 'simple'
export type RepaymentFrequency = 'one_time' | 'weekly' | 'biweekly' | 'monthly' | 'custom'
export type PenaltyType = 'none' | 'fixed' | 'percentage' | 'daily'
export type LoanStatus =
  | 'active'
  | 'due_soon'
  | 'partially_repaid'
  | 'overdue'
  | 'settled'
  | 'cancelled'
  | 'written_off'

export type PenaltyAuditAction = 'applied' | 'modified' | 'waived' | 'ignored' | 'rollover_applied'
export type RolloverExtension = '1_week' | '1_month'
export type PenaltyChargeMode = 'fixed' | 'percentage'
export type PenaltyPercentageBase = 'principal' | 'full_amount'

export type LoanRolloverRecord = {
  id: string
  /** Effective date shown on customer-facing statements (YYYY-MM-DD, may be backdated) */
  effectiveDate: string
  /** Active due date immediately prior to this rollover (YYYY-MM-DD) */
  previousDueDate?: string
  /** New active due date after pushing +1 week or +1 month (YYYY-MM-DD) */
  newDueDate: string
  /** Original contractual due date (never altered) (YYYY-MM-DD) */
  originalDueDate?: string
  extension: RolloverExtension
  daysInput: number
  chargeMode: PenaltyChargeMode
  percentageBase?: PenaltyPercentageBase
  rateOrFee: number
  calculatedPenalty: number
  calculationSummary: string
  reason?: string
  /** Internal audit fields — excluded from customer-facing statements & PDFs */
  recordedAt: string
  isBackdated: boolean
  authorizedBy: string
}

export type PenaltyAuditEntry = {
  id: string
  agreementId: string
  agreementVersion: number
  originalDueDate?: string
  graceDays: number
  penaltyCommencementDate?: string
  eligibleBalance: number
  calculationDate: string
  /** Customer-facing effective date (YYYY-MM-DD); may be backdated */
  effectiveDate?: string
  /** Internal wall-clock timestamp when user entered this penalty (never shown on statements/PDFs) */
  recordedAt?: string
  isBackdated?: boolean
  chargeMode?: PenaltyChargeMode
  percentageBase?: PenaltyPercentageBase
  rateOrFee?: number
  daysInput?: number
  rolloverExtension?: RolloverExtension
  newDueDate?: string
  previousAmount: number
  appliedAmount: number
  action: PenaltyAuditAction
  reason?: string
  authorizedBy: string
  policyVersion: number
  createdAt: string
}

export type LoanRenewalRecord = {
  version: number
  renewedAt: string
  effectiveDate: string
  previousDueDate?: string
  newDueDate: string
  originalDueDate?: string
  previousPrincipal: number
  remainingPrincipalAtRenewal: number
  remainingInterestAtRenewal: number
  accruedPenaltyAtRenewal: number
  waivedPenaltyAmount: number
  waiverReason?: string
  additionalInterestAmount: number
  revisedFrequency: RepaymentFrequency
  notes?: string
  confirmationMode: 'single_party_record'
  authorizedBy: string
  policyVersion: number
}

export type LoanAgreement = {
  id: string
  userId: string
  agreementReference: string
  direction: LoanDirection
  agreementCategory?: AgreementCategory
  relationship?: CasualRelationship
  counterpartyName: string
  counterpartyPhone?: string
  counterpartyEmail?: string
  principalAmount: number
  currencyCode: string
  agreementDate: string
  originalDueDate?: string
  dueDate?: string
  repaymentFrequency: RepaymentFrequency
  interestType: InterestType
  agreedInterestAmount: number
  interestRate?: number
  interestCalculationPeriod?: string
  penaltyType?: PenaltyType
  penaltyRate?: number
  penaltyAmount?: number
  penaltyGraceDays?: number
  rolloverEnabled?: boolean
  renewalEnabled?: boolean
  policyVersion?: number
  agreementVersion?: number
  rolloverHistory?: LoanRolloverRecord[]
  renewalHistory?: LoanRenewalRecord[]
  penaltyAuditLog?: PenaltyAuditEntry[]
  penaltyDismissedAt?: string
  penaltyDismissedAmount?: number
  notes?: string
  status: LoanStatus
  createdAt: string
  updatedAt: string
  archivedAt?: string
}

export type LoanAgreementDraft = Omit<LoanAgreement, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status' | 'agreementReference'> & {
  agreementReference?: string
  status?: LoanStatus
}

export type LoanPayment = {
  id: string
  userId: string
  agreementId: string
  idempotencyKey: string
  amount: number
  penaltyComponent: number
  interestComponent: number
  principalComponent: number
  paymentDate: string
  paymentMethod: string
  referenceNumber?: string
  notes?: string
  createdAt: string
  createdBy?: string
}

export type LoanPaymentDraft = Omit<LoanPayment, 'id' | 'userId' | 'createdAt' | 'penaltyComponent'> & {
  penaltyComponent?: number
}

export type LoanActivity = {
  id: string
  userId: string
  agreementId: string
  eventType: string
  description: string
  previousValues?: Record<string, unknown>
  newValues?: Record<string, unknown>
  actorId?: string
  createdAt: string
}

export type LendingProfile = {
  id: string
  userId: string
  profileType: 'individual' | 'company'
  companyName?: string
  ownerName?: string
  mobileNumber?: string
  emailAddress?: string
  officeAddress?: string
  businessIdentifier?: string
  logoPath?: string
  defaultGracePeriodDays?: number
  rolloverEnabled?: boolean
  renewalEnabled?: boolean
  policyVersion?: number
  createdAt: string
  updatedAt: string
}

// ---------------------------------------------------------------------------
// In-App Updates Types
// ---------------------------------------------------------------------------

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'update_available'
  | 'downloading'
  | 'download_complete'
  | 'ready_to_restart'
  | 'update_required'
  | 'offline'
  | 'failed'
  | 'unsupported_native'

export type AppReleaseMetadata = {
  version: string
  releaseTitle: string
  releaseNotes: string
  publishedAt: string
  updateType: 'ota' | 'native'
  isMandatory: boolean
  minNativeVersion?: string
  storeUrl?: string
}
