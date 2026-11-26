import { changed, getResult, readRecord, transact } from './database'
import type { SurfaceKey } from '@/launcher/contract'

type Target = { kind: 'entry'; id: SurfaceKey } | { kind: 'bookmark'; id: string }
export type RecentTarget = Target & { openedAt: number }
export interface History { enabled: boolean; entries: RecentTarget[] }
export const historyKey = 'system.history'
const blankHistory = (): History => ({ enabled: true, entries: [] })

export async function getHistory() {
  return await readRecord<History>(historyKey) ?? blankHistory()
}

async function mutateHistory(update: (history: History) => History | undefined) {
  const value = await transact(['records'], 'readwrite', async (store) => {
    const records = store('records')
    const data: History = await getResult(records.get(historyKey)) ?? blankHistory()
    const next = update(data)
    if (next) await getResult(records.put(next, historyKey))
    return next
  })
  if (value) changed('history')
}

export function recordOpen(target: Target) {
  return mutateHistory((data) => data.enabled ? {
    ...data, entries: [{ ...target, openedAt: Date.now() }, ...data.entries.filter((entry) =>
      entry.kind !== target.kind || entry.id !== target.id)].slice(0, 50),
  } : undefined)
}

export function recordHistory(enabled: boolean) {
  return mutateHistory((data) => ({ ...data, enabled }))
}

export function clearHistory() {
  return mutateHistory((data) => ({ ...data, entries: [] }))
}

export function removeHistory(entry: RecentTarget) {
  return mutateHistory((data) => ({ ...data, entries: data.entries.filter((item) =>
    item.kind !== entry.kind || item.id !== entry.id) }))
}
