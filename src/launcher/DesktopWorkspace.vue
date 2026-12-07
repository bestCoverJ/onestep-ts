<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue'
import {
  ContextMenuContent, ContextMenuItem, ContextMenuPortal, ContextMenuRoot, ContextMenuTrigger,
  DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle,
} from 'reka-ui'
import { ChevronLeft, ChevronRight, Grid2X2, LayoutGrid, Link, Pencil, Plus, Search, X } from 'lucide-vue-next'
import AppIcon from './AppIcon.vue'
import DesktopWidget from './DesktopWidget.vue'
import WidgetLibrary from './WidgetLibrary.vue'
import WidgetOptionsFields from './WidgetOptionsFields.vue'
import { openEntryKey } from './contract'
import type { SurfaceKey } from './contract'
import type { DesktopEditTarget } from './desktopNavigation'
import {
  cloneDesktop, desktopColumns, desktopSizes, fitsDesktop, includePinnedBookmarks,
  maxDesktopPages, placeDesktopItem, widgetSizes,
} from './desktopLayout'
import type { DesktopCell, DesktopItem, DesktopLayout, DesktopPage, DesktopSize, WidgetOptions } from './desktopLayout'
import { useWorkspace } from './workspace'
import { useBookmarks } from '@/plugins/bookmarkStore'
import './desktop.css'

const props = defineProps<{ interactive: boolean; shown: boolean; compact: boolean }>()
const emit = defineEmits<{ editing: [active: boolean]; find: [event: MouseEvent] }>()
const workspace = useWorkspace()
const desktopVisible = computed(() => props.shown && !workspace.launcherFront)
const bookmarks = useBookmarks()
const openEntry = inject(openEntryKey)
const viewport = computed(() => props.compact ? 'mobile' : 'desktop')
const persisted = computed(() => includePinnedBookmarks(workspace.preferences.desktop, bookmarks.rows))
const draft = ref<DesktopLayout>()
let baseline: DesktopLayout
let initialBookmarks: string[] = []
let focusOrigin: HTMLElement | undefined
const editButton = ref<HTMLButtonElement>()
const editorButton = ref<HTMLButtonElement>()
const notice = ref('')
const busy = ref(false)
const contextItem = ref<string>()
const panel = ref<'widgets' | 'shortcuts' | 'pages' | 'configure'>()
const renderedPanel = ref<typeof panel.value>()
watch(panel, (value) => {
  if (value) renderedPanel.value = value
}, { flush: 'sync' })
const configuration = ref<DesktopItem>()
const moving = ref<DesktopItem>()
const undo = ref<{ pageId: string; item: DesktopItem; staged: boolean }>()
const scene = computed(() => draft.value ?? persisted.value)
const page = computed(() => scene.value.pages.find(({ id }) => id === scene.value.activePageId) ?? scene.value.pages[0])
const pageIndex = computed(() => scene.value.pages.indexOf(page.value))
const appByKey = computed(() => new Map(workspace.allApps.map((app) => [app.key, app])))
const widgetByKey = computed(() => new Map(workspace.allWidgets.map((widget) => [widget.key, widget])))
watch([page, () => props.interactive], () => { contextItem.value = undefined })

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

const shownItems = computed(() => page.value.items.filter((item) => draft.value || available(item)))
const gridRows = computed(() => Math.min(60, Math.max(5,
  ...page.value.items.map((item) => item[viewport.value].y + desktopSizes[item.size].rows + 1))))
const columns = computed(() => desktopColumns[viewport.value])
const cells = computed(() => {
  const item = moving.value
  if (!item) return []
  return Array.from({ length: (gridRows.value - desktopSizes[item.size].rows + 1) * columns.value }, (_, index) =>
    ({ x: index % columns.value, y: Math.floor(index / columns.value) }))
    .filter((cell) => fitsDesktop(page.value.items, item.size, cell, viewport.value, item.id))
})
const occupied = computed(() => new Set(page.value.items.flatMap((item) => {
  const { x, y } = item[viewport.value]
  const { columns: width, rows } = desktopSizes[item.size]
  return Array.from({ length: width * rows }, (_, index) => (x + index % width) + ':' + (y + Math.floor(index / width)))
})))
const blankSlots = computed(() => draft.value && !moving.value ? Array.from({ length: columns.value * gridRows.value }, (_, index) =>
  ({ x: index % columns.value, y: Math.floor(index / columns.value) }))
  .filter(({ x, y }) => !occupied.value.has(x + ':' + y)) : [])
