import { cloneDesktop, desktopColumns, desktopSizes, fitsDesktop, placeDesktopItem } from './desktopLayout'
import type { DesktopCell, DesktopItem, DesktopLayout, DesktopViewport } from './desktopLayout'

export function dropCandidate(layout: DesktopLayout, item: DesktopItem, pageId: string,
  viewport: DesktopViewport, cell: DesktopCell) {
  const dest = layout.pages.find(page => page.id === pageId)
  if (!dest) return
  const source = layout.pages.find(page => page.items.some(row => row.id === item.id))
  const peer = source && dest.items.find(row => row.id !== item.id && row.size === item.size
    && row[viewport].x === cell.x && row[viewport].y === cell.y)
  const others = dest.items.filter(row => row.id !== item.id && row.id !== peer?.id)
  const placed = placeDesktopItem(others, item, item, { viewport, cell })
  if (!placed) return
  const swapped = peer && source && placeDesktopItem(source.items.filter(row => row.id !== item.id && row.id !== peer.id),
    peer, peer, { viewport, cell: item[viewport] })
  if (peer && !swapped) return
  return { placed, swapped, apply() {
    const next = cloneDesktop(layout)
    for (const page of next.pages) {
      page.items = page.items.filter(row => row.id !== item.id && row.id !== peer?.id)
      if (page.id === pageId) page.items.push(placed)
      if (swapped && page.id === source?.id) page.items.push(swapped)
    }
    next.activePageId = pageId
    return next
  } }
}

export function moveAlong(items: DesktopItem[], item: DesktopItem, viewport: DesktopViewport, dx: number, dy: number) {
  const { columns, rows } = desktopSizes[item.size]
  const cell = { ...item[viewport] }
  for (let step = 0; step < 60; step++) {
    cell.x += dx
    cell.y += dy
    if (cell.x < 0 || cell.y < 0 || cell.x + columns > desktopColumns[viewport] || cell.y + rows > 60) break
    if (fitsDesktop(items, item.size, cell, viewport, item.id)) return cell
  }
  return undefined
}

export function undoLayout(before: DesktopLayout, after: DesktopLayout, current: DesktopLayout) {
  const geometry = (layout: DesktopLayout) => JSON.stringify(layout.pages, (key, value) => key === 'options' ? undefined : value)
  if (geometry(after) !== geometry(current)) return
  const byId = new Map(current.pages.flatMap(page => page.items.map(row => [row.id, row] as const)))
  const next = cloneDesktop(before)
  for (const page of next.pages) for (const item of page.items) {
    const row = byId.get(item.id)
    if (row && item.kind === 'widget') item.options = row.options
  }
  return next
}
