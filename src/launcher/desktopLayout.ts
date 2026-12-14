import { validCity } from '@/plugins/settings'
import type { City } from '@/plugins/settings'
import type { BookmarkRecord } from '@/plugins/bookmarks'
import type { SurfaceKey } from './contract'

export const desktopColumns = { desktop: 11, mobile: 4 } as const
export const maxDesktopPages = 16
const maxRows = 60
const homePage = 'desktop-home'

export const desktopSizes = {
  icon: { columns: 1, rows: 1, label: '单格' },
  tile: { columns: 2, rows: 1, label: '横卡' },
  square: { columns: 2, rows: 2, label: '方卡' },
  strip: { columns: 4, rows: 1, label: '通栏短卡' },
  wide: { columns: 4, rows: 2, label: '宽卡' },
} as const

export type DesktopSize = keyof typeof desktopSizes
export type DesktopViewport = keyof typeof desktopColumns
export type DesktopCell = { x: number; y: number }
export type WidgetOptions = { clockFace?: 'analog' | 'digital'; group?: string; clock12?: boolean; city?: City; limit?: number }

export interface DesktopItem {
  id: string
  kind: 'widget' | 'entry' | 'bookmark'
  key: string
  name?: string
  size: DesktopSize
  desktop: DesktopCell
  mobile: DesktopCell
  options?: WidgetOptions
}

export interface DesktopPage { id: string; items: DesktopItem[] }
export interface DesktopLayout { pages: DesktopPage[]; activePageId: string }

export function emptyDesktop(): DesktopLayout {
  return { pages: [{ id: homePage, items: [] }], activePageId: homePage }
}

export function widgetType(key: string) {
  if (key === 'onestep.clock:shortcut') return 'clock'
  if (key === 'onestep.weather:shortcut') return 'weather'
  if (key === 'onestep.quote:shortcut') return 'quote'
  if (key === 'onestep.recent:shortcut') return 'recent'
  if (key === 'onestep.search:shortcut') return 'search'
  if (key === 'onestep.bookmarks:shortcut') return 'bookmarks'
  return 'generic'
}

export function widgetSizes(key: string): DesktopSize[] {
  switch (widgetType(key)) {
    case 'search':
    case 'bookmarks': return ['wide', 'square', 'tile']
    case 'clock':
    case 'weather': return ['square', 'wide']
    case 'quote': return ['strip', 'wide']
    case 'recent': return ['wide', 'strip']
    default: return ['tile', 'square']
  }
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('桌面布局格式无效。')
  return value as Record<string, unknown>
}

export function isSurfaceKey(key: unknown): key is SurfaceKey {
  return typeof key === 'string' && key.length <= 240 && /^[^:\s]+:[^:\s]+$/.test(key)
}

function validId(id: unknown): id is string {
  return typeof id === 'string' && id.length <= 255 && /^[a-z0-9:._-]+$/i.test(id)
}

export function widgetOptions(key: string, value: unknown): WidgetOptions {
  if (value === undefined) return {}
  const data = object(value)
  const type = widgetType(key)
  for (const name of Object.keys(data)) {
    if ((name === 'clockFace' && type === 'clock' && (data.clockFace === 'analog' || data.clockFace === 'digital'))
      || (name === 'group' && type === 'bookmarks' && typeof data.group === 'string' && data.group.length <= 256)
      || (name === 'clock12' && type === 'clock' && typeof data.clock12 === 'boolean')
      || (name === 'city' && type === 'weather' && validCity(data.city))
      || (name === 'limit' && type === 'recent' && (data.limit === 1 || data.limit === 2 || data.limit === 3))) continue
    throw new Error('小组件实例选项无效。')
  }
  const options: WidgetOptions = {}
  if (typeof data.group === 'string') options.group = data.group
  if (data.clockFace === 'analog' || data.clockFace === 'digital') options.clockFace = data.clockFace
  if (typeof data.clock12 === 'boolean') options.clock12 = data.clock12
  if (validCity(data.city)) options.city = { label: data.city.label, latitude: data.city.latitude, longitude: data.city.longitude }
  if (typeof data.limit === 'number') options.limit = data.limit
  return options
}

export function fitsDesktop(items: DesktopItem[], size: DesktopSize, cell: DesktopCell, viewport: DesktopViewport, except?: string) {
  const { x, y } = cell
  const { columns, rows } = desktopSizes[size]
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0
    || x + columns > desktopColumns[viewport] || y + rows > maxRows) return false
  return !items.some((item) => {
    if (item.id === except) return false
    const slot = item[viewport]
    const span = desktopSizes[item.size]
    return x < slot.x + span.columns && x + columns > slot.x && y < slot.y + span.rows && y + rows > slot.y
  })
}

export function firstDesktopSlot(items: DesktopItem[], size: DesktopSize, viewport: DesktopViewport, except?: string): DesktopCell | undefined {
  for (let y = 0; y <= maxRows - desktopSizes[size].rows; y++) {
    for (let x = 0; x <= desktopColumns[viewport] - desktopSizes[size].columns; x++) {
      const cell = { x, y }
      if (fitsDesktop(items, size, cell, viewport, except)) return cell
    }
  }
  return undefined
}

