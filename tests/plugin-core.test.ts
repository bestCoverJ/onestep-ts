import { readFile } from 'node:fs/promises'
import { Buffer } from 'node:buffer'
import { crc32, deflateRawSync } from 'node:zlib'
import { IDBFactory, IDBObjectStore } from 'fake-indexeddb'
import { createPinia, disposePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { inspectPackage, parseManifest, sha256 } from '../src/plugins/package'
import { readArchive } from '../src/plugins/zip'
import { installPlugin, listInstalled, setInstalledEnabled, uninstallPlugin } from '../src/plugins/installed'
import { getBookmarks, migrateBookmarks, migrationKey, updateBookmarks } from '../src/plugins/bookmarks'
import { getResult, readRecord, transact } from '../src/plugins/database'
import { clearHistory, getHistory, recordHistory, recordOpen } from '../src/plugins/history'
import { createBackup, readBackup, restoreBackup } from '../src/plugins/backup'
import { cityKey, commonCities, currentLocation, getSettings, setSetting, updateWeatherSettings, validateSettings } from '../src/plugins/settings'
import { parseForecast } from '../src/plugins/system/weather'
import { layoutKey, useWorkspace, validatePreferences } from '../src/launcher/workspace'
import { cloneDesktop, emptyDesktop, fitsDesktop, placeDesktopItem, validateDesktop } from '../src/launcher/desktopLayout'
import { bookmarkKey as collectionApp, marketKey } from '../src/launcher/registry'
import { isUpwardGesture } from '../src/launcher/taskGesture'

const pluginFile = 'example.onestep.zip'

describe('weather preferences and forecast', () => {
  beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
  afterEach(() => vi.unstubAllGlobals())

  it('uses current location for new and migrated settings, retaining explicitly saved cities', async () => {
    expect((await getSettings()).weather).toEqual({ defaultLocation: currentLocation, locations: [], unit: 'celsius' })
    const legacy = { clock12: true, suggestions: false, searchEngine: 'bing' }
    expect(validateSettings({ ...legacy, city: commonCities[0] }).weather.locations).toEqual([])
    expect(validateSettings({ ...legacy, city: { ...commonCities[1], label: '附近天气' } }).weather.locations).toEqual([])
    expect(validateSettings({ ...legacy, city: commonCities[1] }).weather).toEqual({
      defaultLocation: currentLocation, locations: [commonCities[1]], unit: 'celsius',
    })
  })

  it('keeps concurrent additions and falls back to current location when the default is removed', async () => {
    const [shanghai, guangzhou] = commonCities.slice(1, 3)
    await Promise.all([shanghai, guangzhou].map((city) =>
      updateWeatherSettings((settings) => ({ ...settings, locations: [...settings.locations, city] }))))
    await updateWeatherSettings((settings) => ({ ...settings, defaultLocation: cityKey(shanghai), unit: 'fahrenheit' }))
    expect((await getSettings()).weather).toEqual({
      locations: [shanghai, guangzhou], defaultLocation: cityKey(shanghai), unit: 'fahrenheit',
    })
    await updateWeatherSettings((settings) => ({ ...settings, locations: [guangzhou] }))
    expect((await getSettings()).weather.defaultLocation).toBe(currentLocation)
  })

  it('preserves zero temperatures, night conditions and only usable forecast entries', () => {
    const forecast = parseForecast({
      current: { time: '2026-12-07T19:15', temperature_2m: 0, apparent_temperature: -2, weather_code: 0, is_day: 0 },
      hourly: { time: ['2026-12-07T18:00', '2026-12-07T19:00', '2026-12-07T20:00'],
        temperature_2m: [1, 0, null], weather_code: [0, 0, 61], is_day: [0, 0, 0] },
      daily: { time: ['2026-12-07', '2026-12-08'], temperature_2m_min: [-4, null], temperature_2m_max: [6, 7], weather_code: [0, 61] },
    })
    expect(forecast.now).toMatchObject({ temperature: 0, feelsLike: -2, sky: 'night' })
    expect(forecast.hourly).toEqual([{ time: '2026-12-07T19:00', temperature: 0, sky: 'night', label: '晴夜' }])
    expect(forecast.daily).toMatchObject([{ date: '2026-12-07', low: -4, high: 6 }])
  })
})
const docs = await readFile(new URL('../docs/examples/developer-docs/plugin.json5', import.meta.url), 'utf8')
function zip(entries: Array<{ path: string; data: string | Uint8Array; deflate?: boolean; declaredSize?: number }>) {
  const files: Uint8Array[] = []
  const directory: Buffer[] = []
  let offset = 0
  let centralSize = 0
  for (const { path, data, deflate, declaredSize } of entries) {
    const name = Buffer.from(path)
    const raw = typeof data === 'string' ? Buffer.from(data) : data
    const compressed = deflate ? deflateRawSync(raw) : raw
    const local = Buffer.alloc(30)
    const central = Buffer.alloc(46)
    const hash = crc32(raw)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(deflate ? 8 : 0, 8)
    local.writeUInt32LE(hash, 14)
    local.writeUInt32LE(compressed.length, 18)
    local.writeUInt32LE(declaredSize ?? raw.length, 22)
    local.writeUInt16LE(name.length, 26)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(deflate ? 8 : 0, 10)
    central.writeUInt32LE(hash, 16)
    central.writeUInt32LE(compressed.length, 20)
    central.writeUInt32LE(declaredSize ?? raw.length, 24)
    central.writeUInt16LE(name.length, 28)
    central.writeUInt32LE(offset, 42)
    files.push(local, name, compressed)
    directory.push(central, name)
    offset += local.length + name.length + compressed.length
    centralSize += central.length + name.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralSize, 12)
  end.writeUInt32LE(offset, 16)
  return Uint8Array.from(Buffer.concat([...files, ...directory, end])).buffer
}

function packageWith(manifest = docs) {
  return inspectPackage(pluginFile, zip([{ path: 'plugin.json5', data: manifest, deflate: true }]))
}
const fixture = [{ name: '旧收藏', url: 'https://example.org/' }, { name: '重复网址', url: 'https://example.org/' }]

beforeEach(() => vi.stubGlobal('indexedDB', new IDBFactory()))
afterEach(() => vi.unstubAllGlobals())

describe('开放插件包', () => {
  it('validates the exact downloadable catalog package against its manifest and hash', async () => {
    const catalog = JSON.parse(await readFile(new URL('../public/plugin-catalog/index.json', import.meta.url), 'utf8'))
    const [entry] = catalog
    const archive = await readFile(new URL('../public/plugin-catalog/' + entry.package, import.meta.url))
    const bytes = Uint8Array.from(archive).buffer
    const candidate = await inspectPackage(entry.package, bytes)
    expect(candidate.digest).toBe(entry.sha256)
    expect(candidate.manifest.id).toBe(entry.id)
    expect(candidate.manifest.version).toBe(entry.version)
    expect(candidate.manifest).toEqual(parseManifest(docs))
    expect(await sha256(bytes)).toBe(entry.sha256)
  })

  it.each([
    ["id: 'dev.coverj.onestep-docs',", "id: 'dev.coverj.onestep-docs', '\\u0069d': 'dev.other.sample',", /重复字段/],
    ["name: '开发文档',", "name: '开发文档', 'name': '重复',", /重复字段/],
    ['dev.coverj.onestep-docs', 'onestep.host', /保留/],
    ['apiVersion: 1', 'apiVersion: 2', /接口版本/],
    ["view: 'guide'", "view: 'missing'", /视图引用/],
    ["openUrl: ['https://github.com']", "network: ['https://github.com']", /不支持/],
    ['https://github.com/bestCoverJ', 'https://github.com.other.net/bestCoverJ', /来源权限/],
  ])('rejects an invalid or ambiguous manifest %#', async (original, replacement, message) => {
    await expect(packageWith(docs.replace(original, replacement))).rejects.toThrow(message)
  })

  it.each(['../escape.png', '/escape.png', 'C:/escape.png', 'folder\\escape.png'])('rejects unsafe archive path %s', async (path) => {
    const bytes = zip([{ path: 'plugin.json5', data: docs }, { path, data: '' }])
    await expect(readArchive(bytes)).rejects.toThrow(/路径/)
  })

  it('rejects duplicate path, unsupported assets, and spoofed image content', async () => {
    await expect(readArchive(zip([{ path: 'plugin.json5', data: docs }, { path: 'PLUGIN.JSON5', data: docs }])))
      .rejects.toThrow(/重复路径/)
    for (const path of ['assets/code.js', 'assets/icon.png']) {
      await expect(inspectPackage(pluginFile, zip([{ path: 'plugin.json5', data: docs }, { path, data: '<svg></svg>' }])))
        .rejects.toThrow(/素材/)
    }
  })

  it('caps download size, declared output size, real output size, and count', async () => {
    await expect(readArchive(new ArrayBuffer(5 * 1024 * 1024 + 1))).rejects.toThrow(/5 MiB/)
    await expect(readArchive(zip([{ path: 'plugin.json5', data: '', declaredSize: 128 * 1024 + 1 }])))
      .rejects.toThrow(/大小限制/)
    await expect(readArchive(zip([{ path: 'plugin.json5', data: 'a'.repeat(4096), declaredSize: 1, deflate: true }])))
      .rejects.toThrow(/超出声明/)
    await expect(readArchive(zip(Array.from({ length: 65 }, (_, index) => ({ path: index + '.png', data: '' })))))
      .rejects.toThrow(/64/)
  })

  it('validates declared image format and dimensions before making the icon available', async () => {
    const manifest = docs.replace("publisher: 'OneStep',", "publisher: 'OneStep', icon: 'icon.png',")
    const icon = await readFile(new URL('../public/onestep.png', import.meta.url))
    const files = [{ path: 'plugin.json5', data: manifest }, { path: 'icon.png', data: icon }]
    expect((await inspectPackage(pluginFile, zip(files))).assets['icon.png'].type).toBe('image/png')
    icon.writeUInt32BE(50000, 16)
    await expect(inspectPackage(pluginFile, zip(files))).rejects.toThrow(/图片尺寸/)
  })
})

describe('插件事务', () => {
  it('preserves the installed version across source, authorization and racing revision failures', async () => {
    const v1 = await packageWith()
    const v2 = await packageWith(docs.replace('1.0.0', '1.1.0')
      .replace("'https://github.com']", "'https://github.com', 'https://example.org']"))
    await installPlugin(v1, 'catalog', undefined, ['https://github.com'])
    const [installed] = await listInstalled()
    await expect(installPlugin(v2, 'local', installed.revision, v2.manifest.permissions.openUrl)).rejects.toThrow(/来源/)
    await expect(installPlugin(v2, 'catalog', installed.revision, [])).rejects.toThrow(/权限/)
    expect((await listInstalled())[0].digest).toBe(v1.digest)
    const updates = await Promise.allSettled([
      installPlugin(v2, 'catalog', installed.revision, ['https://example.org']),
      installPlugin(v2, 'catalog', installed.revision, ['https://example.org']),
    ])
    expect(updates.map((item) => item.status).sort()).toEqual(['fulfilled', 'rejected'])
    const [updated] = await listInstalled()
    expect(updated.digest).toBe(v2.digest)
    expect(updated.grants).toEqual(v2.manifest.permissions.openUrl)
  })

  it('keeps the installation when disabled and deletes its grants on uninstall', async () => {
    const plugin = await packageWith()
    await installPlugin(plugin, 'local', undefined, plugin.manifest.permissions.openUrl)
    const [installed] = await listInstalled()
    await setInstalledEnabled(plugin.manifest.id, installed.revision, false)
    const [disabled] = await listInstalled()
    expect(disabled.enabled).toBe(false)
    expect(disabled.grants).toEqual(installed.grants)
    await transact(['private'], 'readwrite', async (store) => {
      await getResult(store('private').put({ example: true }, plugin.manifest.id))
    })
    await uninstallPlugin(plugin.manifest.id, disabled.revision, true)
    expect(await listInstalled()).toEqual([])
    expect(await transact(['private'], 'readonly', (store) => getResult(store('private').get(plugin.manifest.id))))
      .toBeUndefined()
  })

  it('rolls back a failed IndexedDB write without replacing a usable installation', async () => {
    const v1 = await packageWith()
    const v2 = await packageWith(docs.replace('1.0.0', '1.1.0'))
    await installPlugin(v1, 'local', undefined, v1.manifest.permissions.openUrl)
    const [current] = await listInstalled()
    const failed = { ...v2, assets: { invalid: () => {} } as unknown as typeof v2.assets }
    await expect(installPlugin(failed, 'local', current.revision, [])).rejects.toThrow()
    expect(await listInstalled()).toEqual([current])
  })

  it('keeps pins through disable and removes the launch surfaces, window, and grants on uninstall', async () => {
    const pinia = createPinia()
    const workspace = useWorkspace(pinia)
    expect(workspace.visiblePins).toEqual([])
    try {
      const candidate = await packageWith()
      const pluginId = candidate.manifest.id
      const entry = 'dev.coverj.onestep-docs:read'
      const widget = { kind: 'widget', key: 'dev.coverj.onestep-docs:docs-card' } as const
      await installPlugin(candidate, 'local', undefined, candidate.manifest.permissions.openUrl)
      await workspace.refreshInstalled()
      await workspace.togglePin(widget)
      const original = cloneDesktop(workspace.preferences.desktop)
      expect(workspace.open(entry, { x: 12, y: 12 })).toBe(true)
      expect(workspace.visiblePins).toContainEqual(widget)

      await setInstalledEnabled(pluginId, workspace.installed[0].revision, false)
      await workspace.refreshInstalled()
      expect(workspace.windows).toEqual([])
      expect(workspace.visiblePins).not.toContainEqual(widget)
      expect(workspace.isPinned(widget)).toBe(true)
      expect(workspace.preferences.desktop).toEqual(original)

      await setInstalledEnabled(pluginId, workspace.installed[0].revision, true)
      await workspace.refreshInstalled()
      expect(workspace.visiblePins).toContainEqual(widget)
      expect(workspace.open(entry, { x: 12, y: 12 })).toBe(true)

      await uninstallPlugin(pluginId, workspace.installed[0].revision, false)
      await workspace.refreshInstalled()
      await workspace.waitForLayout()
      await workspace.refreshLayout()
      expect(await listInstalled()).toEqual([])
      expect(workspace.windows).toEqual([])
      expect(workspace.isPinned(widget)).toBe(false)
      expect((await readRecord<{ desktop: typeof original }>(layoutKey))?.desktop.pages[0].items).toEqual([])
      expect(workspace.availableWidgets.map(({ key }) => key)).not.toContain(widget.key)
      expect(workspace.open(entry, { x: 12, y: 12 })).toBe(false)
      expect(workspace.open(marketKey, { x: 12, y: 12 })).toBe(true)
    } finally {
      disposePinia(pinia)
    }
  })
})

describe('桌面实例布局', () => {
  const clock = { id: 'clock-a', kind: 'widget', key: 'onestep.clock:shortcut', size: 'square',
    options: { clock12: true } } as const

  it('rejects overlap and keeps each viewport position when moving a compatible card', () => {
    const first = placeDesktopItem([], clock)!
    const second = placeDesktopItem([first], { ...clock, id: 'clock-b', options: { clock12: false } })!
    const items = [first, second]
    expect(fitsDesktop(items, second.size, { x: 1, y: 0 }, 'mobile', second.id)).toBe(false)
    const moved = placeDesktopItem(items, second, second, { viewport: 'mobile', cell: { x: 0, y: 2 } })!
    expect(moved.desktop).toEqual(second.desktop)
    expect(moved.mobile).toEqual({ x: 0, y: 2 })
    expect([first, moved].map(({ options }) => options?.clock12)).toEqual([true, false])
    const corrupt = emptyDesktop()
    corrupt.pages[0].items = [first, { ...moved, desktop: first.desktop }]
    expect(() => validateDesktop(corrupt)).toThrow(/重叠/)
  })

  it('keeps the current record when a concurrent draft is stale or a bookmark write fails', async () => {
    const pinia = createPinia()
    try {
      const workspace = useWorkspace(pinia)
      const original = cloneDesktop(workspace.preferences.desktop)
      const first = cloneDesktop(original)
      first.pages[0].items.push(placeDesktopItem([], clock)!)
      expect(await workspace.commitDesktop(first, original)).toBe(true)
      expect(await workspace.commitDesktop(original, original)).toBe(false)
      expect(workspace.layoutError).toMatch(/另一个标签页/)

      await migrateBookmarks(() => JSON.stringify(fixture))
      await updateBookmarks((rows) => rows.map((row) => ({ ...row, pinned: true })))
      const bookmarks = await getBookmarks()
      const originalPut = IDBObjectStore.prototype.put
      const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
        if (key !== layoutKey) throw new Error('写入失败')
        return originalPut.call(this, value, key)
      })
      try {
        expect(await workspace.commitDesktop(original, first, [bookmarks[0].id])).toBe(false)
      } finally { put.mockRestore() }
      expect((await readRecord<{ desktop: typeof original }>(layoutKey))?.desktop).toEqual(first)
      expect(await getBookmarks()).toEqual(bookmarks)
      expect(await workspace.commitDesktop(original, first, [bookmarks[0].id])).toBe(true)
      expect((await getBookmarks())[0].pinned).toBe(false)
    } finally { disposePinia(pinia) }
  })
})