const panelTitle = computed(() => {
  if (renderedPanel.value === 'widgets') return '全部小组件'
  if (renderedPanel.value === 'shortcuts') return '添加快捷方式'
  if (renderedPanel.value === 'pages') return '我的桌面'
  return configuration.value ? label(configuration.value) : '编辑桌面项目'
})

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

function begin(target?: DesktopEditTarget, origin?: HTMLElement) {
  if (busy.value) return
  if (!draft.value) {
    focusOrigin = origin ?? editButton.value
    baseline = cloneDesktop(workspace.preferences.desktop)
    draft.value = cloneDesktop(persisted.value)
    initialBookmarks = draft.value.pages.flatMap(({ items }) => items.filter(({ kind }) => kind === 'bookmark').map(({ key }) => key))
    emit('editing', true)
  }
  moving.value = undefined
  panel.value = undefined
  contextItem.value = undefined
  notice.value = ''
  undo.value = undefined
  const requested = draft.value.pages.find(({ id }) => id === target?.pageId)
  if (requested) draft.value.activePageId = requested.id
  const item = page.value.items.find(({ id }) => id === target?.itemId)
  if (item) configure(item)
  else if (target?.shortcut) addShortcut(target.shortcut)
  if (!panel.value) void nextTick(() => editorButton.value?.focus({ preventScroll: true }))
}

function end() {
  draft.value = undefined
  panel.value = undefined
  moving.value = undefined
  undo.value = undefined
  emit('editing', false)
  void nextTick(() => {
    const origin = focusOrigin
    if (origin?.isConnected && origin.getClientRects().length && !origin.closest('[inert]')) origin.focus({ preventScroll: true })
    else (editButton.value ?? document.querySelector<HTMLButtonElement>('.dock .dock-entry'))?.focus({ preventScroll: true })
  })
}

function cancel() {
  if (busy.value) return
  notice.value = ''
  end()
}

function escape() {
  if (!draft.value || panel.value) return false
  if (moving.value) stopMoving()
  else cancel()
  return true
}
defineExpose({ begin, escape })

async function save() {
  if (!draft.value || busy.value) return
  const current = draft.value
  const kept = new Set(current.pages.flatMap(({ items }) => items.filter(({ kind }) => kind === 'bookmark').map(({ key }) => key)))
  busy.value = true
  try {
    if (await workspace.commitDesktop(current, baseline, initialBookmarks.filter((key) => !kept.has(key)))) {
      notice.value = '已保存桌面'
      end()
    } else notice.value = workspace.layoutError
  } finally { busy.value = false }
}

async function selectPage(id: string) {
  if (busy.value || id === page.value.id) return
  moving.value = undefined
  if (draft.value) {
    draft.value.activePageId = id
    return
  }
  const next = cloneDesktop(persisted.value)
  next.activePageId = id
  busy.value = true
  try {
    if (!await workspace.commitDesktop(next)) notice.value = workspace.layoutError
  } finally { busy.value = false }
}

function addPage() {
  if (!draft.value || draft.value.pages.length >= maxDesktopPages) return
  const id = crypto.randomUUID()
  draft.value.pages.push({ id, items: [] })
  draft.value.activePageId = id
  panel.value = undefined
  moving.value = undefined
  notice.value = '已新建空白桌面页'
  void nextTick(() => editorButton.value?.focus({ preventScroll: true }))
}

function configure(item: DesktopItem) {
  configuration.value = { ...item, ...(item.kind === 'widget' ? { options: { ...item.options } } : {}) }
  panel.value = 'configure'
}

function stopMoving() {
  moving.value = undefined
  notice.value = ''
  void nextTick(() => editorButton.value?.focus({ preventScroll: true }))
}

function startMoving() {
  if (!configuration.value) return
  moving.value = configuration.value
  panel.value = undefined
  notice.value = '选择一个空位'
  void nextTick(() => document.querySelector<HTMLElement>('.desktop-position')?.focus({ preventScroll: true }))
}

function replaceItem(updated: DesktopItem, target: DesktopPage = page.value) {
  const index = target.items.findIndex(({ id }) => id === updated.id)
  if (index < 0) target.items.push(updated)
  else target.items[index] = updated
}

