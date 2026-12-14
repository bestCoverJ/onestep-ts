<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui'
import { ChevronLeft, ChevronRight, Link, Plus, X } from 'lucide-vue-next'
import { moveAlong, dropCandidate, undoLayout } from './desktopMove'
import AppIcon from './AppIcon.vue'
import DesktopWidget from './DesktopWidget.vue'
import WidgetLibrary from './WidgetLibrary.vue'
import { openEntryKey, openSettingsKey } from './contract'
import type { SurfaceKey } from './contract'
import type { DesktopEditTarget } from './desktopNavigation'
import {
  cloneDesktop, desktopColumns, desktopSizes, fitsDesktop, includePinnedBookmarks,
  maxDesktopPages, placeDesktopItem, widgetSizes,
} from './desktopLayout'
import type { DesktopCell, DesktopItem, DesktopLayout, DesktopPage, DesktopSize } from './desktopLayout'
import { useWorkspace } from './workspace'
import { useBookmarks } from '@/plugins/bookmarkStore'
import './desktop.css'

const props = defineProps<{ interactive: boolean; shown: boolean; compact: boolean }>()
const workspace = useWorkspace()
const desktopVisible = computed(() => props.shown && !workspace.launcherFront)
const bookmarks = useBookmarks()
const openEntry = inject(openEntryKey)
const viewport = computed(() => props.compact ? 'mobile' : 'desktop')
const persisted = computed(() => includePinnedBookmarks(workspace.preferences.desktop, bookmarks.rows))

const settings = inject(openSettingsKey)
const busy = ref(false)
const notice = ref('')
const panel = ref<'widgets' | 'shortcuts' | 'pages' | 'configure'>()
const renderedPanel = ref<typeof panel.value>()
watch(panel, value => { if (value) renderedPanel.value = value }, { flush:'sync' })
const selected = ref<string>()
const scroll = ref<HTMLElement>()
const grid = ref<HTMLElement>()
const addButton = ref<HTMLButtonElement>()
const previewPage = ref<string>()
const scene = persisted
const page = computed(() => scene.value.pages.find(row => row.id === (previewPage.value ?? scene.value.activePageId)) ?? scene.value.pages[0])
const configuration = computed(() => page.value.items.find(row => row.id === selected.value))
const pageIndex = computed(() => scene.value.pages.indexOf(page.value))
const appByKey = computed(() => new Map(workspace.allApps.map((app) => [app.key, app])))
const widgetByKey = computed(() => new Map(workspace.allWidgets.map((widget) => [widget.key, widget])))

function available(item: DesktopItem) {
  if (item.kind === 'widget') return workspace.availableWidgets.some(({ key }) => key === item.key)
  if (item.kind === 'entry') return workspace.availableApps.some(({ key }) => key === item.key)
  return workspace.isPluginEnabled('onestep.bookmarks') && bookmarks.rows.some(({ id }) => id === item.key)
}

function label(item: DesktopItem) {
  if (item.name) return item.name
  if (item.kind === 'widget') return widgetByKey.value.get(item.key as SurfaceKey)?.label ?? item.key
  if (item.kind === 'entry') return appByKey.value.get(item.key as SurfaceKey)?.label ?? item.key
  return bookmarks.rows.find(({ id }) => id === item.key)?.name ?? '收藏快捷方式'
}


const shownItems = computed(() => page.value.items.filter(available))
const columns = computed(() => desktopColumns[viewport.value])
const panelTitle = computed(() => renderedPanel.value === 'widgets' ? '添加小组件' : renderedPanel.value === 'shortcuts' ? '添加快捷方式'
  : renderedPanel.value === 'pages' ? '我的桌面' : configuration.value ? label(configuration.value) : '项目')
function style(cell: DesktopCell, size: DesktopSize = 'icon') {
  return { gridColumn: (cell.x + 1) + ' / span ' + desktopSizes[size].columns,
    gridRow: (cell.y + 1) + ' / span ' + desktopSizes[size].rows }
}

