import AsyncStorage from '@react-native-async-storage/async-storage'
import NetInfo from '@react-native-community/netinfo'
import { supabase } from './supabase'

export type SyncAction = {
  table: string
  action: 'insert' | 'update' | 'delete'
  payload: any
  matchKey?: string
  matchValue?: string
  attempts?: number
}

type SyncListener = (info: {
  userId: string
  pendingCount: number
  isSyncing: boolean
  lastSyncedAt?: string
}) => void
const syncListeners = new Set<SyncListener>()

/**
 * Optional schema-evolution columns that may lag on an unmigrated Supabase instance.
 * Only these non-financial metadata columns may be stripped on 42703/PGRST204 retry
 * so core amounts/directions/dates are never silently dropped.
 */
const OPTIONAL_SCHEMA_COLUMNS: Record<string, Set<string>> = {
  loan_agreements: new Set([
    'agreement_category',
    'relationship',
    'penalty_amount',
    'penalty_type',
    'penalty_rate',
    'penalty_grace_days',
    'original_due_date',
    'rollover_enabled',
    'renewal_enabled',
    'policy_version',
    'agreement_version',
    'rollover_history',
    'renewal_history',
    'penalty_audit_log',
    'penalty_dismissed_at',
    'penalty_dismissed_amount',
  ]),
  loan_payments: new Set(['penalty_component']),
  lending_profiles: new Set([
    'default_grace_period_days',
    'rollover_enabled',
    'renewal_enabled',
    'policy_version',
  ]),
}