function placeAt(cell: DesktopCell) {
  const item = moving.value
  if (!item) return
  const original = page.value.items.find(({ id }) => id === item.id)
  const placed = placeDesktopItem(page.value.items, item, original, { viewport: viewport.value, cell })
  if (!placed) { notice.value = '这个位置无法放置该尺寸'; return }
  replaceItem(placed)
  stopMoving()
  notice.value = '已移动' + label(placed)
}

function applyConfiguration() {
  const item = configuration.value
  if (!item) return
  const original = page.value.items.find(({ id }) => id === item.id)
  const placed = placeDesktopItem(page.value.items, item, original,
    original ? { viewport: viewport.value, cell: original[viewport.value] } : undefined)
  if (!placed) { startMoving(); return }
  replaceItem(placed)
  panel.value = undefined
  notice.value = '已更新' + label(placed)
}

function setOptions(options: WidgetOptions) {
  if (configuration.value) configuration.value.options = options
}

function setName(event: Event) {
  if (!configuration.value) return
  const name = (event.target as HTMLInputElement).value.trim()
  if (name) configuration.value.name = name
  else delete configuration.value.name
}

function addWidget(item: DesktopItem, id: string) {
  const target = draft.value?.pages.find((value) => value.id === id)
  if (!target || !draft.value) return
  const placed = placeDesktopItem(target.items, item)
  if (!placed) { notice.value = '这一页没有可用空位'; return }
  target.items.push(placed)
  draft.value.activePageId = id
  panel.value = undefined
  notice.value = '已放置' + label(item)
  void nextTick(() => editorButton.value?.focus({ preventScroll: true }))
}

function addShortcut(key: SurfaceKey) {
  if (!draft.value || !workspace.availableApps.some((app) => app.key === key)) return
  const item = placeDesktopItem(page.value.items, { id: crypto.randomUUID(), kind: 'entry', key, size: 'icon' })
  if (!item) { notice.value = '这一页没有空位'; return }
  addWidget(item, page.value.id)
}

function activate(item: DesktopItem, origin?: HTMLElement) {
  if (moving.value || busy.value) return
  if (draft.value) { configure(item); return }
  if (!available(item)) return
  if (item.kind === 'bookmark') { void bookmarks.open(item.key); return }
  const key = item.kind === 'widget' ? widgetByKey.value.get(item.key as SurfaceKey)?.entryKey : item.key as SurfaceKey
  if (key) openEntry?.(key, origin)
}

function pressItem(item: DesktopItem, event: MouseEvent) {
  const trigger = event.currentTarget as HTMLElement
  if (contextItem.value !== item.id) activate(item, trigger)
}

function toggleContext(item: DesktopItem, open: boolean) {
  if (open && props.interactive && !draft.value) contextItem.value = item.id
  else if (contextItem.value === item.id) contextItem.value = undefined
}

function openFromContext(item: DesktopItem) {
  contextItem.value = undefined
  void nextTick(() => activate(item))
}

async function remove(item: DesktopItem) {
  if (busy.value) return
  contextItem.value = undefined
  const next = draft.value ?? cloneDesktop(persisted.value)
  const target = next.pages.find(({ id }) => id === page.value.id)
  if (!target) return
  const staged = !!draft.value
  target.items = target.items.filter(({ id }) => id !== item.id)
  if (staged) panel.value = undefined
  else {
    busy.value = true
    const saved = await workspace.commitDesktop(next, undefined, item.kind === 'bookmark' ? [item.key] : [])
    busy.value = false
    if (!saved) { notice.value = workspace.layoutError; return }
  }
  undo.value = { pageId: target.id, item, staged }
  notice.value = '已移除' + label(item)
  void nextTick(() => (staged ? editorButton : editButton).value?.focus({ preventScroll: true }))
}

async function undoRemoval() {
  const change = undo.value
  if (!change || busy.value || change.staged !== !!draft.value) return
  const next = draft.value ?? cloneDesktop(persisted.value)
  const target = next.pages.find(({ id }) => id === change.pageId)
  const placed = target && placeDesktopItem(target.items, change.item, change.item)
  if (!target || !placed) { notice.value = '这一页没有可恢复的空位'; return }
  target.items.push(placed)
  if (!change.staged) {
    busy.value = true
    const saved = await workspace.commitDesktop(next, undefined, [], placed.kind === 'bookmark' ? [placed.key] : [])
    busy.value = false
    if (!saved) { notice.value = workspace.layoutError; return }
  }
  undo.value = undefined
  notice.value = '已恢复' + label(placed)
}
</script>

