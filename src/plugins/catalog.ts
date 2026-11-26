import { valid } from 'semver'
import { inspectPackage, sha256 } from './package'
import { archiveLimit, readCappedResponse } from './zip'

export interface CatalogEntry {
  id: string
  name: string
  version: string
  description: string
  publisher: string
  package: string
  sha256: string
}

function catalogURL(path: string) {
  return new URL(import.meta.env.BASE_URL + 'plugin-catalog/' + path, window.location.href)
}

function isEntry(value: unknown): value is CatalogEntry {
  const item = value as Partial<CatalogEntry> | null
  return !!item && typeof item.id === 'string' && item.id.length <= 120
    && typeof item.name === 'string' && item.name.length <= 64
    && typeof item.version === 'string' && !!valid(item.version)
    && typeof item.publisher === 'string' && item.publisher.length <= 80
    && typeof item.description === 'string' && item.description.length <= 400
    && typeof item.sha256 === 'string' && /^[a-f0-9]{64}$/.test(item.sha256)
    && typeof item.package === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,90}\.onestep\.zip$/.test(item.package)
}

async function fetchAsset(path: string, signal: AbortSignal) {
  return fetch(catalogURL(path), {
    credentials: 'omit', redirect: 'error', cache: 'no-cache',
    signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
  })
}

export async function getCatalog(signal: AbortSignal) {
  const response = await fetchAsset('index.json', signal)
  const body = await readCappedResponse(response, 128 * 1024)
  const data: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body))
  if (!Array.isArray(data) || data.length > 64 || !data.every(isEntry)
    || new Set(data.map((item) => item.id)).size !== data.length) {
    throw new Error('精选目录格式无效。')
  }
  return data
}

export async function downloadCatalogPlugin(entry: CatalogEntry, signal: AbortSignal) {
  const response = await fetchAsset(entry.package, signal)
  const bytes = await readCappedResponse(response, archiveLimit)
  if (await sha256(bytes) !== entry.sha256) throw new Error('精选包校验值不匹配。')
  const plugin = await inspectPackage(entry.package, bytes, signal)
  if (plugin.manifest.id !== entry.id || plugin.manifest.version !== entry.version) {
    throw new Error('精选包的 ID 或版本与目录不一致。')
  }
  return plugin
}