function thumbnailStyle(item: DesktopItem, target: DesktopPage) {
  const cell = item[viewport.value]
  const { columns: width, rows } = desktopSizes[item.size]
  const height = Math.max(5, ...target.items.map((value) => value[viewport.value].y + desktopSizes[value.size].rows))
  return { left: 5 + cell.x / columns.value * 90 + '%', top: 6 + cell.y / height * 88 + '%',
    width: width / columns.value * 85 + '%', height: rows / height * 82 + '%' }
}


const undo = shallowRef<{ before: DesktopLayout; after: DesktopLayout; pin?: string }>()
let timeout = 0
function pause() { clearTimeout(timeout) }
function expire() {
  clearTimeout(timeout)
  timeout = window.setTimeout(() => { notice.value = ''; undo.value = undefined }, 5000)
}
function notify(message: string) { notice.value = message; expire() }
function focus(id?: string) {
  void nextTick(() => {
    const element = Array.from(grid.value?.querySelectorAll<HTMLElement>('[data-id]') ?? []).find(el => el.dataset.id === id)
    ;(element ?? addButton.value)?.focus({ preventScroll: true })
    element?.scrollIntoView({ block: 'nearest' })
  })
}
async function save(next: DesktopLayout, message: string, id?: string, pin?: string, reversing = false) {
  if (busy.value) return
  const before = cloneDesktop(scene.value)
  busy.value = true
  const ok = await workspace.commitDesktop(next, workspace.preferences.desktop, pin && !reversing ? [pin] : [], pin && reversing ? [pin] : [])
  busy.value = false
  if (!ok) { notify(workspace.layoutError); return }
  selected.value = id
  panel.value = undefined
  undo.value = reversing ? undefined : { before, after: cloneDesktop(scene.value), pin }
  notify(message)
  focus(id)
}
function reverse() {
  const change = undo.value
  if (!change) return
  const next = undoLayout(change.before, change.after, scene.value)
  if (next) void save(next, '已撤销', undefined, change.pin, true)
  else { undo.value = undefined; notify('布局已经变化，无法撤销') }
}
function changeItem(item: DesktopItem, update?: Partial<DesktopItem>) {
  const next = cloneDesktop(scene.value)
  const target = next.pages[pageIndex.value]
  if (update) {
    target.items = target.items.map(row => row.id === item.id ? { ...row, ...update } : row)
    void save(next, '已更新' + label(item), item.id)
  } else {
    target.items = target.items.filter(row => row.id !== item.id)
    void save(next, '已移除' + label(item), undefined, item.kind === 'bookmark' ? item.key : undefined)
  }
}
function canResize(item: DesktopItem, size: DesktopSize) {
  return fitsDesktop(page.value.items, size, item.desktop, 'desktop', item.id)
    && fitsDesktop(page.value.items, size, item.mobile, 'mobile', item.id)
}
async function selectPage(id: string) {
  if (busy.value || drag.value) return
  panel.value = undefined
  const next = cloneDesktop(scene.value)
  next.activePageId = id
  busy.value = true
  if (!await workspace.commitDesktop(next)) notify(workspace.layoutError)
  busy.value = false
  if (scroll.value) scroll.value.scrollTop = 0
}
function addPage() {
  const next = cloneDesktop(scene.value)
  next.activePageId = crypto.randomUUID()
  next.pages.push({ id: next.activePageId, items: [] })
  void save(next, '已新建桌面页')
}
function createItem(key: string, kind: 'widget' | 'entry' = 'widget', group?: string) {
  return placeDesktopItem([], { id: crypto.randomUUID(), key, kind,
    size: kind === 'widget' ? widgetSizes(key)[0] : 'icon',
    options: kind === 'widget' ? (group === undefined ? {} : { group }) : undefined })!
}
function add(item: DesktopItem) {
  if (busy.value) return
  const next = cloneDesktop(scene.value)
  let target = next.pages[pageIndex.value]
  let placed = placeDesktopItem(target.items, item)
  if (!placed) {
    if (next.pages.length >= maxDesktopPages) { notify('请先腾出空间'); return }
    if (!window.confirm('本页空间不足，新建一页并添加？')) return
    target = { id: crypto.randomUUID(), items: [] }
    next.pages.push(target)
    next.activePageId = target.id
    placed = item
  }
  target.items.push(placed)
  void save(next, '已添加' + label(item), item.id)
}
function begin(target?: DesktopEditTarget) {
  if (target?.shortcut) add(createItem(target.shortcut, 'entry'))
  else if (target?.group !== undefined) add(createItem('onestep.bookmarks:shortcut', 'widget', target.group))
  else panel.value = 'widgets'
}
const menuAt = ref<{ left: string; top: string; right: string }>()
function configure(item: DesktopItem) {
  if (drag.value || busy.value) return
  const box = Array.from(grid.value?.querySelectorAll<HTMLElement>('[data-id]') ?? [])
    .find(node => node.dataset.id === item.id)?.getBoundingClientRect()
  if (box) menuAt.value = { left: Math.max(12, Math.min(innerWidth - 372, box.right + 376 < innerWidth ? box.right + 12 : box.left - 372)) + 'px',
    top: Math.max(12, Math.min(innerHeight - 400, box.top)) + 'px', right:'auto' }
  selected.value = item.id
  notice.value = ''
  panel.value = 'configure'
}
function activate(item: DesktopItem, origin?: HTMLElement) {
  if (drag.value || busy.value || !available(item)) return
  if (item.kind === 'bookmark') { void bookmarks.open(item.key); return }
  const key = item.kind === 'widget' ? widgetByKey.value.get(item.key as SurfaceKey)?.entryKey : item.key as SurfaceKey
  if (key) openEntry?.(key, origin, item.kind === 'widget' ? { ...item.options, itemId: item.id } : undefined)
}
const directions = { ArrowLeft: [-1, 0, '左移'], ArrowRight: [1, 0, '右移'], ArrowUp: [0, -1, '上移'], ArrowDown: [0, 1, '下移'] } as const
function moveTo(item: DesktopItem, cell?: DesktopCell, target = page.value) {
  if (!cell) return
  const result = dropCandidate(scene.value, item, target.id, viewport.value, cell)
  if (result) void save(result.apply(), '已移动' + label(item), item.id)
}
function movePage(item: DesktopItem, target: DesktopPage) {
  const placed = placeDesktopItem(target.items, item)
  if (placed) moveTo(item, placed[viewport.value], target)
  else notify('目标页空间不足')
}

