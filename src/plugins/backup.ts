import { changed, getResult, transact } from './database'
import { bookmarkKey, bookmarkList, migrationKey } from './bookmarks'
import type { BookmarkRecord } from './bookmarks'
import { defaultSettings, settingKey, validateSettings } from './settings'
import type { SystemSettings } from './settings'
import { historyKey } from './history'
import type { History } from './history'
import { layoutKey, legacyLayoutKey, validatePreferences } from '@/launcher/workspace'
import type { WorkspacePreferences } from '@/launcher/workspace'

export const backupLimit = 16 * 1024 * 1024

export interface WorkspaceBackup {
  format: 'onestep-workspace'
  version: 3
  bookmarks: BookmarkRecord[]
  layout: WorkspacePreferences
  settings: SystemSettings
  recordHistory: boolean
}

export function readBackup(raw: string): WorkspaceBackup {
  const backup = JSON.parse(raw) as (Omit<Partial<WorkspaceBackup>, 'version'> & { version?: number }) | null
  if (backup?.format !== 'onestep-workspace' || (backup.version !== 1 && backup.version !== 2 && backup.version !== 3) || typeof backup.recordHistory !== 'boolean') {
    throw new Error('请选择兼容的 OneStep 工作区备份。')
  }
  return {
    format: backup.format, version: 3, bookmarks: bookmarkList(backup.bookmarks),
    layout: validatePreferences(backup.layout), settings: validateSettings(backup.settings), recordHistory: backup.recordHistory,
  }
}

export async function createBackup(layout: WorkspacePreferences): Promise<WorkspaceBackup> {
  return transact(['records'], 'readonly', async (store) => {
    const records = store('records')
    if (!await getResult(records.get(migrationKey))) throw new Error('请先完成旧收藏迁移，再导出工作区。')
    const savedLayout = await getResult<unknown>(records.get(layoutKey)) ?? await getResult<unknown>(records.get(legacyLayoutKey))
    const validatedLayout = validatePreferences(savedLayout ?? layout)
    const bookmarks = await getResult<BookmarkRecord[] | undefined>(records.get(bookmarkKey)) ?? []
    const storedSettings = await getResult<unknown>(records.get(settingKey))
    const settings = storedSettings === undefined ? defaultSettings : validateSettings(storedSettings)
    const history = await getResult<History | undefined>(records.get(historyKey))
    return { format: 'onestep-workspace', version: 3, bookmarks, layout: validatedLayout,
      settings, recordHistory: history?.enabled ?? true }
  })
}

export async function restoreBackup(backup: WorkspaceBackup) {
  await transact(['records'], 'readwrite', async (store) => {
    const records = store('records')
    const history = await getResult<History | undefined>(records.get(historyKey))
    await getResult(records.put(backup.bookmarks, bookmarkKey))
    await getResult(records.put(backup.settings, settingKey))
    await getResult(records.put(backup.layout, layoutKey))
    await getResult(records.put({ enabled: backup.recordHistory, entries: history?.entries ?? [] }, historyKey))
    await getResult(records.put(true, migrationKey))
  })
  changed('bookmarks')
  changed('settings')
  changed('history')
  changed('layout')
}