function extractMissingColumn(table: string, error: unknown): string | null {
  const errObj = error as { code?: string; message?: string } | null
  if (!errObj) return null
  const code = String(errObj.code || '')
  const msg = String(errObj.message || '')
  if (code !== '42703' && code !== 'PGRST204' && !/column .* does not exist|Could not find the .* column/i.test(msg)) {
    return null
  }

  const protectedCols = new Set(['id', 'user_id'])

  // Postgres: column loan_agreements.agreement_category does not exist
  const pgMatch = msg.match(/column\s+(?:[a-z0-9_]+\.)?([a-z0-9_]+)\s+does not exist/i)
  if (pgMatch?.[1]) {
    const col = pgMatch[1].toLowerCase()
    if (!protectedCols.has(col) && (OPTIONAL_SCHEMA_COLUMNS[table]?.has(col) || col !== 'amount')) return col
  }

  // PostgREST schema cache: Could not find the 'agreement_category' column of 'loan_agreements'
  const pgrstMatch = msg.match(/Could not find the ['"]([a-z0-9_]+)['"] column/i)
  if (pgrstMatch?.[1]) {
    const col = pgrstMatch[1].toLowerCase()
    if (!protectedCols.has(col) && (OPTIONAL_SCHEMA_COLUMNS[table]?.has(col) || col !== 'amount')) return col
  }

  return null
}

function isNonRetryableDbError(error: unknown): boolean {
  const errObj = error as { code?: string; message?: string } | null
  if (!errObj) return false
  const code = String(errObj.code || '')
  // 23503 = FK parent deleted, 42P01/PGRST205 = table missing, 22P02 = bad type syntax, 42501 = RLS denied
  return (
    code === '23503' ||
    code === '42P01' ||
    code === 'PGRST205' ||
    code === '22P02' ||
    code === '42501'
  )
}

async function executeSyncAction(userId: string, item: SyncAction): Promise<void> {
  if (!supabase) throw new Error('Supabase not configured')

  let payload = item.payload && typeof item.payload === 'object' ? { ...item.payload } : item.payload
  const maxRetries = 18

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    let error: any = null

    if (item.action === 'insert') {
      const res = await supabase.from(item.table).insert(payload)
      error = res.error
      // Idempotent recovery: if row already exists (23505), upsert by id so it clears cleanly
      if (error && String(error.code) === '23505' && payload && typeof payload === 'object' && 'id' in payload) {
        const upRes = await supabase.from(item.table).upsert(payload, { onConflict: 'id' })
        error = upRes.error
      }
    } else if (item.action === 'update' && item.matchKey) {
      if (payload && typeof payload === 'object' && Object.keys(payload).length === 0) {
        return
      }
      let query = supabase.from(item.table).update(payload).eq(item.matchKey, item.matchValue)
      if (item.table !== 'users') query = query.eq('user_id', userId)
      const res = await query
      error = res.error
    } else if (item.action === 'delete' && item.matchKey) {
      let query = supabase.from(item.table).delete().eq(item.matchKey, item.matchValue)
      if (item.table !== 'users') query = query.eq('user_id', userId)
      const res = await query
      error = res.error
    }

    if (!error) return

    const missingCol = extractMissingColumn(item.table, error)
    if (missingCol && payload && typeof payload === 'object' && missingCol in payload) {
      console.warn(`[Sync] Retrying ${item.action} on ${item.table} without unmigrated column '${missingCol}'`)
      delete payload[missingCol]
      continue
    }

    if (isNonRetryableDbError(error)) {
      console.warn(`[Sync] Dropping non-retryable mutation (${error?.code}) on ${item.table}`)
      return
    }

    throw error
  }
}

export function subscribeSyncStatus(listener: SyncListener) {
  syncListeners.add(listener)
  return () => {
    syncListeners.delete(listener)
  }
}

async function emitSyncStatus(userId: string, pendingCount: number, lastSyncedAt?: string, syncing = false) {
  for (const listener of syncListeners) {
    try {
      listener({ userId, pendingCount, isSyncing: syncing, lastSyncedAt })
    } catch {
      // ignore subscriber errors
    }
  }
}

export async function readSyncQueue(userId: string): Promise<SyncAction[]> {
  try {
    const queueStr = await AsyncStorage.getItem(`@syncQueue_${userId}`)
    if (!queueStr) return []
    const parsed = JSON.parse(queueStr)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export async function getSyncQueueCount(userId: string): Promise<number> {
  const queue = await readSyncQueue(userId)
  return queue.length
}

export async function getLastSyncedAt(userId: string): Promise<string | undefined> {
  try {
    const value = await AsyncStorage.getItem(`@syncLastAt_${userId}`)
    return value || undefined
  } catch {
    return undefined
  }
}

export async function recordSyncedTimestamp(userId: string, pendingCount = 0) {
  const now = new Date().toISOString()
  try {
    await AsyncStorage.setItem(`@syncLastAt_${userId}`, now)
  } catch {
    // ignore storage errors
  }
  await emitSyncStatus(userId, pendingCount, now)
  return now
}

export async function pushMutation(
  userId: string,
  table: string,
  action: 'insert' | 'update' | 'delete',
  payload: any,
  matchKey?: string,
  matchValue?: string,
) {
  if (!supabase) return
  try {
    await executeSyncAction(userId, { table, action, payload, matchKey, matchValue })
    const remaining = await getSyncQueueCount(userId)
    await recordSyncedTimestamp(userId, remaining)
  } catch (err) {
    console.warn(`[Sync] Mutation failed, queuing ${action} on ${table}`, err)
    const queue = await readSyncQueue(userId)
    queue.push({ table, action, payload, matchKey, matchValue })
    await AsyncStorage.setItem(`@syncQueue_${userId}`, JSON.stringify(queue))
    const last = await getLastSyncedAt(userId)
    await emitSyncStatus(userId, queue.length, last)
  }
}

let isSyncing = false
export async function processSyncQueue(userId: string): Promise<{ processed: number; remaining: number }> {
  if (isSyncing || !supabase) {
    const remaining = await getSyncQueueCount(userId)
    return { processed: 0, remaining }
  }
  isSyncing = true

  try {
    const queue = await readSyncQueue(userId)
    if (queue.length === 0) {
      await emitSyncStatus(userId, 0, await getLastSyncedAt(userId), false)
      return { processed: 0, remaining: 0 }
    }

    const net = await NetInfo.fetch()
    const online = Boolean(net.isConnected && net.isInternetReachable !== false)
    if (!online) {
      await emitSyncStatus(userId, queue.length, await getLastSyncedAt(userId), false)
      return { processed: 0, remaining: queue.length }
    }

    await emitSyncStatus(userId, queue.length, await getLastSyncedAt(userId), true)
    console.log(`[Sync] Processing ${queue.length} queued mutations...`)
    const remainingQueue: SyncAction[] = []
    let processed = 0

    for (const item of queue) {
      try {
        await executeSyncAction(userId, item)
        processed++
      } catch (err) {
        const nextAttempts = (item.attempts || 0) + 1
        if (nextAttempts < 3) {
          console.warn(`[Sync] Failed queued item on ${item.table} (attempt ${nextAttempts}/3), keeping in queue`, err)
          remainingQueue.push({ ...item, attempts: nextAttempts })
        } else {
          console.warn(`[Sync] Dropping permanently failing queued item on ${item.table} after ${nextAttempts} online attempts`, err)
        }
      }
    }

    await AsyncStorage.setItem(`@syncQueue_${userId}`, JSON.stringify(remainingQueue))
    if (processed > 0 || remainingQueue.length === 0) {
      await recordSyncedTimestamp(userId, remainingQueue.length)
    } else {
      await emitSyncStatus(userId, remainingQueue.length, await getLastSyncedAt(userId), false)
    }
    return { processed, remaining: remainingQueue.length }
  } finally {
    isSyncing = false
  }
}

export function startNetworkListener(userId: string) {
  return NetInfo.addEventListener((state) => {
    if (state.isConnected && state.isInternetReachable !== false) {
      void processSyncQueue(userId)
    }
  })
}
