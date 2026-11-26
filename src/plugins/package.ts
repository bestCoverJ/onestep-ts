import { valid } from 'semver'
import { parseUniqueJSON5 } from './json5'
import { readArchive } from './zip'

export interface LinkAction { label: string; url: string }
export type PluginBlock =
  | { type: 'text'; text: string }
  | { type: 'links'; items: LinkAction[] }
  | ({ type: 'button' } & LinkAction)
export interface OpenView { id: string; title: string; blocks: PluginBlock[] }
export interface OpenEntry { id: string; label: string; view: string }
export interface OpenWidget extends OpenEntry { openEntry: string }
export interface PluginManifest {
  id: string
  name: string
  version: string
  apiVersion: 1
  description?: string
  publisher?: string
  icon?: string
  permissions: { openUrl: string[] }
  contributes: { launcher: OpenEntry[]; views: OpenView[]; widgets: OpenWidget[] }
}
export interface PluginPackage {
  manifest: PluginManifest
  assets: Record<string, Blob>
  digest: string
}

function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

function fields(value: unknown, allowed: string[], label: string): Record<string, unknown> {
  requireValue(value && typeof value === 'object' && !Array.isArray(value), label + '应为对象。')
  requireValue(Object.keys(value).every((key) => allowed.includes(key)), label + '包含不支持的字段。')
  return value as Record<string, unknown>
}

function string(value: unknown, label: string, max: number) {
  requireValue(typeof value === 'string' && value.trim() && value.length <= max, label + '无效。')
  return value
}

function optionalString(value: unknown, label: string, max: number) {
  return value === undefined ? undefined : string(value, label, max)
}

function list(value: unknown, label: string, max: number): unknown[] {
  requireValue(Array.isArray(value) && value.length <= max, label + '不是有效列表或超过数量限制。')
  return value
}

function positiveId(value: unknown) {
  const id = string(value, '入口或视图 ID', 48)
  requireValue(/^[a-z][a-z0-9-]*$/.test(id), '入口或视图 ID 格式无效。')
  return id
}

function uniqueIds<T extends { id: string }>(items: T[]): T[] {
  requireValue(new Set(items.map((item) => item.id)).size === items.length, '入口、视图或卡片 ID 重复。')
  return items
}

export function httpsTarget(value: unknown): URL | undefined {
  if (typeof value !== 'string' || !value.startsWith('https://') || /[\s\\]/u.test(value)) return
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url
  } catch {
    return
  }
  return undefined
}

function parseLink(raw: Record<string, unknown>, allowed: string[]): LinkAction {
  const label = string(raw.label, '链接标签', 80)
  const url = httpsTarget(string(raw.url, '链接网址', 2048))
  requireValue(url && allowed.includes(url.origin), '链接需要 HTTPS 及匹配的来源权限。')
  return { label, url: url.href }
}

function parseBlock(value: unknown, allowed: string[]): PluginBlock {
  const block = fields(value, ['type', 'text', 'items', 'label', 'url'], '视图内容')
  switch (block.type) {
    case 'text': {
      fields(block, ['type', 'text'], '文本')
      return { type: 'text', text: string(block.text, '文本', 4000) }
    }
    case 'links': {
      fields(block, ['type', 'items'], '链接列表')
      return { type: 'links', items: list(block.items, '链接', 24)
        .map((item) => parseLink(fields(item, ['label', 'url'], '链接'), allowed)) }
    }
    case 'button':
      fields(block, ['type', 'label', 'url'], '操作按钮')
      return { type: 'button', ...parseLink(block, allowed) }
    default:
      throw new Error('视图使用了不支持的内容类型。')
  }
}

function entry(value: unknown, widget: true): OpenWidget
function entry(value: unknown, widget: false): OpenEntry
function entry(value: unknown, widget: boolean) {
  const raw = fields(value, widget ? ['id', 'label', 'view', 'openEntry'] : ['id', 'label', 'view'], '启动项或卡片')
  const item = { id: positiveId(raw.id), label: string(raw.label, '启动项或卡片名称', 48), view: positiveId(raw.view) }
  return widget ? { ...item, openEntry: positiveId(raw.openEntry ?? raw.id) } : item
}

