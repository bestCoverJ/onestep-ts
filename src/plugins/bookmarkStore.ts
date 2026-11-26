import { defineStore } from 'pinia'
import { onScopeDispose, ref, shallowRef } from 'vue'
import { bookmarkURL, getBookmarks, migrateBookmarks, updateBookmarks } from './bookmarks'
import type { BookmarkRecord } from './bookmarks'
import { subscribe } from './database'
import { recordOpen } from './history'

export const useBookmarks = defineStore('bookmarks', () => {
  const rows = shallowRef<BookmarkRecord[]>([])
  const error = ref('')
  const ready = ref(false)
  let generation = 0
  let stop: (() => void) | undefined

  async function refresh() {
    const attempt = ++generation
    try {
      const current = await getBookmarks()
      if (generation === attempt) rows.value = current
    } catch {
      if (generation === attempt) error.value = '无法读取本地收藏。'
    }
  }

  async function runMigration() {
    try {
      await migrateBookmarks(() => localStorage.getItem('links'))
      ready.value = true
      error.value = ''
    } catch (cause) {
      error.value = cause instanceof Error ? cause.message : '无法迁移旧收藏。可重试或从工作区备份恢复。'
    }
    await refresh()
  }

  function start() {
    if (stop) return
    stop = subscribe('bookmarks', () => {
      if (!ready.value) void runMigration()
      else void refresh()
    })
    void runMigration()
  }
  onScopeDispose(() => stop?.())

  async function save(update: (current: BookmarkRecord[]) => BookmarkRecord[]) {
    if (!ready.value) throw new Error('请先完成收藏迁移或恢复备份。')
    generation++
    rows.value = await updateBookmarks(update)
  }

  function open(id: string) {
    const entry = rows.value.find((row) => row.id === id)
    const url = entry && bookmarkURL(entry.url)
    if (!url) return
    window.open(url, '_blank', 'noopener,noreferrer')
    void recordOpen({ kind: 'bookmark', id }).catch(() => {})
  }

  return { rows, error, ready, start, runMigration, save, open }
})