<template>
  <section v-show="desktopVisible" class="desktop desktop-workspace" aria-label="桌面"
    :data-editing="!!draft" :data-compact="compact" :inert="!interactive">
    <header v-if="draft" class="desktop-editbar">
      <strong>编辑桌面</strong>
      <div class="desktop-edit-actions">
        <button class="secondary-button" type="button" :disabled="busy" @click="cancel">取消</button>
        <button class="primary-button" type="button" :disabled="busy" @click="save">完成</button>
      </div>
    </header>
    <header v-else class="desktop-idlebar">
      <button v-if="shownItems.length" type="button" class="desktop-search" @click="emit('find', $event)">
        <Search :size="17" /> 查找程序
      </button>
      <button v-if="shownItems.length" ref="editButton" type="button" class="desktop-search desktop-edit-toggle"
        :disabled="busy" @click="begin(undefined, $event.currentTarget as HTMLElement)">
        <Pencil :size="15" /> 编辑桌面
      </button>
    </header>

    <div class="desktop-grid-scroll">
      <div class="desktop-grid-wrap">
        <Transition name="desktop-page">
          <div :key="page.id" class="desktop-grid" :aria-label="'第 ' + (pageIndex + 1) + ' 页桌面项目'" :data-moving="!!moving">
            <span v-for="cell in blankSlots" :key="'blank:' + cell.x + ':' + cell.y" class="desktop-slot" :style="style(cell)" aria-hidden="true"></span>
            <div v-for="item in shownItems" :key="item.id" class="desktop-item" :data-kind="item.kind"
              :data-disabled="!available(item)" :data-selected="moving?.id === item.id" :style="style(item[viewport], item.size)">
              <ContextMenuRoot :open="contextItem === item.id" :press-open-delay="520"
                @update:open="toggleContext(item, $event)">
                <ContextMenuTrigger as-child :disabled="!!draft">
                  <button class="desktop-item-control" type="button" :aria-label="label(item) + (draft ? '，编辑' : '')"
                    :tabindex="moving ? -1 : undefined" :disabled="!!moving"
                    @click="pressItem(item, $event)">
                    <DesktopWidget v-if="item.kind === 'widget'" :entry="item.key" :size="item.size"
                      :options="item.options" :visible="desktopVisible && available(item)" />
                    <span v-else class="desktop-shortcut">
                      <AppIcon v-if="item.kind === 'entry' && appByKey.get(item.key as SurfaceKey)"
                        :icon="appByKey.get(item.key as SurfaceKey)!.icon" :art="appByKey.get(item.key as SurfaceKey)!.art" />
                      <span v-else class="desktop-bookmark-icon"><Link :size="21" /></span>
                      <span>{{ label(item) }}</span>
                    </span>
                    <span v-if="!available(item)" class="desktop-disabled-label">已停用</span>
                  </button>
                </ContextMenuTrigger>
                <ContextMenuPortal v-if="!draft" to="#workspace-portals">
                  <ContextMenuContent class="os-menu desktop-context">
                    <ContextMenuItem class="os-menu-item" @select="openFromContext(item)">打开</ContextMenuItem>
                    <ContextMenuItem class="os-menu-item" @select="begin({ pageId: page.id, itemId: item.id })">编辑桌面</ContextMenuItem>
                    <ContextMenuItem class="os-menu-item" @select="remove(item)">从桌面移除</ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenuPortal>
              </ContextMenuRoot>
              <button v-if="draft && !moving && item.kind === 'widget'" class="desktop-remove-widget" type="button"
                :aria-label="'移除' + label(item)" :disabled="busy" @click="remove(item)">
                <X :size="13" aria-hidden="true" />
              </button>
            </div>
            <button v-for="cell in cells" :key="'target:' + cell.x + ':' + cell.y" class="desktop-position"
              type="button" :style="style(cell)" :aria-label="'放到第 ' + (cell.y + 1) + ' 行第 ' + (cell.x + 1) + ' 列'"
              @click="placeAt(cell)"><Plus :size="18" /></button>
          </div>
        </Transition>
      </div>
    </div>

    <footer class="desktop-controls">
      <div v-if="notice" class="desktop-notice">
        <span role="status">{{ notice }}</span>
        <button v-if="undo" class="secondary-button" type="button" @click="undoRemoval">撤销移除</button>
      </div>
      <nav v-if="scene.pages.length > 1 || draft" class="desktop-pager" aria-label="桌面分页">
        <button type="button" class="icon-button" aria-label="上一页" :disabled="pageIndex === 0 || busy"
          @click="selectPage(scene.pages[pageIndex - 1].id)"><ChevronLeft :size="17" /></button>
        <button v-for="(entry, index) in scene.pages" :key="entry.id" type="button" class="desktop-page-dot"
          :aria-label="'第 ' + (index + 1) + ' 页'" :aria-current="entry.id === page.id ? 'page' : undefined"
          :disabled="busy" @click="selectPage(entry.id)"></button>
        <button type="button" class="icon-button" aria-label="下一页" :disabled="pageIndex === scene.pages.length - 1 || busy"
          @click="selectPage(scene.pages[pageIndex + 1].id)"><ChevronRight :size="17" /></button>
        <button v-if="draft" type="button" class="icon-button" aria-label="新建空白页"
          :disabled="scene.pages.length >= maxDesktopPages || busy" @click="addPage"><Plus :size="17" /></button>
      </nav>
      <nav v-if="draft" class="desktop-edit-dock" aria-label="桌面编辑工具">
        <template v-if="moving"><button class="secondary-button" type="button" @click="stopMoving">取消放置</button></template>
        <template v-else>
          <button ref="editorButton" class="secondary-button" type="button" @click="panel = 'widgets'"><Plus :size="16" /> 小组件</button>
          <button class="secondary-button" type="button" @click="panel = 'shortcuts'"><Grid2X2 :size="16" /> 快捷方式</button>
          <button class="secondary-button" type="button" @click="panel = 'pages'"><LayoutGrid :size="16" /> 我的桌面</button>
        </template>
      </nav>
    </footer>
  </section>

  <DialogRoot :open="!!panel && interactive" @update:open="(value) => { if (!value) panel = undefined }">
    <DialogPortal to="#workspace-portals">
      <DialogOverlay class="dialog-overlay desktop-panel-overlay" />
      <DialogContent class="confirm-dialog desktop-panel" :data-panel="renderedPanel" :inert="!panel || !interactive"
        :aria-describedby="undefined"
        @close-auto-focus.prevent="() => { if (!moving) editorButton?.focus({ preventScroll: true }) }">
        <header class="desktop-panel-header">
          <DialogTitle>{{ panelTitle }}</DialogTitle>
          <DialogClose as-child><button class="icon-button" type="button" aria-label="关闭面板"><X :size="20" /></button></DialogClose>
        </header>
        <WidgetLibrary v-if="renderedPanel === 'widgets'" :pages="scene.pages" :page-id="page.id"
          :active="panel === 'widgets' && interactive" @add="addWidget" />
        <div v-else-if="renderedPanel === 'shortcuts'" class="desktop-shortcut-list">
          <button v-for="app in workspace.availableApps" :key="app.key" class="secondary-button" type="button" @click="addShortcut(app.key)">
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
          <template v-if="configuration.kind === 'widget'">
            <label class="plugin-field-label">尺寸
              <select v-model="configuration.size" class="workspace-field">
                <option v-for="size in widgetSizes(configuration.key)" :key="size" :value="size">{{ desktopSizes[size].label }}
                  {{ desktopSizes[size].columns }} × {{ desktopSizes[size].rows }}</option>
              </select>
            </label>
            <WidgetOptionsFields :model-value="configuration.options ?? {}" :entry="configuration.key" @update:model-value="setOptions" />
          </template>
          <label v-else class="plugin-field-label">显示名称
            <input class="workspace-field" :value="configuration.name" :placeholder="label(configuration)" maxlength="80" @input="setName" />
          </label>
          <div class="plugin-actions">
            <button type="button" class="secondary-button" @click="remove(configuration)">从桌面移除</button>
            <button type="button" class="secondary-button" @click="startMoving">移动</button>
            <button type="button" class="primary-button" @click="applyConfiguration">应用</button>
          </div>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