type Drag = { item: DesktopItem; cell: DesktopCell; base: DesktopLayout; keyboard: boolean; adding: boolean }
const drag = shallowRef<Drag>()
const candidate = computed(() => {
  const d = drag.value
  return d && dropCandidate(d.base, d.item, page.value.id, viewport.value, d.cell)
})
const rows = computed(() => Math.min(60, Math.max(5, ...page.value.items.map(item =>
  item[viewport.value].y + desktopSizes[item.size].rows + (drag.value ? 3 : 1)))))
const bounds = computed(() => {
  const d = drag.value
  if (!d) return false
  const { x, y } = d.cell
  return x >= 0 && y >= 0 && x + desktopSizes[d.item.size].columns <= columns.value && y + desktopSizes[d.item.size].rows <= rows.value
})
const status = computed(() => {
  const d = drag.value
  if (!d) return ''
  if (!candidate.value || !bounds.value) return '此处放不下'
  if (candidate.value.swapped) return '交换位置'
  const other = viewport.value === 'desktop' ? 'mobile' : 'desktop'
  const next = candidate.value.placed[other]
  if (!d.adding && (next.x !== d.item[other].x || next.y !== d.item[other].y)) {
    return (other === 'desktop' ? '电脑' : '窄屏') + '位置将同步到第 ' + (next.y+1) + ' 行，第 ' + (next.x+1) + ' 列'
  }
  return '第 ' + (pageIndex.value + 1) + ' 页 · 第 ' + (d.cell.y + 1) + ' 行，第 ' + (d.cell.x + 1) + ' 列'
})
let down: { event: PointerEvent; item: DesktopItem; el: HTMLElement; adding: boolean; moved: boolean; top: number } | undefined
let ghost: HTMLElement | undefined
let hold = 0, edge = 0, frame = 0, edgeSide = 0, until = 0
let pointer: PointerEvent | undefined
const blocked = () => Date.now() < until
function preventClick(e: MouseEvent) {
  if (e.detail && blocked() && (e.target as Element).closest('.desktop-item')) { e.preventDefault(); e.stopImmediatePropagation() }
}
function lift() {
  if (!down || !grid.value) return
  const { item, event, el, adding } = down
  if (!adding && el.hasPointerCapture(event.pointerId) === false) el.setPointerCapture(event.pointerId)
  const box = el.getBoundingClientRect()
  const style = getComputedStyle(grid.value)
  const cell = parseFloat(style.gridTemplateColumns)
  const gap = parseFloat(style.columnGap)
  const size = desktopSizes[item.size]
  const width = size.columns * (cell + gap) - gap
  const height = size.rows * (cell + gap) - gap
  ghost = (el.querySelector('.desktop-widget') ?? el).cloneNode(true) as HTMLElement
  ghost.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'))
  ghost.classList.add('drag-ghost')
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) ghost.style.setProperty('--lift','1')
  ghost.inert = true
  Object.assign(ghost.style, { width: width + 'px', height: height + 'px',
    left: (adding ? event.clientX - width / 2 : box.left) + 'px', top: (adding ? event.clientY - height / 2 : box.top) + 'px' })
  grid.value.closest('.workspace')?.appendChild(ghost)
  drag.value = { item, base: scene.value, cell: item[viewport.value], adding, keyboard: false }
  pointer = event
  if (adding) panel.value = undefined
  schedule()
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(track)
}
function track() {
  frame = 0
  const d = drag.value, root = grid.value, area = scroll.value, e = pointer
  if (!down || !ghost || !root || !area || !d || !e) return
  const rect = area.getBoundingClientRect()
  const css = getComputedStyle(root)
  const gap = parseFloat(css.columnGap)
  const step = parseFloat(css.gridTemplateColumns) + gap
  const gridRect = root.getBoundingClientRect()
  const left = gridRect.left + (gridRect.width - columns.value * step + gap) / 2
  const dx = e.clientX - down.event.clientX, dy = e.clientY - down.event.clientY
  ghost.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(var(--lift,1.025))'
  const cell = { x: Math.round((parseFloat(ghost.style.left) + dx - left) / step),
    y: Math.round((parseFloat(ghost.style.top) + dy - gridRect.top) / step) }
  if (e.clientY > rect.bottom || e.clientY < rect.top || e.clientX < rect.left || e.clientX > rect.right) cell.x = -1
  if (d.cell.x !== cell.x || d.cell.y !== cell.y) drag.value = { ...d, cell }
  const side = e.clientX < rect.left + 32 ? -1 : e.clientX > rect.right - 32 ? 1 : 0
  if (edgeSide !== side) {
    clearTimeout(edge)
    edgeSide = side
    const dest = scene.value.pages[pageIndex.value + side]
    if (side && dest) edge = window.setTimeout(() => { previewPage.value = dest.id; area.scrollTop = 0; schedule() }, 500)
  }
  const speed = e.clientY < rect.top + 36 ? -9 : e.clientY > rect.bottom - 36 ? 9 : 0
  const top = area.scrollTop
  if (speed) area.scrollTop += speed
  if (area.scrollTop !== top) schedule()
}
function finish(accept = false) {
  const d = drag.value, pending = down
  const result = candidate.value
  const valid = accept && bounds.value && result && d && scene.value === d.base
  if (d && !d.keyboard) until = Date.now() + 350
  clearTimeout(hold); clearTimeout(edge); cancelAnimationFrame(frame)
  edgeSide = frame = 0
  ghost?.remove()
  ghost = down = pointer = undefined
  drag.value = undefined
  previewPage.value = undefined
  window.removeEventListener('pointermove', move)
  window.removeEventListener('pointerup', release)
  window.removeEventListener('pointercancel', cancel)
  window.removeEventListener('pointerdown', cancel, true)
  window.removeEventListener('blur', cancel)
  window.removeEventListener('resize', cancel)
  window.removeEventListener('keydown', onEscape, true)
  if (!d) return
  if (valid && result) {
    if (!d.adding && result.placed[viewport.value].x === d.item[viewport.value].x
      && result.placed[viewport.value].y === d.item[viewport.value].y && page.value.items.some(row => row.id === d.item.id)) return
    void save(result.apply(), (result.swapped ? '已交换位置' : d.adding ? '已添加' : '已移动') + label(d.item), d.item.id)
  } else {
    if (d.adding && props.interactive) panel.value = 'widgets'
    if (pending && scroll.value) scroll.value.scrollTop = pending.top
    if (accept) notify(scene.value !== d.base ? '布局已更新，请重试' : '此处放不下，已取消')
  }
}
function cancel() { finish() }
function escape() {
  if (!drag.value && !down) return false
  cancel()
  return true
}
function onEscape(e: KeyboardEvent) {
  if (e.key === 'Escape' && escape()) { e.preventDefault(); e.stopPropagation() }
}
function move(e: PointerEvent) {
  if (!down || e.pointerId !== down.event.pointerId) return
  const dx = e.clientX - down.event.clientX, dy = e.clientY - down.event.clientY
  const delta = Math.hypot(dx, dy)
  if (e.pointerType === 'touch' && !drag.value) {
    if (delta > 8) {
      clearTimeout(hold)
      down.moved = true
      if (!down.adding && scroll.value) scroll.value.scrollTop = down.top - dy
    }
    return
  }
  if (delta >= (e.pointerType === 'touch' ? 8 : 6)) down.moved = true
  if (!down.moved) return
  if (!drag.value) lift()
  pointer = e
  schedule()
}
function release(e: PointerEvent) {
  if (!down || e.pointerId !== down.event.pointerId) return
  const { item, moved, adding, event } = down
  if (!drag.value && moved && event.pointerType === 'touch' && !adding) {
    swipe = event
    swipeEnd(e)
  }
  if (drag.value && !moved && e.pointerType === 'touch') {
    cancel()
    if (!adding) configure(item)
    return
  }
  if (!drag.value && moved) until = Date.now() + 350
  if (drag.value) { pointer = e; cancelAnimationFrame(frame); track() }
  finish(true)
}
function grab(item: DesktopItem, e: PointerEvent, adding = false) {
  if (busy.value || drag.value || !e.isPrimary || e.button !== 0
    || (e.target as HTMLElement).closest('input, a, [data-action], .widget-row')) return
  until = 0
  const el = e.currentTarget as HTMLElement
  down = { event: e, item, el, adding, moved: false, top: scroll.value?.scrollTop ?? 0 }
  if (!adding && e.pointerType === 'touch') el.setPointerCapture(e.pointerId)
  if (e.pointerType === 'touch') hold = window.setTimeout(lift, 350)
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('blur', cancel)
  window.addEventListener('resize', cancel)
  window.addEventListener('keydown', onEscape, true)
  window.addEventListener('pointerdown', cancel, { once: true, capture: true })
}
function keys(item: DesktopItem, event: KeyboardEvent) {
  if (event.target !== event.currentTarget || busy.value) return
  const key = event.key
  if (key === 'ContextMenu' || (event.shiftKey && key === 'F10')) { event.preventDefault(); configure(item); return }
  if (key === ' ' || key === 'Enter') {
    event.preventDefault()
    if (event.repeat) return
    if (drag.value) finish(true)
    else if (key === 'Enter') activate(item, event.currentTarget as HTMLElement)
    else {
      drag.value = { item, cell: item[viewport.value], keyboard: true, base: scene.value, adding: false }
      window.addEventListener('blur', cancel)
      window.addEventListener('resize', cancel)
    }
    return
  }
  const d = drag.value
  if (!d?.keyboard) return
  if (key === 'Tab') { cancel(); return }
  if (!Object.hasOwn(directions, key)) return
  event.preventDefault()
  const [dx, dy] = directions[key as keyof typeof directions]
  const { columns: w, rows: h } = desktopSizes[item.size]
  drag.value = { ...d, cell: { x: Math.min(columns.value - w, Math.max(0, d.cell.x + dx)),
    y: Math.min(60 - h, Math.max(0, d.cell.y + dy)) } }
  void nextTick(() => grid.value?.querySelector('.drop-zone')?.scrollIntoView({ block: 'nearest' }))
}
let swipe: PointerEvent | undefined
function swipeEnd(e: PointerEvent) {
  if (!swipe || swipe.pointerId !== e.pointerId) return
  const dx = e.clientX - swipe.clientX, dy = e.clientY - swipe.clientY
  swipe = undefined
  const next = scene.value.pages[pageIndex.value + (dx < 0 ? 1 : -1)]
  if (next && Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.5)) void selectPage(next.id)
}
watch(() => props.interactive, active => { if (!active) { panel.value = undefined; cancel() } })
onBeforeUnmount(() => { cancel(); clearTimeout(timeout) })
defineExpose({ begin, escape })
</script>

