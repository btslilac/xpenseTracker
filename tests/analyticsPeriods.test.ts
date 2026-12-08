import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createAccount,
  getPeriodRange,
  getTransactionsForPeriod,
  isSamePeriod,
  shiftPeriodAnchor,
} from '../src/lib/finance'
import { buildAnalyticsView, getCachedAnalyticsView } from '../src/bridge/payloads/analytics'
import type { Account, Transaction } from '../src/types'

function tx(id: string, date: Date, type: 'income' | 'expense', amount: number): Transaction {
  return {
    id,
    amount,
    categoryId: 'cat',
    note: id,
    date: date.toISOString(),
    type,
    paymentMethod: 'UPI',
    recurring: false,
  } as Transaction
}

function accountWith(transactions: Transaction[]): Account {
  const account = createAccount('Test User', 'test@example.com')
  return { ...account, transactions }
}

test('month range is start-inclusive and end-exclusive (midnight boundaries)', () => {
  const account = accountWith([
    tx('last-ms-of-march', new Date(2026, 2, 31, 23, 59, 59, 999), 'expense', 10),
    tx('first-ms-of-april', new Date(2026, 3, 1, 0, 0, 0, 0), 'expense', 20),
    tx('last-ms-of-april', new Date(2026, 3, 30, 23, 59, 59, 999), 'expense', 30),
    tx('first-ms-of-may', new Date(2026, 4, 1, 0, 0, 0, 0), 'expense', 40),
  ])
  const april = getTransactionsForPeriod(account, 'monthly', new Date(2026, 3, 15)).map((t) => t.id)
  assert.deepEqual(april.sort(), ['first-ms-of-april', 'last-ms-of-april'])
})

test('leap-year February includes the 29th and excludes March 1st', () => {
  const account = accountWith([
    tx('feb29', new Date(2028, 1, 29, 12), 'expense', 5),
    tx('mar1', new Date(2028, 2, 1, 0, 0, 0, 0), 'expense', 6),
  ])
  const feb = getTransactionsForPeriod(account, 'monthly', new Date(2028, 1, 1))
  assert.deepEqual(feb.map((t) => t.id), ['feb29'])
  const range = getPeriodRange('monthly', new Date(2028, 1, 10))
  assert.equal(Math.round((range.end.getTime() - range.start.getTime()) / 86400000), 29)
})

test('weeks start on Monday and never leak into adjacent weeks', () => {
  const account = accountWith([
    tx('sun-before', new Date(2026, 5, 7, 23, 59, 59, 999), 'expense', 1), // Sun 7 Jun
    tx('mon', new Date(2026, 5, 8, 0, 0, 0, 0), 'expense', 2), // Mon 8 Jun
    tx('sun-end', new Date(2026, 5, 14, 23, 59, 59, 999), 'expense', 3), // Sun 14 Jun
    tx('mon-next', new Date(2026, 5, 15, 0, 0, 0, 0), 'expense', 4),
  ])
  const week = getTransactionsForPeriod(account, 'weekly', new Date(2026, 5, 10))
  assert.deepEqual(week.map((t) => t.id).sort(), ['mon', 'sun-end'])
  assert.equal(getPeriodRange('weekly', new Date(2026, 5, 14)).start.getDay(), 1)
})

test('last week of December and first week of January are handled across the year boundary', () => {
  // 31 Dec 2025 is a Wednesday; its week runs Mon 29 Dec 2025 - Sun 4 Jan 2026.
  const account = accountWith([
    tx('dec30', new Date(2025, 11, 30, 10), 'expense', 100),
    tx('jan2', new Date(2026, 0, 2, 10), 'income', 250),
    tx('jan5', new Date(2026, 0, 5, 0, 0, 0, 0), 'expense', 999),
  ])
  const week = getTransactionsForPeriod(account, 'weekly', new Date(2025, 11, 31))
  assert.deepEqual(week.map((t) => t.id).sort(), ['dec30', 'jan2'])
  const next = shiftPeriodAnchor('weekly', new Date(2025, 11, 31), 1)
  assert.equal(next.getFullYear(), 2026)
  assert.equal(next.getMonth(), 0)
  assert.equal(next.getDate(), 5)
  assert.ok(isSamePeriod('weekly', new Date(2025, 11, 29), new Date(2026, 0, 4)))
})

test('month navigation crosses year transitions in both directions', () => {
  const jan = new Date(2026, 0, 1)
  const prev = shiftPeriodAnchor('monthly', jan, -1)
  assert.deepEqual([prev.getFullYear(), prev.getMonth()], [2025, 11])
  const next = shiftPeriodAnchor('monthly', prev, 1)
  assert.deepEqual([next.getFullYear(), next.getMonth()], [2026, 0])
})

test('historical month view reports that month only and flags empty periods', () => {
  const now = new Date()
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 10, 12)
  const account = accountWith([
    tx('old-income', lastMonth, 'income', 5000),
    tx('old-expense', lastMonth, 'expense', 1200),
    tx('now-expense', new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 1), 'expense', 77),
  ])

  const past = buildAnalyticsView(account, 'monthly', lastMonth) as any
  assert.equal(past.isCurrent, false)
  assert.equal(past.isEmpty, false)
  assert.equal(past.summary.rawIncome, 5000)
  assert.equal(past.summary.rawExpenses, 1200)
  assert.equal(past.summary.rawNet, 3800)
  assert.equal(past.nav.canGoNext, true)
  assert.equal(past.nav.canGoPrevious, false) // nothing earlier than last month

  const current = buildAnalyticsView(account, 'monthly', now) as any
  assert.equal(current.isCurrent, true)
  assert.equal(current.summary.rawExpenses, 77)
  assert.equal(current.nav.canGoNext, false) // no future months

  const empty = buildAnalyticsView(account, 'monthly', new Date(now.getFullYear() - 3, 0, 1)) as any
  assert.equal(empty.isEmpty, true)
  assert.equal(empty.summary.rawExpenses, 0)
})

test('income-only and expense-only periods report correct net balances', () => {
  const when = new Date(2026, 1, 12, 9)
  const incomeOnly = buildAnalyticsView(accountWith([tx('i', when, 'income', 900)]), 'monthly', when) as any
  assert.equal(incomeOnly.summary.rawNet, 900)
  const expenseOnly = buildAnalyticsView(accountWith([tx('e', when, 'expense', 400)]), 'monthly', when) as any
  assert.equal(expenseOnly.summary.rawNet, -400)
})

test('period view cache is reused and invalidated when the account changes', () => {
  const when = new Date(2026, 1, 12, 9)
  const account = accountWith([tx('e', when, 'expense', 400)])
  const first = getCachedAnalyticsView(account, 'monthly', 2026, 1, 1)
  const second = getCachedAnalyticsView(account, 'monthly', 2026, 1, 20)
  assert.equal(first, second, 'same month anchored on different days reuses the cache')

  const changed = { ...account, transactions: [...account.transactions, tx('e2', when, 'expense', 100)] }
  const third = getCachedAnalyticsView(changed, 'monthly', 2026, 1, 1) as any
  assert.notEqual(third, first)
  assert.equal(third.summary.rawExpenses, 500)
})
