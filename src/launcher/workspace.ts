import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { bookmarkKey as bookmarkRecordKey } from '@/plugins/bookmarks'
import type { BookmarkRecord } from '@/plugins/bookmarks'
import { emptyDesktop, isSurfaceKey, migrateDesktop, placeDesktopItem, validateDesktop, widgetSizes } from './desktopLayout'
import type { DesktopItem, DesktopLayout } from './desktopLayout'
import type { SurfaceKey, WindowSize, EntryTarget } from './contract'
import type { SettingsTarget } from './settingsNavigation'
import { localPlugins, registerInstalled, systemApps, systemWidgets } from './registry'
import { wallpapers } from './appearance'
import type { ThemePreference, Transparency, Wallpaper } from './appearance'
import { changed, getResult, readAll, subscribe, transact } from '@/plugins/database'
import type { InstalledPlugin } from '@/plugins/installed'

interface Point {
  x: number
  y: number
}

export interface WorkspaceWindow extends Point {
  target?: EntryTarget
  dirty?: boolean
  contentHeight?: number
  key: SurfaceKey
  minimized: boolean
  maximized: boolean
  floating: boolean
  floatPosition?: Point
  size?: WindowSize
  retained: boolean
  order: number
}

export interface PinnedSurface {
  kind: 'entry' | 'widget'
  key: SurfaceKey
}

export interface WorkspacePreferences {
  version: 2
  wallpaper: Wallpaper
  transparency: Transparency
  pins: PinnedSurface[]
  disabledPlugins: string[]
  theme: ThemePreference
  desktop: DesktopLayout
}
interface InstalledRegistration {
  digest: string
  registration: ReturnType<typeof registerInstalled>
}

const legacyStorageKey = 'onestep.workspace'
export const legacyLayoutKey = 'workspace.layout'
const storageKey = 'onestep.workspace.v2'
export const layoutKey = 'workspace.layout.v2'
const defaultPreferences: WorkspacePreferences = {
  version: 2,
  wallpaper: 'blue-dunes',
  transparency: 'standard',
  pins: [],
  disabledPlugins: [],
  theme: 'system',
  desktop: emptyDesktop(),
}

function isPin(value: unknown): value is PinnedSurface {
  if (!value || typeof value !== 'object' || !('kind' in value) || !('key' in value)) return false
  return (value.kind === 'entry' || value.kind === 'widget')
    && isSurfaceKey(value.key)
}

function samePin(left: PinnedSurface, right: PinnedSurface) {
  return left.kind === right.kind && left.key === right.key
}

export function validatePreferences(raw: unknown): WorkspacePreferences {
  const data = raw as (Omit<Partial<WorkspacePreferences>, 'version'> & { version?: number }) | null
  if ((data?.version !== 1 && data?.version !== 2) || !Array.isArray(data.pins) || !data.pins.every(isPin)
    || data.pins.length > 400 || !Array.isArray(data.disabledPlugins) || data.disabledPlugins.length > 100
    || !data.disabledPlugins.every((id) => typeof id === 'string' && id.length <= 120)
    || (data.theme !== 'dark' && data.theme !== 'light' && data.theme !== 'system')) {
    throw new Error('工作区布局或主题无效。')
  }
  const wallpaper = data.version === 1 ? defaultPreferences.wallpaper : data.wallpaper
  const transparency = data.version === 1 ? defaultPreferences.transparency : data.transparency
  if (!wallpaper || !Object.hasOwn(wallpapers, wallpaper)
    || (transparency !== 'low' && transparency !== 'standard' && transparency !== 'high')) {
    throw new Error('工作区壁纸或透明度无效。')
  }
  const pins = data.pins.filter((pin, index, all) => all.findIndex((saved) => samePin(saved, pin)) === index)
  const desktop = data.desktop === undefined
    ? migrateDesktop(pins.filter((pin) => pin.kind === 'widget').map((pin) => pin.key))
    : validateDesktop(data.desktop)
  return {
    version: 2,
    desktop,
    wallpaper,
    transparency,
    pins: pins.filter((pin) => pin.kind === 'entry').map(({ kind, key }) => ({ kind, key })),
    disabledPlugins: [...new Set(data.disabledPlugins)].filter((id) => localPlugins.some((plugin) => plugin.id === id)),
    theme: data.theme,
  }
}

