import JSON5 from 'json5'

// JSON5.parse accepts duplicate keys. Scan the same tokens first, then let JSON5
// validate their syntax and decode values.
const token = /\s+|\/\/[^\r\n\u2028\u2029]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[{}[\]:,]|[^\s{}[\]:,/]+/y

export function parseUniqueJSON5(source: string): unknown {
  let offset = 0

  function next(): string | undefined {
    while (offset < source.length) {
      token.lastIndex = offset
      const match = token.exec(source)?.[0]
      if (!match) throw new Error('JSON5 清单格式有误。')
      offset = token.lastIndex
      if (!match.startsWith('//') && !match.startsWith('/*') && match.trim()) return match
    }
    return undefined
  }

  let current = next()
  const is = (expected: string) => current === expected
  function consume(expected?: string) {
    if (current === undefined || (expected !== undefined && expected !== current)) {
      throw new Error('JSON5 清单格式有误。')
    }
    const previous = current
    current = next()
    return previous
  }

  function value(depth: number) {
    if (depth > 32) throw new Error('JSON5 清单嵌套过深。')
    if (current !== '{' && current !== '[') {
      consume()
      return
    }
    const object = consume() === '{'
    const end = object ? '}' : ']'
    const keys = new Set<string>()
    while (!is(end)) {
      if (object) {
        const key = Object.keys(JSON5.parse('{' + consume() + ': null}'))[0]
        if (keys.has(key)) throw new Error('JSON5 清单包含重复字段。')
        keys.add(key)
        consume(':')
      }
      value(depth + 1)
      if (is(end)) break
      consume(',')
    }
    consume(end)
  }

  value(0)
  if (current !== undefined) throw new Error('JSON5 清单格式有误。')
  return JSON5.parse(source) as unknown
}
