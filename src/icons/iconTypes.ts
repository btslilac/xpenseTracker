import type { TablerIconName } from './tablerSvgData'

export type IconKind = 'expense' | 'income' | 'operation'

export type IconGroupId =
  | 'housing'
  | 'food'
  | 'transport'
  | 'bills'
  | 'health'
  | 'education'
  | 'lifestyle'
  | 'family'
  | 'finance'
  | 'income'
  | 'operations'
  | 'other'

export type IconSizeToken = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'hero'

export const ICON_SIZE_MAP: Record<IconSizeToken, number> = {
  xs: 14,
  sm: 18,
  md: 20,
  lg: 24,
  xl: 28,
  hero: 36,
}

export type IconGroupMeta = {
  id: IconGroupId
  label: string
  kind: IconKind | 'all'
}

export type TablerIconEntry = {
  /** Stable semantic identifier persisted in database (e.g. 'expense.food.groceries') */
  id: string
  /** Verified @tabler/icons-react-native export name */
  tablerName: TablerIconName
  /** Human-readable category/icon label */
  label: string
  /** Picker & catalogue group */
  group: IconGroupId
  /** Expense, income, or internal financial operation */
  kind: IconKind
  /** Search keywords for picker discovery and legacy name matching */
  keywords: string[]
  /** Suggested semantic accent color (overridden by user/theme when configured) */
  defaultColor: string
}
