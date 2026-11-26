import { layoutKey, legacyLayoutKey, validatePreferences } from '@/launcher/workspace'
import { gt } from 'semver'
import type { PluginPackage } from './package'
import { changed, getResult, readAll, transact } from './database'

export type Source = 'catalog' | 'local'
export interface InstalledPlugin extends PluginPackage {
  source: Source
  grants: string[]
  enabled: boolean
  revision: string
}

const openSource = { catalog: '精选目录', local: '本地导入' }
export function sourceLabel(source: Source) { return openSource[source] }

export function listInstalled(): Promise<InstalledPlugin[]> {
  return readAll<InstalledPlugin>('plugins')
}

export function checkUpdate(candidate: PluginPackage, source: Source, current?: InstalledPlugin) {
  if (current?.source && current.source !== source) throw new Error('该 ID 已从其他来源安装，请使用原来源更新。')
  if (current && !gt(candidate.manifest.version, current.manifest.version)) throw new Error('更新版本须高于已安装版本。')
  return candidate.manifest.permissions.openUrl.filter((origin) => !current?.grants.includes(origin))
}

function checkRevision(current: InstalledPlugin | undefined, expected: string | undefined) {
  if (current?.revision !== expected) throw new Error('安装状态已在其他标签页变化，请重新预览。')
}

export async function installPlugin(
  candidate: PluginPackage,
  source: Source,
  expected: string | undefined,
  approvedOrigins: string[],
) {
  const id = candidate.manifest.id
  await transact(['plugins'], 'readwrite', async (store) => {
    const plugins = store('plugins')
    const current: InstalledPlugin | undefined = await getResult(plugins.get(id))
    checkRevision(current, expected)
    const added = checkUpdate(candidate, source, current)
    if (added.some((origin) => !approvedOrigins.includes(origin))) throw new Error('请确认新增跳转权限。')
    const next: InstalledPlugin = {
      ...candidate, source, grants: [...candidate.manifest.permissions.openUrl],
      enabled: current?.enabled ?? true, revision: crypto.randomUUID(),
    }
    await getResult(plugins.put(next, id))
  })
  changed('plugins')
}

export async function setInstalledEnabled(id: string, expected: string, enabled: boolean) {
  await transact(['plugins'], 'readwrite', async (store) => {
    const plugins = store('plugins')
    const current: InstalledPlugin | undefined = await getResult(plugins.get(id))
    checkRevision(current, expected)
    if (!current) throw new Error('此插件已卸载。')
    await getResult(plugins.put({ ...current, enabled, revision: crypto.randomUUID() }, id))
  })
  changed('plugins')
}

export async function uninstallPlugin(id: string, expected: string, clearData: boolean) {
  const layoutChanged = await transact(['plugins', 'private', 'records'], 'readwrite', async (store) => {
    const plugins = store('plugins')
    checkRevision(await getResult(plugins.get(id)), expected)
    await getResult(plugins.delete(id))
    if (clearData) await getResult(store('private').delete(id))
    const records = store('records')
    const raw = await getResult<unknown>(records.get(layoutKey)) ?? await getResult<unknown>(records.get(legacyLayoutKey))
    if (raw === undefined) return false
    const layout = validatePreferences(raw)
    layout.pins = layout.pins.filter((pin) => !pin.key.startsWith(id + ':'))
    for (const page of layout.desktop.pages) page.items = page.items.filter((item) =>
      item.kind === 'bookmark' || !item.key.startsWith(id + ':'))
    await getResult(records.put(layout, layoutKey))
    return true
  })
  if (layoutChanged) changed('layout')
  changed('plugins')
}
