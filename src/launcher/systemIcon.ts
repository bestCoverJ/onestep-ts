import sprite from '../../docs/assets/onestep-system-icons.svg?raw'
import type { AppIcon } from './contract'

// Only the bundled, trusted design asset is parsed here. Keep every gradient
// local to its image. The original external <use> + inner filters could leave
// a visible plate with no glyph after a repaint in Edge.
const names = {
  launcher: 'grid', settings: 'settings', search: 'search', bookmarks: 'bookmark',
  weather: 'weather', clock: 'clock', market: 'market', 'developer-docs': 'code',
} as const
type SystemIcon = keyof typeof names
const icons = new Map<string, string>()
export function systemIcon(icon: AppIcon, theme: 'light' | 'dark') {
  if (!Object.hasOwn(names, icon)) return ''
  const id = 'onestep-' + names[icon as SystemIcon] + '-' + theme
  const cached = icons.get(id)
  if (cached) return cached
  const start = sprite.indexOf('<symbol id="' + id + '"')
  if (start === -1) return ''
  const end = sprite.indexOf('</symbol>', start)
  if (end === -1) return ''
  const contents = sprite.slice(sprite.indexOf('>', start) + 1, end)
    .replace(/<filter\b[\s\S]*?<\/filter>/g, '')
    .replace(/\sfilter="url\(#[^"]+\)"/g, '')
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">' + contents + '</svg>'
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  icons.set(id, url)
  return url
}
