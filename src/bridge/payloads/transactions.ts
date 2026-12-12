import { formatCurrency, formatShortMonthDay, formatShortTime } from '../../lib/finance'
import { getCategoryAppearance } from '../../lib/categoryAppearance'
import type { Account, Category, Transaction } from '../../types'

type TransactionGroupItem = {
  id: string
  title: string
  subtitle: string
  amount: string
  rawAmount: number
  kind: string
  icon: string
  background: string
  foreground: string
  filter: string
  categoryId: string
  categoryName: string
  date: string
}

let txPayloadCache: {
  txRef: Transaction[]
  catRef: Category[]
  currency: string
  dayKey: string
  result: {
    currency: string
    groups: Array<{ label: string; items: TransactionGroupItem[] }>
    categories: Category[]
  }
} | null = null

export function buildTransactionsPayload(account?: Account) {
  if (!account) {
    return { groups: [] }
  }

  const currency = account.settings.currency || 'KES'
  const today = new Date()
  const dayKey = `${today.getFullYear()}-${today.getMonth()}-${today.getDate()}`

  if (
    txPayloadCache &&
    txPayloadCache.txRef === account.transactions &&
    txPayloadCache.catRef === account.categories &&
    txPayloadCache.currency === currency &&
    txPayloadCache.dayKey === dayKey
  ) {
    return txPayloadCache.result
  }

  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  const todayY = today.getFullYear()
  const todayM = today.getMonth()
  const todayD = today.getDate()
  const yestY = yesterday.getFullYear()
  const yestM = yesterday.getMonth()
  const yestD = yesterday.getDate()

  const categoryById = new Map<string, Category>()
  const appearanceByCatId = new Map<string, { icon: string; background: string; foreground: string }>()
  for (let i = 0; i < account.categories.length; i++) {
    const c = account.categories[i]
    categoryById.set(c.id, c)
    appearanceByCatId.set(
      c.id,
      getCategoryAppearance({
        name: c.name,
        icon: c.icon,
        color: c.color,
        type: c.type,
      }),
    )
  }

  // Pre-parse timestamps once so sort is O(N log N) numeric comparisons with zero Date allocations in comparator
  const withTs = account.transactions.map((tx) => {
    const d = new Date(tx.date)
    return { tx, date: d, ts: d.getTime() }
  })
  withTs.sort((a, b) => b.ts - a.ts)

  const groups = new Map<string, TransactionGroupItem[]>()

  for (let i = 0; i < withTs.length; i++) {
    const { tx: transaction, date } = withTs[i]
    const y = date.getFullYear()
    const m = date.getMonth()
    const d = date.getDate()

    let label: string
    if (y === todayY && m === todayM && d === todayD) {
      label = 'Today'
    } else if (y === yestY && m === yestM && d === yestD) {
      label = 'Yesterday'
    } else {
      label = formatShortMonthDay(date)
    }

    const category = categoryById.get(transaction.categoryId)
    const appearance =
      appearanceByCatId.get(transaction.categoryId) ??
      getCategoryAppearance({
        name: category?.name,
        icon: category?.icon,
        color: category?.color,
        type: category?.type ?? transaction.type,
      })

    const item: TransactionGroupItem = {
      id: transaction.id,
      title: transaction.note || category?.name || 'Transaction',
      subtitle: `${formatShortTime(date)} · ${category?.name ?? transaction.type}`,
      amount: `${transaction.type === 'expense' ? '-' : '+'}${formatCurrency(transaction.amount, currency)}`,
      rawAmount: transaction.amount,
      kind: transaction.type,
      icon: appearance.icon,
      background: appearance.background,
      foreground: appearance.foreground,
      filter: transaction.type === 'expense' ? 'Expenses' : 'Income',
      categoryId: transaction.categoryId,
      categoryName: category?.name ?? (transaction.type === 'income' ? 'Income' : 'Expense'),
      date: transaction.date,
    }

    const bucket = groups.get(label)
    if (bucket) {
      bucket.push(item)
    } else {
      groups.set(label, [item])
    }
  }

  const result = {
    currency,
    groups: [...groups.entries()].map(([label, items]) => ({ label, items })),
    categories: account.categories,
  }

  txPayloadCache = {
    txRef: account.transactions,
    catRef: account.categories,
    currency,
    dayKey,
    result,
  }

  return result
}