describe('旧收藏迁移、恢复与最近打开', () => {
  it('migrates valid legacy arrays and preserves order, stable IDs, and duplicate URLs across concurrent reads', async () => {
    const baseline = JSON.stringify(fixture)
    const read = vi.fn(() => baseline)
    await Promise.all([migrateBookmarks(read), migrateBookmarks(read)])
    await migrateBookmarks(() => { throw new Error('old reader should not run twice') })
    expect(await getBookmarks()).toEqual(fixture.map((item, index) => ({
      ...item, id: 'legacy-' + (index + 1), group: '', pinned: false,
    })))
    expect(await readRecord(migrationKey)).toBe(true)
    expect(read.mock.results.every((result) => result.value === baseline)).toBe(true)
  })

  it.each(['{malformed', '[{"name":"missing url"}]', '[{"name":"bad","url":"javascript:alert(1)"}]'])(
    'leaves the migration marker unset for broken input', async (legacy) => {
      await expect(migrateBookmarks(() => legacy)).rejects.toThrow(/旧收藏/)
      expect(await readRecord(migrationKey)).toBeUndefined()
      expect(await getBookmarks()).toEqual([])
      await migrateBookmarks(() => JSON.stringify(fixture))
      expect(await getBookmarks()).toHaveLength(2)
    },
  )

  it('round-trips bookmarks, system settings and stable pins, preserving legacy storage', async () => {
    await migrateBookmarks(() => JSON.stringify(fixture))
    await updateBookmarks((current) => current.map((item, index) => ({ ...item, pinned: index === 0, group: '项目' })))
    await setSetting('clock12', true)
    await recordHistory(false)
    const legacy = { version: 1, pins: [{ kind: 'widget', key: 'dev.example.plugin:card' }],
      disabledPlugins: ['onestep.quote'], theme: 'dark' } as const
    const layout = { ...validatePreferences(legacy), wallpaper: 'mist-coast', transparency: 'high' } as const
    const original = await createBackup(layout)
    const migrated = readBackup(JSON.stringify({ ...original, version: 1, layout: legacy })).layout
    expect(migrated.desktop.pages[0].items).toMatchObject([{ id: 'legacy:dev.example.plugin:card', size: 'tile' }])
    expect(migrated.pins).toEqual([])
    expect(readBackup(JSON.stringify({ ...original, layout: legacy })).layout).toEqual(migrated)
    await updateBookmarks(() => [])
    await setSetting('clock12', false)
    await restoreBackup(readBackup(JSON.stringify(original)))
    await restoreBackup(readBackup(JSON.stringify(original)))
    expect(await getBookmarks()).toEqual(original.bookmarks)
    expect((await getSettings()).clock12).toBe(true)
    expect((await getHistory()).enabled).toBe(false)
    expect(await readRecord(layoutKey)).toEqual(layout)
    expect(readBackup(JSON.stringify(original)).layout).toEqual(layout)
  })

  it('restores the old workspace and keeps its record intact when appearance changes', async () => {
    const legacy = { version: 1, pins: [{ kind: 'entry', key: marketKey }],
      disabledPlugins: ['onestep.quote'], theme: 'dark' }
    const mirror = new Map<string, string>([['onestep.workspace', JSON.stringify(legacy)]])
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => mirror.get(key) ?? null,
      setItem: (key: string, value: string) => mirror.set(key, value),
    } })
    vi.stubGlobal('BroadcastChannel', undefined)
    const pinia = createPinia()
    try {
      const workspace = useWorkspace(pinia)
      expect(workspace.desktopFront).toBe(true)
      expect(workspace.launcherFront).toBe(false)
      expect(workspace.visiblePins).toEqual(legacy.pins)
      await transact(['records'], 'readwrite', (store) =>
        getResult(store('records').put(legacy, 'workspace.layout')))
      await workspace.refreshLayout()
      expect(workspace.availableApps.some((app) => app.pluginId === 'onestep.quote')).toBe(false)
      expect(workspace.allApps.some((app) => app.pluginId === 'onestep.quote')).toBe(true)
      workspace.setWallpaper('champagne-folds')
      workspace.setTransparency('low')
      await workspace.waitForLayout()
      await workspace.refreshLayout()
      expect(await readRecord(layoutKey)).toMatchObject({
        version: 2, pins: legacy.pins, theme: 'dark', wallpaper: 'champagne-folds', transparency: 'low',
      })
      expect(await readRecord('workspace.layout')).toEqual(legacy)
      expect(mirror.get('onestep.workspace')).toBe(JSON.stringify(legacy))
    } finally {
      disposePinia(pinia)
    }
  })

  it('exports committed layout and rolls back a restore that fails after writing preferences', async () => {
    await migrateBookmarks(() => JSON.stringify(fixture))
    const oldLayout = validatePreferences({ version: 1, pins: [], theme: 'light', disabledPlugins: [] })
    const savedLayout = { ...oldLayout, wallpaper: 'mist-coast', theme: 'dark' } as const
    await transact(['records'], 'readwrite', (store) => getResult(store('records').put(savedLayout, layoutKey)))
    const exported = await createBackup(oldLayout)
    expect(exported.layout).toEqual(savedLayout)

    const originalPut = IDBObjectStore.prototype.put
    const put = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(function (this: IDBObjectStore, value, key) {
      if (key === 'system.history') throw new Error('写入失败')
      return originalPut.call(this, value, key)
    })
    try {
      await expect(restoreBackup({ ...exported, layout: oldLayout, bookmarks: [],
        settings: { ...exported.settings, clock12: true }, recordHistory: false })).rejects.toThrow('写入失败')
    } finally { put.mockRestore() }
    expect(await createBackup(oldLayout)).toEqual(exported)
  })

  it('uses stable IDs, supports pause, and clears records without re-enabling recording', async () => {
    await recordOpen({ kind: 'bookmark', id: 'legacy-1' })
    await recordOpen({ kind: 'bookmark', id: 'legacy-1' })
    await recordHistory(false)
    await recordOpen({ kind: 'entry', id: 'onestep.weather:main' })
    expect((await getHistory()).entries).toMatchObject([{ kind: 'bookmark', id: 'legacy-1' }])
    await clearHistory()
    expect(await getHistory()).toEqual({ enabled: false, entries: [] })
  })
})