export function parseManifest(input: string): PluginManifest {
  const source = fields(parseUniqueJSON5(input), [
    'id', 'name', 'version', 'apiVersion', 'description', 'publisher', 'icon', 'permissions', 'contributes',
  ], '插件清单')
  const id = string(source.id, '插件 ID', 120)
  requireValue(/^(?:[a-z][a-z0-9-]*\.)+[a-z][a-z0-9-]*$/.test(id) && !id.startsWith('onestep.'), '插件 ID 格式无效或属于系统保留空间。')
  const version = string(source.version, '插件版本', 64)
  requireValue(valid(version) && version === version.trim() && /^\d+\.\d+\.\d+/.test(version), '插件版本须符合 SemVer。')
  requireValue(source.apiVersion === 1, '仅支持接口版本 1。')

  const permissions = fields(source.permissions ?? {}, ['openUrl'], '权限')
  const openUrl = list(permissions.openUrl ?? [], '跳转来源', 16).map((origin) => {
    const url = httpsTarget(origin)
    requireValue(url && url.pathname === '/' && !url.search && !url.hash
      && (origin === url.origin || origin === url.origin + '/'), '跳转权限需要规范的 HTTPS 来源。')
    return url.origin
  })
  requireValue(new Set(openUrl).size === openUrl.length, '跳转来源重复。')
  const contributes = fields(source.contributes, ['launcher', 'views', 'widgets'], '入口与视图')
  const launcher = uniqueIds(list(contributes.launcher ?? [], '启动项', 16).map((item) => entry(item, false)))
  const views = uniqueIds(list(contributes.views, '视图', 32).map((item) => {
    const view = fields(item, ['id', 'title', 'blocks'], '视图')
    return { id: positiveId(view.id), title: string(view.title, '视图标题', 80),
      blocks: list(view.blocks, '视图内容', 24).map((block) => parseBlock(block, openUrl)) }
  }))
  const widgets = uniqueIds(list(contributes.widgets ?? [], '卡片', 16).map((item) => entry(item, true)))
  requireValue(launcher.length || widgets.length, '至少需要一个启动项或卡片。')
  requireValue([...launcher, ...widgets].every((item) => views.some((view) => view.id === item.view)), '视图引用不存在。')
  requireValue(widgets.every((widget) => launcher.some((item) => item.id === widget.openEntry)
    || widget.openEntry === widget.id), '卡片启动项引用不存在。')
  return {
    id, version, apiVersion: 1, name: string(source.name, '插件名称', 64),
    description: optionalString(source.description, '描述', 400),
    publisher: optionalString(source.publisher, '发布者', 80),
    icon: optionalString(source.icon, '图标路径', 240),
    permissions: { openUrl }, contributes: { launcher, views, widgets },
  }
}

function imageInfo(path: string, bytes: Uint8Array) {
  const extension = path.split('.').pop()?.toLowerCase()
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const signature = (start: number, expected: number[]) => expected.every((byte, index) => bytes[start + index] === byte)
  const ascii = (start: number, text: string) => [...text].every((character, index) => bytes[start + index] === character.charCodeAt(0))
  if (extension === 'png' && bytes.length >= 33
    && signature(0, [137, 80, 78, 71, 13, 10, 26, 10]) && ascii(12, 'IHDR') && view.getUint32(8) === 13
    && ascii(bytes.length - 8, 'IEND')) {
    return { type: 'image/png', width: view.getUint32(16), height: view.getUint32(20) }
  }
  if ((extension === 'jpg' || extension === 'jpeg') && signature(0, [255, 216, 255])
    && signature(bytes.length - 2, [255, 217])) {
    let index = 2
    while (index + 3 < bytes.length && bytes[index++] === 255) {
      while (bytes[index] === 255) index++
      const marker = bytes[index++]
      if (index + 2 > bytes.length || marker === 0xda) break
      const length = view.getUint16(index)
      if (length < 2 || index + length > bytes.length) break
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker) && length >= 8) {
        return { type: 'image/jpeg', width: view.getUint16(index + 5), height: view.getUint16(index + 3) }
      }
      index += length
    }
  }
  if (extension === 'webp' && bytes.length >= 25 && ascii(0, 'RIFF') && ascii(8, 'WEBP')
    && view.getUint32(4, true) === bytes.length - 8) {
    const length = view.getUint32(16, true)
    if (length <= bytes.length - 20) {
      if (length >= 10 && ascii(12, 'VP8X')) {
        const uint24 = (index: number) => bytes[index] + 256 * bytes[index + 1] + 65536 * bytes[index + 2]
        return { type: 'image/webp', width: uint24(24) + 1, height: uint24(27) + 1 }
      }
      if (length >= 5 && ascii(12, 'VP8L') && bytes[20] === 0x2f) {
        const dimensions = view.getUint32(21, true)
        return { type: 'image/webp', width: (dimensions & 0x3fff) + 1, height: ((dimensions >>> 14) & 0x3fff) + 1 }
      }
      if (length >= 10 && ascii(12, 'VP8 ') && signature(23, [0x9d, 0x01, 0x2a])) {
        return { type: 'image/webp', width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
      }
    }
  }
  throw new Error('不支持的素材或素材内容与扩展名不符。')
}

export async function sha256(bytes: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('')
}

export async function inspectPackage(name: string, bytes: ArrayBuffer, signal?: AbortSignal): Promise<PluginPackage> {
  requireValue(name.toLowerCase().endsWith('.onestep.zip'), '请选择 .onestep.zip 插件包。')
  const files = await readArchive(bytes, signal)
  const entryFile = files.get('plugin.json5')
  requireValue(entryFile, 'ZIP 根目录缺少 plugin.json5。')
  const manifest = parseManifest(new TextDecoder('utf-8', { fatal: true }).decode(entryFile))
  const assets: Record<string, Blob> = {}
  for (const [path, content] of files) {
    signal?.throwIfAborted()
    if (path === 'plugin.json5') continue
    const { type, width, height } = imageInfo(path, content)
    requireValue(width > 0 && height > 0 && width <= 2048 && height <= 2048, '图片尺寸超出 2048 × 2048 限制。')
    const blob = new Blob([content], { type })
    if (typeof createImageBitmap === 'function') {
      const image = await createImageBitmap(blob).catch(() => { throw new Error('图片素材已损坏。') })
      image.close()
    }
    assets[path] = blob
  }
  requireValue(!manifest.icon || Object.hasOwn(assets, manifest.icon), '清单引用的图标不存在。')
  return { manifest, assets, digest: await sha256(bytes) }
}
