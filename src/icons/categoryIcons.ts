import type { TransactionType } from '../types'
import { ICON_BY_ID, ICON_BY_TABLER_NAME, ICON_REGISTRY } from './iconRegistry'
import { TABLER_SVG_PATHS, type TablerIconName } from './tablerSvgData'
import type { TablerIconEntry } from './iconTypes'

/**
 * Backward-compatible mapping from legacy Material Symbol names stored in existing
 * Supabase `categories.icon` rows to stable semantic Tabler icon identifiers.
 * Preserves all historical categories and transactions without mutating DB rows.
 */
export const LEGACY_ICON_TO_SEMANTIC: Record<string, string> = {
  restaurant: 'expense.food.restaurants',
  fastfood: 'expense.food.fastfood',
  local_cafe: 'expense.food.coffee',
  shopping_cart: 'expense.food.groceries',
  directions_car: 'expense.transport.taxi',
  directions_bus: 'expense.transport.public',
  local_gas_station: 'expense.transport.fuel',
  flight: 'expense.lifestyle.travel',
  shopping_bag: 'expense.lifestyle.shopping',
  checkroom: 'expense.lifestyle.clothing',
  receipt_long: 'expense.bills.other',
  bolt: 'expense.bills.electricity',
  water_drop: 'expense.bills.water',
  wifi: 'expense.bills.internet',
  local_hospital: 'expense.health.hospital',
  medical_services: 'expense.health.doctor',
  fitness_center: 'expense.health.fitness',
  movie: 'expense.lifestyle.movies',
  stadia_controller: 'expense.lifestyle.gaming',
  sports_esports: 'expense.lifestyle.gaming',
  music_note: 'expense.lifestyle.music',
  home: 'expense.housing.rent',
  school: 'expense.education.school',
  menu_book: 'expense.education.books',
  pets: 'expense.family.pets',
  card_giftcard: 'expense.family.gifts',
  volunteer_activism: 'expense.family.charity',
  payments: 'income.employment.salary',
  account_balance_wallet: 'income.employment.salary',
  work: 'income.business.freelance',
  savings: 'expense.finance.savings',
  trending_up: 'income.investments.dividends',
  account_balance: 'expense.housing.mortgage',
  credit_card: 'expense.finance.creditcard',
  swap_horiz: 'operation.transfer.internal',
  category: 'expense.other.misc',
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function getFallbackIconEntry(type?: TransactionType): TablerIconEntry {
  const id = type === 'income' ? 'income.other.other' : 'expense.other.misc'
  return ICON_BY_ID.get(id) ?? ICON_REGISTRY[ICON_REGISTRY.length - 1]
}

/**
 * Resolves any stored icon value (new semantic ID, Tabler component name, or legacy
 * Material Symbol name) plus optional category name/type to a guaranteed TablerIconEntry.
 */
export function resolveCategoryIconEntry(
  rawIcon?: string | null,
  categoryName?: string | null,
  type?: TransactionType,
): TablerIconEntry {
  const iconStr = String(rawIcon || '').trim()

  // 1. Exact semantic ID match (e.g. 'expense.food.groceries')
  if (iconStr) {
    const byId = ICON_BY_ID.get(iconStr)
    if (byId) return byId

    // 2. Direct Tabler component name match (e.g. 'IconShoppingCart')
    const byTabler = ICON_BY_TABLER_NAME.get(iconStr)
    if (byTabler) return byTabler

    // 3. Legacy Material Symbol mapping (e.g. 'restaurant' -> 'expense.food.restaurants')
    const legacyMappedId = LEGACY_ICON_TO_SEMANTIC[iconStr.toLowerCase()]
    if (legacyMappedId) {
      const legacyEntry = ICON_BY_ID.get(legacyMappedId)
      if (legacyEntry) return legacyEntry
    }
  }

  // 4. Keyword match on category name (preferring matching expense/income kind)
  const normName = normalizeText(categoryName || '')
  if (normName) {
    const preferredKind = type === 'income' ? 'income' : 'expense'
    const exactKindMatch = ICON_REGISTRY.find(
      (entry) =>
        entry.kind === preferredKind &&
        entry.keywords.some((kw) => normName.includes(kw)),
    )
    if (exactKindMatch) return exactKindMatch

    const anyMatch = ICON_REGISTRY.find((entry) =>
      entry.keywords.some((kw) => normName.includes(kw)),
    )
    if (anyMatch) return anyMatch
  }

  // 5. Safe fallback
  return getFallbackIconEntry(type)
}

export function getTablerSvgInner(tablerName: TablerIconName): string {
  return TABLER_SVG_PATHS[tablerName] ?? TABLER_SVG_PATHS.IconCategory
}

/**
 * Renders a crisp, theme-aware inline Tabler SVG string for WebView screens.
 * Uses `currentColor` and consistent 1.85 stroke width; works 100% offline.
 */
export function renderTablerSvgHtml(
  iconOrId?: string | null,
  sizePx = 20,
  extraClass = '',
  categoryName?: string | null,
  type?: TransactionType,
): string {
  const entry = resolveCategoryIconEntry(iconOrId, categoryName, type)
  const inner = getTablerSvgInner(entry.tablerName)
  const cls = extraClass ? ` class="xp-tabler-icon ${extraClass}"` : ' class="xp-tabler-icon"'
  return `<svg${cls} xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`
}
