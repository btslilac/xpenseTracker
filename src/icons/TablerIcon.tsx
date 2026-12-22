import React from 'react'
import Svg, { Path } from 'react-native-svg'
import type { TransactionType } from '../types'
import { resolveCategoryIconEntry } from './categoryIcons'
import { TABLER_SVG_PATHS, type TablerIconName } from './tablerSvgData'
import { ICON_SIZE_MAP, type IconSizeToken } from './iconTypes'

const PARSED_PATH_CACHE = new Map<TablerIconName, string[]>()

function getTablerPaths(name: TablerIconName): string[] {
  const cached = PARSED_PATH_CACHE.get(name)
  if (cached) return cached

  const raw = TABLER_SVG_PATHS[name] ?? TABLER_SVG_PATHS.IconCategory
  const paths: string[] = []
  const regex = /<path\s+d="([^"]+)"\s*\/>/g
  let match: RegExpExecArray | null = regex.exec(raw)
  while (match) {
    paths.push(match[1])
    match = regex.exec(raw)
  }
  PARSED_PATH_CACHE.set(name, paths)
  return paths
}

export type TablerIconProps = {
  /** Semantic icon ID (e.g. 'expense.food.groceries'), Tabler name, or legacy Material icon name */
  icon?: string | null
  categoryName?: string | null
  type?: TransactionType
  size?: IconSizeToken | number
  color?: string
  strokeWidth?: number
  accessibilityLabel?: string
}

/**
 * Renders official Tabler v3.57.0 outline icons via `react-native-svg` directly
 * from our curated `TABLER_SVG_PATHS` registry without importing the 6,900-module
 * `@tabler/icons-react-native` root barrel (preventing Windows Metro EMFILE crashes).
 */
export function TablerIcon({
  icon,
  categoryName,
  type,
  size = 'md',
  color = 'currentColor',
  strokeWidth = 1.85,
  accessibilityLabel,
}: TablerIconProps) {
  const entry = resolveCategoryIconEntry(icon, categoryName, type)
  const numericSize = typeof size === 'number' ? size : ICON_SIZE_MAP[size]
  const pathList = getTablerPaths(entry.tablerName)

  return (
    <Svg
      width={numericSize}
      height={numericSize}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityLabel={accessibilityLabel ?? entry.label}
    >
      {pathList.map((d, idx) => (
        <Path key={idx} d={d} />
      ))}
    </Svg>
  )
}