function readPreferences(): WorkspacePreferences {
  try {
    const raw = window.localStorage.getItem(storageKey) ?? window.localStorage.getItem(legacyStorageKey)
    if (!raw) return structuredClone(defaultPreferences)
    return validatePreferences(JSON.parse(raw))
  } catch {
    return structuredClone(defaultPreferences)
  }
}

export const useWorkspace = defineStore('workspace', () => {
  const preferences = ref(readPreferences())
  const windows = ref<WorkspaceWindow[]>([])
  let nextWindowOrder = 0
  const launcherFront = ref(false)
  const desktopFront = ref(true)
  const settingsTarget = shallowRef<SettingsTarget>()
  const installedTarget = shallowRef<{ pluginId?: string }>()
  const installed = shallowRef<InstalledPlugin[]>([])
  const registryError = ref('')
  const layoutError = ref('')
  const registry = shallowRef(new Map<string, InstalledRegistration>())
  const enabledRegistrations = computed(() => installed.value.flatMap((plugin) => {
    const item = registry.value.get(plugin.manifest.id)
    return plugin.enabled && item ? [item.registration] : []
  }))
  const allApps = computed(() => [...systemApps, ...Array.from(registry.value.values()).flatMap((item) => item.registration.apps)])
  const apps = computed(() => [...systemApps, ...enabledRegistrations.value.flatMap((item) => item.apps)])
  const widgets = computed(() => [...systemWidgets, ...enabledRegistrations.value.flatMap((item) => item.widgets)])
  const availableApps = computed(() =>
    apps.value.filter((app) => !preferences.value.disabledPlugins.includes(app.pluginId)),
  )
  const availableWidgets = computed(() =>
    widgets.value.filter((widget) => !preferences.value.disabledPlugins.includes(widget.pluginId)),
  )
  const allWidgets = computed(() => [...systemWidgets, ...Array.from(registry.value.values()).flatMap((item) => item.registration.widgets)])
  const visiblePins = computed(() => [
    ...preferences.value.pins.filter((pin) => availableApps.value.some((item) => item.key === pin.key)),
    ...[...new Set(preferences.value.desktop.pages.flatMap((page) => page.items
      .filter((item) => item.kind === 'widget').map((item) => item.key)))]
      .flatMap((key) => isSurfaceKey(key) && availableWidgets.value.some((item) => item.key === key)
        ? [{ kind: 'widget' as const, key }] : []),
  ])
  const activeKey = computed(() => launcherFront.value || desktopFront.value ? undefined
    : windows.value.filter((item) => !item.minimized).at(-1)?.key)

  let refreshVersion = 0
  async function refreshInstalled() {
    const version = ++refreshVersion
    try {
      const results = await readAll<InstalledPlugin>('plugins')
      if (version !== refreshVersion) return
      const next = new Map<string, InstalledRegistration>()
      const replaced = new Set<string>()
      for (const plugin of results) {
        const id = plugin.manifest.id
        const previous = registry.value.get(id)
        if (previous?.digest === plugin.digest) next.set(id, previous)
        else {
          next.set(id, { digest: plugin.digest, registration: registerInstalled(plugin) })
          if (previous) replaced.add(id)
        }
      }
      registry.value = next
      installed.value = results
      windows.value = windows.value.filter((item) => availableApps.value.some((entry) =>
        entry.key === item.key && !replaced.has(entry.pluginId)))
      registryError.value = ''
    } catch {
      if (version === refreshVersion) registryError.value = '无法读取已安装插件。'
    }
  }

  const stopRegistry = subscribe('plugins', () => { void refreshInstalled() })
  onScopeDispose(stopRegistry)

  let applyingLayout = false
  let layoutVersion = 0
  let layoutWrites = Promise.resolve()
  const writeMirror = (value: WorkspacePreferences) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(value))
    } catch {
      // The mirror only speeds up first paint. IndexedDB is authoritative.
    }
  }

  const snapshot = (value: WorkspacePreferences) => JSON.parse(JSON.stringify(value)) as WorkspacePreferences
  let lastPreferences = snapshot(preferences.value)
  const preferenceFields = ['wallpaper', 'transparency', 'pins', 'theme', 'disabledPlugins'] as const

  function queueLayout(update: (current: WorkspacePreferences) => WorkspacePreferences, unpin: string[] = [], repin: string[] = []) {
    const changedPins = new Map([...unpin.map((id) => [id, false] as const), ...repin.map((id) => [id, true] as const)])
    const job = layoutWrites.then(async () => {
      const next = await transact(['records'], 'readwrite', async (store) => {
        const records = store('records')
        const raw = await getResult<unknown>(records.get(layoutKey)) ?? await getResult<unknown>(records.get(legacyLayoutKey))
        const value = update(raw === undefined ? readPreferences() : validatePreferences(raw))
        await getResult(records.put(value, layoutKey))
        if (changedPins.size) {
          const stored = await getResult<BookmarkRecord[] | undefined>(records.get(bookmarkRecordKey)) ?? []
          await getResult(records.put(stored.map((row) => changedPins.has(row.id) ? { ...row, pinned: changedPins.get(row.id)! } : row), bookmarkRecordKey))
        }
        return value
      })
      writeMirror(next)
      if (changedPins.size) changed('bookmarks')
      changed('layout')
    })
    layoutWrites = job.catch(() => {})
    return job
  }

  watch(preferences, (updated) => {
    const next = snapshot(updated)
    const previous = lastPreferences
    lastPreferences = next
    if (applyingLayout) return
    const fields = preferenceFields.filter((field) => JSON.stringify(next[field]) !== JSON.stringify(previous[field]))
    if (!fields.length) return
    layoutVersion++
    const patch = Object.fromEntries(fields.map((field) => [field, next[field]]))
    void queueLayout((current) => ({ ...current, ...patch })).catch(() => {
      layoutError.value = '无法同步布局。本标签页仍可使用当前布局。'
    })
  }, { deep: true, flush: 'sync' })

  async function commitDesktop(layout: DesktopLayout, expected = preferences.value.desktop, unpin: string[] = [], repin: string[] = []) {
    try {
      const value = validateDesktop(layout)
      const previous = JSON.stringify(validateDesktop(expected))
      await queueLayout((current) => {
        if (JSON.stringify(current.desktop) !== previous) throw new Error('桌面已在另一个标签页变更，请重新操作。')
        return { ...current, desktop: value }
      }, unpin, repin)
      await refreshLayout()
      return true
    } catch (cause) {
      layoutError.value = cause instanceof Error ? cause.message : '无法保存桌面，请重试。'
      return false
    }
  }

  async function refreshLayout() {
    const version = ++layoutVersion
    await layoutWrites
    try {
      const data = await transact(['records'], 'readonly', async (store) => {
        const records = store('records')
        return await getResult<unknown>(records.get(layoutKey)) ?? await getResult<unknown>(records.get(legacyLayoutKey))
      })
      if (version !== layoutVersion) return
      if (data !== undefined) {
        const normalized = validatePreferences(data)
        if (!(data as Partial<WorkspacePreferences>).desktop) {
          applyLayout(normalized, false)
          await queueLayout((current) => current)
          return
        }
        applyLayout(normalized)
      }
      layoutError.value = ''
    } catch {
      if (version === layoutVersion) layoutError.value = '无法读取或迁移工作区布局。'
    }
  }

  const stopLayout = subscribe('layout', () => { void refreshLayout() })
  onScopeDispose(stopLayout)

  function focus(key: SurfaceKey) {
    const index = windows.value.findIndex((item) => item.key === key)
    if (index < 0 || activeKey.value === key) return
    const [target] = windows.value.splice(index, 1)
    target.minimized = false
    windows.value.push(target)
    launcherFront.value = false
    desktopFront.value = false
  }

  function open(key: SurfaceKey, initialPosition: Point) {
    if (!availableApps.value.some((entry) => entry.key === key)) return false
    if (!windows.value.some((item) => item.key === key)) {
      windows.value.push({
        ...initialPosition, key, minimized: false, maximized: false, floating: false,
        retained: false, order: nextWindowOrder++,
      })
    }
    focus(key)
    return true
  }

  function showLauncher() {
    launcherFront.value = true
  }

  function hideLauncher() {
    launcherFront.value = false
  }

  function showDesktop() {
    hideLauncher()
    desktopFront.value = true
  }

  function close(key: SurfaceKey) {
    windows.value = windows.value.filter((item) => item.key !== key)
  }

  function closeUnretained() {
    windows.value = windows.value.filter((item) => item.retained)
  }

  function toggleRetained(key: SurfaceKey) {
    const target = windows.value.find((item) => item.key === key)
    if (target) target.retained = !target.retained
  }

  function setFloating(key: SurfaceKey, floating: boolean, initialPosition?: Point) {
    const target = windows.value.find((item) => item.key === key)
    if (!target) return
    target.floating = floating
    target.floatPosition ??= initialPosition
    focus(key)
  }

  function minimize(key: SurfaceKey) {
    const target = windows.value.find((item) => item.key === key)
    if (!target) return
    target.minimized = true
  }

  function maximize(key: SurfaceKey) {
    const target = windows.value.find((item) => item.key === key)
    if (!target) return
    target.maximized = !target.maximized
    focus(key)
  }

  function move(key: SurfaceKey, position: Point, compact: boolean) {
    const target = windows.value.find((item) => item.key === key)
    if (!target) return
    if (compact) {
      if (target.floating) target.floatPosition = position
    } else if (!target.maximized) Object.assign(target, position)
  }

  function resize(key: SurfaceKey, size: WindowSize) {
    const target = windows.value.find((item) => item.key === key)
    if (target && !target.maximized) target.size = size
  }

  function isPinned(pin: PinnedSurface) {
    return pin.kind === 'widget'
      ? preferences.value.desktop.pages.some((page) => page.items.some((item) => item.kind === 'widget' && item.key === pin.key))
      : preferences.value.pins.some((item) => samePin(item, pin))
  }

  async function togglePin(pin: PinnedSurface) {
    if (pin.kind === 'widget') {
      const layout = validateDesktop(preferences.value.desktop)
      if (isPinned(pin)) {
        for (const page of layout.pages) page.items = page.items.filter((item) => item.kind !== 'widget' || item.key !== pin.key)
      } else {
        const page = layout.pages.find((item) => item.id === layout.activePageId)!
        const draft: Omit<DesktopItem, 'desktop' | 'mobile'> = { id: crypto.randomUUID(), kind: 'widget',
          key: pin.key, size: widgetSizes(pin.key)[0], options: {} }
        const item = placeDesktopItem(page.items, draft)
        if (!item) {
          layoutError.value = '当前页面没有可放置的空位。'
          return
        }
        page.items.push(item)
      }
      await commitDesktop(layout)
      return
    }
    const pins = preferences.value.pins
    const index = pins.findIndex((item) => samePin(item, pin))
    if (index === -1) pins.push(pin)
    else pins.splice(index, 1)
  }

  function movePin(pin: PinnedSurface, offset: -1 | 1) {
    if (pin.kind !== 'entry') return
    const visible = visiblePins.value.filter((item) => item.kind === pin.kind)
    const index = visible.findIndex((item) => samePin(item, pin))
    const target = visible[index + offset]
    if (index < 0 || !target) return
    const pins = [...preferences.value.pins]
    const from = pins.findIndex((item) => samePin(item, pin))
    const to = pins.findIndex((item) => samePin(item, target))
    pins[from] = target
    pins[to] = pin
    preferences.value.pins = pins
  }

  function isPluginEnabled(id: string) {
    return !preferences.value.disabledPlugins.includes(id)
  }

  function setPluginEnabled(id: string, enabled: boolean) {
    if (!localPlugins.some((plugin) => plugin.id === id) || enabled === isPluginEnabled(id)) return
    if (enabled) preferences.value.disabledPlugins = preferences.value.disabledPlugins.filter((saved) => saved !== id)
    else {
      preferences.value.disabledPlugins.push(id)
      const keys = new Set(systemApps.filter((entry) => entry.pluginId === id).map((entry) => entry.key))
      windows.value = windows.value.filter((item) => !keys.has(item.key))
    }
  }

  function setTheme(theme: ThemePreference) {
    preferences.value.theme = theme
  }

  function setWallpaper(wallpaper: Wallpaper) {
    preferences.value.wallpaper = wallpaper
  }

  function setTransparency(transparency: Transparency) {
    preferences.value.transparency = transparency
  }

  function applyLayout(value: WorkspacePreferences, mirror = true) {
    applyingLayout = true
    try { preferences.value = value } finally { applyingLayout = false }
    if (mirror) writeMirror(value)
    const keys = new Set(availableApps.value.map((app) => app.key))
    windows.value = windows.value.filter((item) => keys.has(item.key))
  }

  return {
    preferences, windows, launcherFront, desktopFront, settingsTarget, installedTarget,
    allApps, availableApps, allWidgets, availableWidgets, visiblePins, activeKey,
    installed, registryError, refreshInstalled, layoutError, refreshLayout, commitDesktop, waitForLayout: () => layoutWrites,
    focus, open, showLauncher, hideLauncher, showDesktop, close, closeUnretained, toggleRetained, setFloating, minimize, maximize, move, resize, isPinned, togglePin, movePin,
    isPluginEnabled, setPluginEnabled, setTheme, setWallpaper, setTransparency,
  }
})
