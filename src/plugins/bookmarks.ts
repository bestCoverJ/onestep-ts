import { changed, getResult, readRecord, transact } from './database'

export interface BookmarkRecord {
  id: string
  name: string
  url: string
  group: string
  pinned: boolean
}

export const bookmarkKey = 'bookmarks'
export const migrationKey = 'bookmarks.migrated'

export function bookmarkURL(input: string) {
  try {
    const url = new URL(input.trim())
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch { /* Invalid or relative input. */ }
  return undefined
}

export function bookmarkList(value: unknown): BookmarkRecord[] {
  if (!Array.isArray(value) || value.length > 10000) throw new Error('收藏列表格式或数量无效。')
  const ids = new Set<string>()
  return value.map((item: unknown) => {
    if (!item || typeof item !== 'object' || !('id' in item) || !('name' in item) || !('url' in item)
      || !('group' in item) || !('pinned' in item)
      || typeof item.id !== 'string' || !/^[a-z0-9-]{1,100}$/.test(item.id) || ids.has(item.id)
      || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 300
      || typeof item.url !== 'string' || item.url.length > 4096 || !bookmarkURL(item.url)
      || typeof item.group !== 'string' || item.group.length > 80 || typeof item.pinned !== 'boolean') {
      throw new Error('至少一条收藏格式无效。')
    }
    ids.add(item.id)
    return { id: item.id, name: item.name, url: item.url, group: item.group, pinned: item.pinned }
  })
}

function legacyBookmarks(raw: string | null) {
  if (raw === null) return []
  try {
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) throw new Error()
    return bookmarkList(value.map((item, index) => ({
      id: 'legacy-' + (index + 1), name: item?.name, url: item?.url, group: '', pinned: false,
    })))
  } catch {
    throw new Error('旧收藏格式有误，原始 links 已保留。可修正后重试，或从工作区备份恢复。')
  }
}

export async function migrateBookmarks(readLegacy: () => string | null) {
  if (await readRecord<boolean>(migrationKey)) return
  let migrated: BookmarkRecord[] | undefined
  let migrationError: unknown
  try { migrated = legacyBookmarks(readLegacy()) } catch (error) { migrationError = error }
  const wrote = await transact(['records'], 'readwrite', async (store) => {
    const records = store('records')
    if (await getResult(records.get(migrationKey))) return false
    if (!migrated) throw migrationError
    const existing = await getResult<BookmarkRecord[] | undefined>(records.get(bookmarkKey))
    const ids = new Set(existing?.map((row) => row.id))
    await getResult(records.put([...(existing ?? []), ...migrated.filter((row) => !ids.has(row.id))], bookmarkKey))
    await getResult(records.put(true, migrationKey))
    return true
  })
  if (wrote) changed('bookmarks')
}

export async function getBookmarks() {
  return await readRecord<BookmarkRecord[]>(bookmarkKey) ?? []
}

export async function updateBookmarks(change: (current: BookmarkRecord[]) => BookmarkRecord[]) {
  const updated = await transact(['records'], 'readwrite', async (store) => {
    const records = store('records')
    const current: BookmarkRecord[] = await getResult(records.get(bookmarkKey)) ?? []
    const next = bookmarkList(change(current))
    await getResult(records.put(next, bookmarkKey))
    return next
  })
  changed('bookmarks')
  return updated
}