export function placeDesktopItem(items: DesktopItem[], draft: Omit<DesktopItem, 'desktop' | 'mobile'>, original?: DesktopItem,
  target?: { viewport: DesktopViewport; cell: DesktopCell }): DesktopItem | undefined {
  const slot = (viewport: DesktopViewport) => {
    if (target?.viewport === viewport) return fitsDesktop(items, draft.size, target.cell, viewport, draft.id) ? target.cell : undefined
    const current = original?.[viewport]
    return current && fitsDesktop(items, draft.size, current, viewport, draft.id)
      ? current : firstDesktopSlot(items, draft.size, viewport, draft.id)
  }
  const desktop = slot('desktop')
  const mobile = slot('mobile')
  return desktop && mobile ? { ...draft, desktop, mobile } : undefined
}

export function cloneDesktop(layout: DesktopLayout): DesktopLayout {
  return JSON.parse(JSON.stringify(layout)) as DesktopLayout
}

export function migrateDesktop(keys: SurfaceKey[]) {
  const layout = emptyDesktop()
  for (const key of keys) {
    let page = layout.pages.at(-1)!
    const draft = { id: 'legacy:' + key, kind: 'widget' as const, key, size: widgetSizes(key)[0], options: {} }
    let item = placeDesktopItem(page.items, draft)
    if (!item) {
      if (layout.pages.length >= maxDesktopPages) throw new Error('历史小组件超过桌面容量。')
      page = { id: 'legacy-page-' + (layout.pages.length + 1), items: [] }
      layout.pages.push(page)
      item = placeDesktopItem(page.items, draft)
    }
    if (item) page.items.push(item)
  }
  return layout
}

export function includePinnedBookmarks(layout: DesktopLayout, bookmarks: readonly BookmarkRecord[]) {
  const pinned = new Set(bookmarks.filter((row) => row.pinned).map((row) => row.id))
  const existing = new Set(layout.pages.flatMap((page) => page.items.filter((item) => item.kind === 'bookmark').map((item) => item.key)))
  const missing = [...pinned].filter((id) => !existing.has(id))
  if (!missing.length && [...existing].every((id) => pinned.has(id))) return layout
  const projected = cloneDesktop(layout)
  for (const page of projected.pages) page.items = page.items.filter((item) => item.kind !== 'bookmark' || pinned.has(item.key))
  for (const id of missing) {
    const draft = { id: 'bookmark:' + id, kind: 'bookmark' as const, key: id, size: 'icon' as const }
    let placed = false
    for (const page of projected.pages) {
      const item = placeDesktopItem(page.items, draft)
      if (!item) continue
      page.items.push(item)
      placed = true
      break
    }
    if (!placed && projected.pages.length < maxDesktopPages) {
      projected.pages.push({ id: 'bookmark-page:' + id, items: [placeDesktopItem([], draft)!] })
    }
  }
  return projected
}

export function validateDesktop(raw: unknown): DesktopLayout {
  const data = object(raw)
  if (!Array.isArray(data.pages) || data.pages.length < 1 || data.pages.length > maxDesktopPages) {
    throw new Error('桌面页数量无效。')
  }
  const pages: DesktopPage[] = []
  const ids = new Set<string>()
  for (const rawPage of data.pages) {
    const page = object(rawPage)
    if (!validId(page.id) || pages.some((saved) => saved.id === page.id) || !Array.isArray(page.items)
      || page.items.length > maxRows * desktopColumns.mobile) throw new Error('桌面页格式无效。')
    const items: DesktopItem[] = []
    for (const rawItem of page.items) {
      const item = object(rawItem)
      const { id, key, kind, name, size } = item
      if (!validId(id) || ids.has(id) || (kind !== 'widget' && kind !== 'entry' && kind !== 'bookmark')
        || typeof key !== 'string' || (kind === 'bookmark' ? !/^[a-z0-9-]{1,100}$/.test(key) : !isSurfaceKey(key))
        || typeof size !== 'string' || !Object.hasOwn(desktopSizes, size)
        || (kind === 'widget' ? !widgetSizes(key).includes(size as DesktopSize) : size !== 'icon')
        || (name !== undefined && (typeof name !== 'string' || !name.trim() || name.length > 80))
        || (kind !== 'widget' && item.options !== undefined)) throw new Error('桌面项目格式无效。')
      const cell = (value: unknown) => {
        const point = object(value)
        return { x: Number.isInteger(point.x) ? point.x as number : -1, y: Number.isInteger(point.y) ? point.y as number : -1 }
      }
      const desktop = cell(item.desktop)
      const mobile = cell(item.mobile)
      const shape = size as DesktopSize
      if (!fitsDesktop(items, shape, desktop, 'desktop') || !fitsDesktop(items, shape, mobile, 'mobile')) {
        throw new Error('桌面项目位置重叠或超出网格。')
      }
      ids.add(id)
      items.push({ id, key, kind, size: shape, desktop, mobile,
        ...(name !== undefined ? { name } : {}), ...(kind === 'widget' ? { options: widgetOptions(key, item.options) } : {}) })
    }
    pages.push({ id: page.id, items })
  }
  const activePageId = pages.find((page) => page.id === data.activePageId)?.id
  if (!activePageId) throw new Error('当前桌面页不存在。')
  return { pages, activePageId }
}