describe('窗口会话与多任务', () => {
  it('restores the same floating and desktop positions with independent retention and pins', async () => {
    const pinia = createPinia()
    const workspace = useWorkspace(pinia)
    const marketPin = { kind: 'entry', key: marketKey } as const
    try {
      workspace.open(collectionApp, { x: 40, y: 50 })
      workspace.open(marketKey, { x: 75, y: 80 })
      workspace.togglePin(marketPin)
      workspace.toggleRetained(collectionApp)
      workspace.move(collectionApp, { x: 45, y: 60 }, false)
      workspace.setFloating(collectionApp, true, { x: 110, y: 127 })
      workspace.move(collectionApp, { x: 100, y: 140 }, true)
      workspace.minimize(collectionApp)
      expect(workspace.activeKey).toBe(marketKey)
      workspace.open(collectionApp, { x: 1, y: 1 })
      expect(workspace.windows.filter((item) => item.key === collectionApp)).toHaveLength(1)
      expect(workspace.windows.at(-1)).toMatchObject({
        key: collectionApp, minimized: false, retained: true, floating: true,
        x: 45, y: 60, floatPosition: { x: 100, y: 140 },
      })
      workspace.setFloating(collectionApp, false)
      workspace.setFloating(collectionApp, true, { x: 1, y: 1 })
      workspace.closeUnretained()
      expect(workspace.windows).toMatchObject([{ key: collectionApp, floatPosition: { x: 100, y: 140 } }])
      expect(workspace.isPinned(marketPin)).toBe(true)
      await workspace.waitForLayout()
    } finally {
      disposePinia(pinia)
    }
  })

  it.each([[4, -40, true], [52, -45, false], [0, -19, false], [0, 80, false]])(
    'only accepts a sufficiently upward gesture (%d, %d)',
    (x, y, opens) => { expect(isUpwardGesture(x, y, 34)).toBe(opens) },
  )
})
