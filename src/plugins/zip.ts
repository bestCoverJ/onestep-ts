const MiB = 1024 * 1024
export const archiveLimit = 5 * MiB
export const manifestLimit = 128 * 1024
const expandedLimit = 20 * MiB
const maxFiles = 64
const utf8 = new TextDecoder('utf-8', { fatal: true })

interface Member {
  path: string
  offset: number
  size: number
  compressed: number
  flags: number
  method: number
  crc: number
}

function invalid(): never {
  throw new Error('ZIP 结构或校验值无效。')
}

function endOfDirectory(view: DataView) {
  for (let pos = view.byteLength - 22; pos >= Math.max(0, view.byteLength - 65557); pos--) {
    if (view.getUint32(pos, true) === 0x06054b50 && pos + 22 + view.getUint16(pos + 20, true) === view.byteLength) {
      return pos
    }
  }
  return invalid()
}

function safePath(path: string) {
  const parts = path.replace(/\/$/, '').split('/')
  const hasControlCharacter = Array.from(path).some((character) => character.charCodeAt(0) < 32 || character === '\u007f')
  if (path.length > 240 || /[\\:]/.test(path) || hasControlCharacter
    || parts.some((part) => !part || part === '.' || part === '..' || /[. ]$/.test(part))) {
    throw new Error('插件包包含无效路径。')
  }
  return parts.join('/').normalize('NFC').toLowerCase()
}

const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0)
  return value
})

function crc32(data: Uint8Array) {
  let crc = -1
  for (const byte of data) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
  return (crc ^ -1) >>> 0
}

async function expand(compressed: Uint8Array<ArrayBuffer>, member: Member, signal?: AbortSignal) {
  if (member.method === 0) {
    if (compressed.length !== member.size) return invalid()
    return compressed
  }
  let offset = 0
  const input = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      if (offset === compressed.length) controller.close()
      else {
        const chunk = compressed.subarray(offset, offset + 4096)
        offset += chunk.length
        controller.enqueue(chunk)
      }
    },
  })
  const reader = input.pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const result = new Uint8Array(member.size)
  let length = 0
  try {
    for (;;) {
      signal?.throwIfAborted()
      const { done, value } = await reader.read()
      if (done) break
      if (length + value.length > result.length) throw new Error('ZIP 解包超出声明大小。')
      result.set(value, length)
      length += value.length
    }
    if (length !== result.length) return invalid()
    return result
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export async function readArchive(bytes: ArrayBuffer, signal?: AbortSignal) {
  if (bytes.byteLength > archiveLimit) throw new Error('插件包最多 5 MiB。')
  signal?.throwIfAborted()
  const view = new DataView(bytes)
  const data = new Uint8Array(bytes)
  const u16 = (offset: number) => view.getUint16(offset, true)
  const u32 = (offset: number) => view.getUint32(offset, true)
  const end = endOfDirectory(view)
  const count = u16(end + 10)
  const start = u32(end + 16)
  if (!count || count > maxFiles) throw new Error('插件包最多包含 64 个条目。')
  if (u16(end + 4) || u16(end + 6) || u16(end + 8) !== count || start + u32(end + 12) !== end) return invalid()

  const paths = new Set<string>()
  const members: Member[] = []
  let cursor = start
  let total = 0
  for (let i = 0; i < count; i++) {
    if (cursor + 46 > end || u32(cursor) !== 0x02014b50 || u16(cursor + 34)) return invalid()
    const flags = u16(cursor + 8)
    const method = u16(cursor + 10)
    const crc = u32(cursor + 16)
    const compressed = u32(cursor + 20)
    const size = u32(cursor + 24)
    const nameEnd = cursor + 46 + u16(cursor + 28)
    const next = nameEnd + u16(cursor + 30) + u16(cursor + 32)
    if (next > end || flags & ~0x080e || (method !== 0 && method !== 8)
      || ((u32(cursor + 38) >>> 16) & 0xf000) === 0xa000) return invalid()
    const path = utf8.decode(data.subarray(cursor + 46, nameEnd))
    const normalized = safePath(path)
    if (paths.has(normalized)) throw new Error('插件包包含重复路径。')
    paths.add(normalized)
    if (path.endsWith('/') && size) return invalid()
    total += size
    if (total > expandedLimit || (path === 'plugin.json5' && size > manifestLimit)) {
      throw new Error('ZIP 解包内容或清单超过大小限制。')
    }
    members.push({ path, offset: u32(cursor + 42), size, compressed, flags, method, crc })
    cursor = next
  }
  if (cursor !== end) return invalid()

  const files = new Map<string, Uint8Array<ArrayBuffer>>()
  const ordered = members.sort((left, right) => left.offset - right.offset)
  for (const [index, member] of ordered.entries()) {
    signal?.throwIfAborted()
    const at = member.offset
    const boundary = ordered[index + 1]?.offset ?? start
    if (at + 30 > boundary || boundary > start || u32(at) !== 0x04034b50
      || u16(at + 6) !== member.flags || u16(at + 8) !== member.method) return invalid()
    const nameEnd = at + 30 + u16(at + 26)
    const content = nameEnd + u16(at + 28)
    const contentEnd = content + member.compressed
    if (contentEnd > boundary || utf8.decode(data.subarray(at + 30, nameEnd)) !== member.path) return invalid()
    if (member.flags & 8) {
      const length = boundary - contentEnd
      if (length !== 12 && length !== 16) return invalid()
      if (length === 16 && u32(contentEnd) !== 0x08074b50) return invalid()
      if (u32(boundary - 12) !== member.crc || u32(boundary - 8) !== member.compressed
        || u32(boundary - 4) !== member.size) return invalid()
    } else if (contentEnd !== boundary || u32(at + 14) !== member.crc
      || u32(at + 18) !== member.compressed || u32(at + 22) !== member.size) return invalid()
    const result = await expand(data.subarray(content, contentEnd), member, signal)
    if (crc32(result) !== member.crc) return invalid()
    if (!member.path.endsWith('/')) files.set(member.path, result)
  }
  if (ordered[0].offset !== 0) return invalid()
  return files
}

export async function readCappedResponse(response: Response, limit: number) {
  if (!response.ok || !response.body) throw new Error('下载失败，请检查网络后重试。')
  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let length = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      length += value.length
      if (length > limit) throw new Error('下载文件超过大小限制。')
      chunks.push(value)
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  const result = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result.buffer
}