<template>
  <section v-show="desktopVisible" class="desktop desktop-workspace" aria-label="桌面" :inert="!interactive" :data-compact="compact"
    @click.capture="preventClick" @contextmenu.self.prevent="panel = 'pages'">
    <header class="desktop-idlebar" :style="{ visibility: interactive ? 'visible' : 'hidden' }">
      <button ref="addButton" class="desktop-search desktop-add" type="button" @click="panel = 'widgets'">
        <Plus :size="18" />小组件
      </button>
    </header>
    <div ref="scroll" class="desktop-grid-scroll" @contextmenu.prevent="panel = 'pages'"
      @pointerdown="swipe = ($event.target as HTMLElement).closest('.desktop-item') ? undefined : $event"
      @pointerup="swipeEnd">
      <div class="desktop-grid-wrap">
        <div ref="grid" class="desktop-grid" :style="{ gridTemplateRows: 'repeat(' + rows + ', var(--desktop-cell))' }">
          <div v-for="item in shownItems" :key="item.id" class="desktop-item" :data-id="item.id" :data-selected="drag?.item.id === item.id"
            :style="style(item[viewport],item.size)" tabindex="0" role="group" :aria-label="label(item)"
            @pointerdown="grab(item,$event)" @lostpointercapture="down?.item.id === item.id && !previewPage && cancel()"
            @contextmenu.prevent.stop="!down && configure(item)" @keydown="keys(item,$event)"
            @click="activate(item,$event.currentTarget as HTMLElement)">
            <DesktopWidget v-if="item.kind === 'widget'" :entry="item.key" :size="item.size"
              :options="item.options" :visible="desktopVisible" />
            <span v-else class="desktop-shortcut">
              <AppIcon v-if="item.kind === 'entry' && appByKey.get(item.key as SurfaceKey)"
                :icon="appByKey.get(item.key as SurfaceKey)!.icon" :art="appByKey.get(item.key as SurfaceKey)!.art" />
              <span v-else class="desktop-bookmark-icon"><Link :size="21" /></span>
              <span>{{ label(item) }}</span>
            </span>
          </div>
          <div v-if="drag && bounds" class="drop-zone" :data-invalid="!candidate" :style="style(drag.cell,drag.item.size)"></div>
        </div>
      </div>
    </div>
    <footer class="desktop-controls">
      <div v-if="status || notice" class="desktop-notice" @focusin="pause" @focusout="expire">
        <span role="status">{{ status || notice }}</span>
        <button v-if="undo && !drag" class="secondary-button" type="button" @click="reverse">撤销</button>
      </div>
      <nav v-if="scene.pages.length > 1" class="desktop-pager" aria-label="桌面分页">
        <button type="button" class="icon-button" aria-label="上一页" :disabled="pageIndex === 0 || busy"
          @click="selectPage(scene.pages[pageIndex - 1].id)"><ChevronLeft :size="17" /></button>
        <button v-for="(entry, index) in scene.pages" :key="entry.id" type="button" class="desktop-page-dot"
          :aria-label="'第 ' + (index + 1) + ' 页'" :aria-current="entry.id === page.id ? 'page' : undefined"
          :disabled="busy" @click="selectPage(entry.id)"></button>
        <button type="button" class="icon-button" aria-label="下一页" :disabled="pageIndex === scene.pages.length - 1 || busy"
          @click="selectPage(scene.pages[pageIndex + 1].id)"><ChevronRight :size="17" /></button>

      </nav>
    </footer>
  </section>
  <DialogRoot :open="!!panel && interactive" @update:open="value => { if (!value) panel = undefined }">
    <DialogPortal to="#workspace-portals">
      <DialogOverlay class="dialog-overlay desktop-panel-overlay" />
      <DialogContent class="confirm-dialog desktop-panel" :data-panel="renderedPanel"
        :style="!compact && renderedPanel === 'configure' ? menuAt : undefined" :inert="!panel" :aria-describedby="undefined"
        @close-auto-focus.prevent="!drag && interactive && focus(selected)">
        <header class="desktop-panel-header">
          <DialogTitle>{{ panelTitle }}</DialogTitle>
          <DialogClose as-child><button class="icon-button" type="button" aria-label="关闭面板"><X :size="20" /></button></DialogClose>
        </header>
        <div v-if="renderedPanel === 'widgets'" class="plugin-actions">
          <button class="secondary-button" @click="panel = 'shortcuts'">快捷方式</button>
          <button class="secondary-button" @click="panel = 'pages'">管理页面</button>
        </div>
        <WidgetLibrary v-if="renderedPanel === 'widgets'" @grab="(key,event) => grab(createItem(key),event,true)" @add="!blocked() && add(createItem($event))" />
        <div v-else-if="renderedPanel === 'shortcuts'" class="desktop-shortcut-list">
          <button v-for="app in workspace.availableApps" :key="app.key" class="secondary-button" type="button" @click="add(createItem(app.key,'entry'))">
            <AppIcon :icon="app.icon" :art="app.art" /> {{ app.label }}
          </button>
          <p v-if="notice" role="status" class="workspace-note">{{ notice }}</p>
        </div>
        <div v-else-if="renderedPanel === 'pages'" class="desktop-page-list">
          <button v-for="(entry, index) in scene.pages" :key="entry.id" class="desktop-page-preview" type="button"
            :aria-pressed="entry.id === page.id" @click="selectPage(entry.id); panel = undefined">
            <span class="desktop-thumbnail">
              <span v-for="item in entry.items" :key="item.id" :data-kind="item.kind" :style="thumbnailStyle(item, entry)"></span>
            </span>
            第 {{ index + 1 }} 页
          </button>
          <button class="desktop-page-preview" type="button" :disabled="scene.pages.length >= maxDesktopPages" @click="addPage">
            <span class="desktop-thumbnail" data-empty="true"><Plus :size="27" /></span>新建空白页
          </button>
        </div>

        <div v-else-if="configuration" class="desktop-configuration">
          <div v-if="configuration.kind === 'widget'" class="plugin-actions">
            <button v-for="size in widgetSizes(configuration.key)" :key="size" type="button" class="secondary-button"
              :disabled="size === configuration.size || !canResize(configuration,size)"
              @click="changeItem(configuration,{size})">{{ desktopSizes[size].label }} {{ desktopSizes[size].columns }} × {{ desktopSizes[size].rows }}</button>
          </div>
          <label v-else>显示名称<input class="workspace-field" maxlength="80" :value="configuration.name" :placeholder="label(configuration)"
            @change="changeItem(configuration,{name: ($event.target as HTMLInputElement).value.trim() || undefined})" /></label>
          <div class="plugin-actions">
            <button v-for="[dx,dy,name] in directions" :key="name" class="secondary-button"
              :disabled="!moveAlong(page.items,configuration,viewport,dx,dy)"
              @click="moveTo(configuration,moveAlong(page.items,configuration,viewport,dx,dy))">{{ name }}</button>
          </div>
          <select v-if="scene.pages.length > 1" class="workspace-field" aria-label="移到其他页" :value="pageIndex"
            @change="movePage(configuration, scene.pages[Number(($event.target as HTMLSelectElement).value)])">
            <option v-for="(entry,i) in scene.pages" :key="entry.id" :value="i">第 {{ i + 1 }} 页</option>
          </select>
          <button v-if="configuration.kind === 'widget'" class="secondary-button"
            @click="settings?.({section:'widgets',itemId:configuration.id})">在系统设置中查看</button>
          <button class="danger-button" @click="changeItem(configuration)">从桌面移除</button>
        </div>
        <p v-if="notice" role="status">{{ notice }}</p>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
