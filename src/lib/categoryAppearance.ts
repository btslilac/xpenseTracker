import type { Category } from '../types'
import { renderTablerSvgHtml, resolveCategoryIconEntry } from '../icons/categoryIcons'

type CategoryAppearanceInput = Partial<Pick<Category, 'name' | 'icon' | 'color' | 'type'>>

function normalizeHexColor(value: string) {
  const trimmed = value.trim()
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) {
    return trimmed.toUpperCase()
  }

  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`.toUpperCase()
  }

  return ''
}

function withAlpha(color: string, alpha = '22') {
  const hex = normalizeHexColor(color)
  return hex ? `${hex}${alpha}` : '#E2E8F022'
}

export function getCategoryAppearance(input: CategoryAppearanceInput = {}) {
  const entry = resolveCategoryIconEntry(input.icon, input.name, input.type)
  const color = normalizeHexColor(input.color ?? '') || entry.defaultColor

  return {
    icon: entry.id,
    tablerName: entry.tablerName,
    iconSvg: renderTablerSvgHtml(entry.id, 20),
    color,
    foreground: color,
    background: withAlpha(color),
  }
}
