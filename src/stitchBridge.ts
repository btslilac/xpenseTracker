import type { Account } from './types'
import { getRouteConfig, type LendingPayloadContext } from './bridge/routeConfig'
import { inject } from './bridge/inject'
import { DEFAULT_COMIC_AVATAR } from './lib/avatars'

export type { StitchRoute } from './bridge/routes'
import type { StitchRoute } from './bridge/routes'

const AVATAR_ROUTES = new Set<StitchRoute>([
  'dashboard',
  'analytics',
  'transactions',
  'addExpense',
  'profile',
])

function resolveAvatarUrl(route: StitchRoute, account?: Account) {
  if (!AVATAR_ROUTES.has(route)) {
    return ''
  }
  const avatarUrl = String(account?.settings.avatarDataUrl || '').trim()
  if (!avatarUrl) {
    return DEFAULT_COMIC_AVATAR
  }

  // Large inline avatars can make WebView HTML updates unstable on Android.
  if (avatarUrl.startsWith('data:') && avatarUrl.length > 250_000) {
    return DEFAULT_COMIC_AVATAR
  }

  return avatarUrl
}

export function buildStitchRoutePayload(
  route: StitchRoute,
  account?: Account,
  params?: Record<string, string>,
  lending?: LendingPayloadContext
) {
  const config = getRouteConfig(route)
  const routePayload = config.payload ? config.payload(account, params, lending) : {}
  return {
    fullName: account?.settings.fullName ?? '',
    email: account?.settings.email ?? '',
    avatarUrl: resolveAvatarUrl(route, account),
    helpTooltipsDisabled: Boolean(account?.settings.compliance?.helpTooltipsDisabled),
    routeParams: params ?? {},
    ...(routePayload ?? {}),
  }
}

export function buildStitchHtml(
  route: StitchRoute,
  account?: Account,
  params?: Record<string, string>,
  lending?: LendingPayloadContext
) {
  const config = getRouteConfig(route)
  const payload = buildStitchRoutePayload(route, account, params, lending)
  return inject(
    config.html,
    config.script(),
    payload,
    route,
  )
}
