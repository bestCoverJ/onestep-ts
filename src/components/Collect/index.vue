<script setup lang="ts">
import { computed, inject, nextTick, onScopeDispose, ref, useId, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { NConfigProvider, NForm, NFormItem, NInput, darkTheme, zhCN } from 'naive-ui'
import {
  AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogRoot, AlertDialogTitle,
  ContextMenuContent, ContextMenuPortal, ContextMenuRoot, ContextMenuTrigger,
  DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle,
  DropdownMenuContent, DropdownMenuPortal, DropdownMenuRoot, DropdownMenuTrigger,
} from 'reka-ui'
import { ArrowDown, ArrowUp, ArrowUpRight, Bookmark, ChevronRight, Ellipsis, Folder, Link, Pencil, Pin, PinOff, Plus, Trash2 } from 'lucide-vue-next'
import ContentNavigation from '@/launcher/ContentNavigation.vue'
import { sessionKey } from '@/launcher/contract'
import { openDesktopEditorKey } from '@/launcher/desktopNavigation'
import { compactWindowKey } from '@/launcher/contract'
import { appearanceKey } from '@/launcher/appearance'
import { useBookmarks } from '@/plugins/bookmarkStore'
import { bookmarkURL } from '@/plugins/bookmarks'
import type { BookmarkRecord } from '@/plugins/bookmarks'
import { useSurfaceVisibility } from '@/plugins/visibility'
import BookmarkMenuItems from './BookmarkMenuItems.vue'
import './collect.css'

type RowAction = 'open' | 'edit' | 'pin' | 'delete' | -1 | 1
type MenuMode = 'context' | 'dropdown'

const bookmarks = useBookmarks()
const { rows: storedRows, ready, error: storageError } = storeToRefs(bookmarks)
const { open: openBookmark, runMigration } = bookmarks
const compact = inject(compactWindowKey, ref(false))
const visible = useSurfaceVisibility()
const theme = inject(appearanceKey, ref('light'))
const isDark = computed(() => theme.value === 'dark')
const themeOverrides = computed(() => ({
  common: {
    fontFamily: 'var(--onestep-font)',
    primaryColor: isDark.value ? '#98d1f1' : '#245687',
    primaryColorHover: isDark.value ? '#b5e0f7' : '#346b9f',
    primaryColorPressed: isDark.value ? '#78b9e0' : '#204972',
    borderRadius: '9px',
  },
}))

const navigation = ref<InstanceType<typeof ContentNavigation>>()
const panel = ref<HTMLElement>()
const addButton = ref<HTMLButtonElement>()
const nameId = useId()
const urlId = useId()
const deleteErrorId = useId()
const detailOpen = ref(false)
const formError = ref('')
const invalidField = ref<'name' | 'url'>()
const actionError = ref('')
const saving = ref(false)
const formOpen = ref(false)
const editing = ref<BookmarkRecord>()
const deleteTarget = ref<BookmarkRecord>()
const deleteError = ref('')
const menu = ref<{ id: string; mode: MenuMode }>()
const sheetTarget = ref<BookmarkRecord>()
const form = ref({ name: '', url: '', group: '' })
const groupFilter = ref<string | null>(null)
const query = ref('')
const groups = computed(() => {
  const map = new Map<string, BookmarkRecord[]>()
  for (const row of storedRows.value) {
    const group = map.get(row.group) ?? []
    group.push(row)
    map.set(row.group, group)
  }
  return map
})
const groupNames = computed(() => [...groups.value.keys()].sort((a, b) => a.localeCompare(b, 'zh-CN')))
const groupTitle = computed(() => groupFilter.value === null ? '全部收藏' : groupFilter.value || '未分组')
const rows = computed(() => {
  const group = groupFilter.value === null ? storedRows.value : groups.value.get(groupFilter.value) ?? []
  const term = query.value.trim().toLocaleLowerCase()
  return term ? group.filter((row) => [row.name, row.url].some((value) => value.toLocaleLowerCase().includes(term))) : group
})
const order = computed(() => new Map([...groups.value.values()].flatMap((group) =>
  group.map((row, index) => [row.id, { up: index > 0, down: index < group.length - 1 }] as const))))

let origin: { id: string; element?: HTMLElement } | undefined
let dialogReturn: HTMLElement | undefined
let successors: string[] = []
let continuedTab = false
let press: { id: number; x: number; y: number; startedAt: number } | undefined
let heldLink: { id: string; until: number } | undefined

const session = inject(sessionKey)
const addCard = inject(openDesktopEditorKey)
watch(() => session?.target, target => {
  if (!session || !target) return
  session.target = undefined
  if (formOpen.value) { detailOpen.value = true; return }
  groupFilter.value = target.group ?? null
  detailOpen.value = true
  query.value = ''
  void nextTick(() => navigation.value?.open(undefined,true))
}, { immediate:true })
watch([ready, groupNames], ([loaded,names]) => {
  if (loaded && names.length <= 1 && groupFilter.value === null) detailOpen.value = true
}, {immediate:true})
watch(formOpen, value => { if (session) session.dirty = value })
function selectGroup(group: string | null, event: MouseEvent) {
  if (formOpen.value && (saving.value || !window.confirm('放弃修改并切换分组？'))) return
  formOpen.value = false
  const changed = groupFilter.value !== group
  groupFilter.value = group
  navigation.value?.open(event, changed)
}

function message(cause: unknown) {
  return cause instanceof Error ? cause.message : '无法保存收藏。'
}

function rowControl(id: string, link = false) {
  const attribute = link ? 'data-bookmark-link' : 'data-bookmark-actions'
  return panel.value?.querySelector<HTMLElement>('[' + attribute + '="' + id + '"]') ?? undefined
}

function focusable(element: HTMLElement | undefined): element is HTMLElement {
  return !!element?.isConnected && !element.closest('[inert], [aria-hidden="true"]') && element.getClientRects().length > 0
}

function returnTo(target?: HTMLElement, afterDialog = false) {
  const restore = () => {
    if (!visible.value || formOpen.value || deleteTarget.value || sheetTarget.value) return
    if (focusable(target)) target.focus()
    else if (focusable(addButton.value)) addButton.value.focus()
  }
  if (afterDialog) requestAnimationFrame(() => { void nextTick(restore) })
  else void nextTick(restore)
}

function showMenu(row: BookmarkRecord, mode: MenuMode, opened: boolean) {
  if (opened) {
    if (menu.value?.id !== row.id || menu.value.mode !== mode) {
      if (mode === 'dropdown' || origin?.id !== row.id) origin = { id: row.id, element: rowControl(row.id) }
      menu.value = { id: row.id, mode }
      continuedTab = false
    }
  } else if (menu.value?.id === row.id && menu.value.mode === mode) menu.value = undefined
}

function contextOrigin(row: BookmarkRecord, event: MouseEvent) {
  if (compact.value) {
    event.preventDefault()
    return
  }
  const target = event.target instanceof Element ? event.target.closest<HTMLElement>('button, a') : undefined
  origin = { id: row.id, element: target ?? rowControl(row.id) }
}

function keyboardMenu(row: BookmarkRecord, event: KeyboardEvent) {
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return
  event.preventDefault()
  const element = event.target instanceof HTMLElement ? event.target : rowControl(row.id)
  if (compact.value) openSheet(row, element)
  else {
    origin = { id: row.id, element }
    continuedTab = false
    menu.value = { id: row.id, mode: 'dropdown' }
  }
}

function tabFromMenu(event: KeyboardEvent) {
  event.preventDefault()
  const anchor = origin?.element
  const elements = Array.from(document.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]',
  )).filter((el) => el.tabIndex >= 0 && !el.closest('#workspace-portals') && focusable(el))
  const index = anchor ? elements.indexOf(anchor) : -1
  const next = index < 0 ? anchor : elements[index + (event.shiftKey ? -1 : 1)] ?? anchor
  continuedTab = true
  menu.value = undefined
  returnTo(next, true)
}

function closeMenuFocus(event: Event, id: string) {
  event.preventDefault()
  if (!continuedTab && origin?.id === id && !menu.value) returnTo(origin.element)
}

function openSheet(row: BookmarkRecord, element?: HTMLElement) {
  origin = { id: row.id, element: element ?? rowControl(row.id) }
  sheetTarget.value = row
}

function cancelPress() {
  press = undefined
}

function hold(event: PointerEvent) {
  if (!compact.value || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return
  if (event.target instanceof Element && event.target.closest('button')) return
  press = { id: event.pointerId, x: event.clientX, y: event.clientY, startedAt: performance.now() }
}

function releasePress(row: BookmarkRecord, event: PointerEvent) {
  if (press?.id !== event.pointerId) return
  const { startedAt, x, y } = press
  cancelPress()
  const now = performance.now()
  if (now - startedAt < 520 || Math.hypot(event.clientX - x, event.clientY - y) > 10) return
  event.preventDefault()
  heldLink = { id: row.id, until: now + 850 }
  // Open after the native tap has settled so the focus scope keeps its target.
  requestAnimationFrame(() => { if (visible.value) openSheet(row, rowControl(row.id, true)) })
}

function movePress(event: PointerEvent) {
  if (press?.id === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) cancelPress()
}

function follow(row: BookmarkRecord, event: MouseEvent) {
  if (event.detail > 0 && heldLink?.id === row.id && performance.now() < heldLink.until) {
    heldLink = undefined
    return
  }
  openBookmark(row.id)
}

watch(visible, (showing) => { if (!showing) cancelPress() })
onScopeDispose(cancelPress)

function startEdit(row?: BookmarkRecord) {
  dialogReturn = row ? origin?.element ?? rowControl(row.id) : addButton.value
  editing.value = row
  formError.value = ''
  invalidField.value = undefined
  form.value = { name: row?.name ?? '', url: row?.url ?? '', group: row?.group ?? groupFilter.value ?? '' }
  formOpen.value = true
  navigation.value?.setPageScroll(0)
  focusField(nameId)
}

function focusField(id: string) {
  void nextTick(() => document.getElementById(id)?.focus())
}

function cancelForm() {
  if (saving.value) return
  formOpen.value = false
  returnTo(dialogReturn,true)
}

function unchanged(snapshot: BookmarkRecord, current: BookmarkRecord | undefined) {
  if (!current || current.name !== snapshot.name || current.url !== snapshot.url || current.group !== snapshot.group) {
    throw new Error('此收藏已变更，请重新打开后操作。')
  }
  return current
}

async function saveForm() {
  if (saving.value) return
  const name = form.value.name.trim()
  const url = bookmarkURL(form.value.url)
  if (!name || !url) {
    invalidField.value = !name ? 'name' : 'url'
    formError.value = !name ? '请输入链接名称。' : '请输入以 http:// 或 https:// 开头的有效网址。'
    focusField(!name ? nameId : urlId)
    return
  }
  const snapshot = editing.value
  const group = form.value.group.trim()
  saving.value = true
  invalidField.value = undefined
  formError.value = ''
  try {
    await bookmarks.save((current) => {
      if (!snapshot) return [...current, { id: crypto.randomUUID(), name, url, group, pinned: false }]
      const existing = unchanged(snapshot, current.find((row) => row.id === snapshot.id))
      return current.map((row) => row.id === existing.id ? { ...row, name, url, group } : row)
    })
    if (snapshot && groupFilter.value !== null) groupFilter.value = group
    formOpen.value = false
    returnTo(dialogReturn,true)
  } catch (cause) {
    formError.value = message(cause)
    focusField(nameId)
  } finally {
    saving.value = false
  }
}

async function changeRow(row: BookmarkRecord, operation: 'pin' | -1 | 1) {
  actionError.value = ''
  try {
    await bookmarks.save((current) => {
      const index = current.findIndex((item) => item.id === row.id)
      const existing = current[index]
      if (!existing) throw new Error('收藏已移除。')
      if (operation === 'pin') return current.map((item) => item.id === row.id ? { ...item, pinned: !item.pinned } : item)
      const positions = current.flatMap((item, position) => item.group === existing.group ? [position] : [])
      const destination = positions[positions.indexOf(index) + operation]
      if (destination === undefined) return current
      const next = [...current]
      next[index] = current[destination]
      next[destination] = existing
      return next
    })
  } catch (cause) {
    actionError.value = message(cause)
  }
}

function askToDelete(row: BookmarkRecord) {
  dialogReturn = origin?.element ?? rowControl(row.id)
  deleteError.value = ''
  successors = []
  deleteTarget.value = row
}

async function confirmDelete() {
  const target = deleteTarget.value
  if (!target || saving.value) return
  saving.value = true
  deleteError.value = ''
  const group = rows.value.filter((row) => row.group === target.group)
  const index = group.findIndex((row) => row.id === target.id)
  try {
    await bookmarks.save((current) => {
      unchanged(target, current.find((row) => row.id === target.id))
      return current.filter((row) => row.id !== target.id)
    })
    successors = [group[index + 1]?.id, group[index - 1]?.id].filter((id): id is string => Boolean(id))
    deleteTarget.value = undefined
  } catch (cause) {
    deleteError.value = message(cause)
    focusField(deleteErrorId)
  } finally {
    saving.value = false
  }
}

function closeDeleteFocus(event: Event) {
  event.preventDefault()
  const ids = successors
  const fallback = dialogReturn
  void nextTick(() => returnTo(ids.map((id) => rowControl(id, true)).find(focusable) ?? fallback, true))
}

function preventWhileSaving(event: Event) {
  if (saving.value) event.preventDefault()
}

function rowAction(row: BookmarkRecord, action: RowAction) {
  sheetTarget.value = undefined
  if (action === 'open') openBookmark(row.id)
  else if (action === 'edit') startEdit(row)
  else if (action === 'delete') askToDelete(row)
  else void changeRow(row, action)
}
</script>

<template>
  <NConfigProvider abstract :theme="isDark ? darkTheme : null" :theme-overrides="themeOverrides" :locale="zhCN">
    <ContentNavigation ref="navigation" v-model:detail="detailOpen" label="收藏分组" back-label="返回收藏分组">
      <template #navigation="{ split }">
        <h3 v-if="!split">收藏分组</h3>
        <ul class="content-nav-list">
          <li>
            <button type="button" class="content-nav-item" :aria-current="groupFilter === null ? 'page' : undefined"
              @click="selectGroup(null, $event)">
              <Bookmark :size="18" aria-hidden="true" /><span>全部收藏</span>
              <small>{{ storedRows.length }}</small><ChevronRight v-if="!split" :size="16" aria-hidden="true" />
            </button>
          </li>
          <li v-for="group in groupNames" :key="group">
            <button type="button" class="content-nav-item" :aria-current="groupFilter === group ? 'page' : undefined"
              @click="selectGroup(group, $event)">
              <Folder :size="18" aria-hidden="true" /><span>{{ group || '未分组' }}</span>
              <small>{{ groups.get(group)?.length }}</small><ChevronRight v-if="!split" :size="16" aria-hidden="true" />
            </button>
          </li>
        </ul>

      </template>

      <div v-if="formOpen" class="workspace-app" @keydown.esc.stop="cancelForm">
        <h3>{{ editing ? '编辑链接' : '添加链接' }}</h3>
          <NForm class="bookmark-form" :model="form" @submit.prevent="saveForm">
            <NFormItem label="链接名称" path="name" :show-feedback="false" :validation-status="invalidField === 'name' ? 'error' : undefined">
              <NInput v-model:value="form.name" :disabled="saving" :maxlength="300"
                :input-props="{ id: nameId, 'aria-label': '链接名称', 'aria-invalid': invalidField === 'name' }" />
            </NFormItem>
            <NFormItem label="网址" path="url" :show-feedback="false" :validation-status="invalidField === 'url' ? 'error' : undefined">
              <NInput v-model:value="form.url" :disabled="saving" :maxlength="4096" placeholder="https://"
                :input-props="{ id: urlId, 'aria-label': '网址', 'aria-invalid': invalidField === 'url', inputmode: 'url' }" />
            </NFormItem>
            <NFormItem label="分组名称" path="group" :show-feedback="false">
              <NInput v-model:value="form.group" :disabled="saving" :maxlength="80" placeholder="留空时归入未分组"
                :input-props="{ 'aria-label': '分组名称' }" />
            </NFormItem>
            <p v-if="formError" class="error-note" role="alert">{{ formError }}</p>
            <div class="dialog-actions">
              <button class="secondary-button" type="button" :disabled="saving" @click="cancelForm">取消</button>
              <button class="primary-button" type="submit" :disabled="saving">保存</button>
            </div>
          </NForm>
      </div>
      <div v-show="!formOpen" ref="panel" class="workspace-app bookmark-list-page">
        <header class="app-content-heading">

          <div><h3 data-content-heading tabindex="-1">{{ groupTitle }}</h3><p>{{ rows.length }} 条链接 · OneStep 本地</p></div>
          <button v-if="groupFilter !== null && rows.length" type="button" class="secondary-button"
            @click="addCard?.({group:groupFilter ?? undefined})">添加小组件</button>
          <button ref="addButton" class="primary-button" type="button" :disabled="!ready" @click="startEdit()">
            <Plus :size="17" aria-hidden="true" /> 添加链接
          </button>
        </header>
        <label v-if="storedRows.length" class="plugin-field-label bookmark-search">查找收藏
          <input v-model="query" type="search" class="workspace-field" />
        </label>
        <div v-if="storageError" class="plugin-actions">
          <p class="workspace-note error-note" role="status">{{ storageError }}</p>
          <button class="secondary-button" type="button" @click="runMigration">重试读取旧收藏</button>
        </div>
        <p v-if="actionError" class="workspace-note error-note" role="alert">{{ actionError }}</p>
        <div v-if="!rows.length && ready" class="empty-bookmarks">
          <Link :size="29" aria-hidden="true" />
          <p>{{ query.trim() ? '没有匹配的收藏' : '还没有收藏链接' }}</p>
          <button v-if="query" type="button" class="secondary-button" @click="query = ''">清除搜索</button>
        </div>

        <ul v-if="rows.length" class="app-list">
          <ContextMenuRoot v-for="row in rows" :key="row.id" :modal="false"
            :open="menu?.id === row.id && menu.mode === 'context'"
            @update:open="showMenu(row, 'context', $event)">
            <ContextMenuTrigger as-child :disabled="compact">
              <li class="app-list-row bookmark-row" @keydown="keyboardMenu(row, $event)"
                @contextmenu.capture="contextOrigin(row, $event)" @pointerdown="hold"
                @pointermove="movePress" @pointerup="releasePress(row, $event)" @pointercancel="cancelPress">
                <span class="bookmark-mark"><Link :size="18" aria-hidden="true" /></span>
                <a :data-bookmark-link="row.id" class="row-copy bookmark-link" :href="bookmarkURL(row.url)"
                  target="_blank" rel="noopener noreferrer" @click.prevent="follow(row, $event)">
                  <strong>{{ row.name }}{{ row.pinned ? ' · 已固定' : '' }}</strong>
                  <span>{{ groupFilter === null && row.group ? row.group + ' · ' : '' }}{{ row.url }}</span>
                </a>
                <button v-if="compact" :data-bookmark-actions="row.id" class="icon-button bookmark-more" type="button"
                  :aria-label="row.name + '更多操作'" @click="openSheet(row, $event.currentTarget as HTMLElement)">
                  <Ellipsis :size="19" aria-hidden="true" />
                </button>
                <DropdownMenuRoot v-else :modal="false" :open="menu?.id === row.id && menu.mode === 'dropdown'"
                  @update:open="showMenu(row, 'dropdown', $event)">
                  <DropdownMenuTrigger as-child>
                    <button :data-bookmark-actions="row.id" class="icon-button bookmark-more" type="button"
                      :aria-label="row.name + '更多操作'"><Ellipsis :size="19" aria-hidden="true" /></button>
                  </DropdownMenuTrigger>
                  <DropdownMenuPortal to="#workspace-portals">
                    <DropdownMenuContent class="os-menu bookmark-menu" align="end" :side-offset="6" :collision-padding="10"
                      @close-auto-focus="closeMenuFocus($event, row.id)" @keydown.tab.capture="tabFromMenu">
                      <BookmarkMenuItems :pinned="row.pinned" :up="!!order.get(row.id)?.up" :down="!!order.get(row.id)?.down"
                        @action="rowAction(row, $event)" @tab="tabFromMenu" />
                    </DropdownMenuContent>
                  </DropdownMenuPortal>
                </DropdownMenuRoot>
              </li>
            </ContextMenuTrigger>
            <ContextMenuPortal to="#workspace-portals">
              <ContextMenuContent class="os-menu bookmark-menu" :collision-padding="10"
                @close-auto-focus="closeMenuFocus($event, row.id)" @keydown.tab.capture="tabFromMenu">
                <BookmarkMenuItems context :pinned="row.pinned" :up="!!order.get(row.id)?.up" :down="!!order.get(row.id)?.down"
                  @action="rowAction(row, $event)" @tab="tabFromMenu" />
              </ContextMenuContent>
            </ContextMenuPortal>
          </ContextMenuRoot>
        </ul>
      </div>
    </ContentNavigation>

    <DialogRoot :open="!!sheetTarget" @update:open="!$event && (sheetTarget = undefined)">
      <DialogPortal to="#workspace-portals">
        <DialogOverlay class="dialog-overlay" />
        <DialogContent class="confirm-dialog bookmark-action-sheet" :aria-describedby="undefined"
          @close-auto-focus="$event.preventDefault(); returnTo(origin?.element, true)">
          <DialogTitle>{{ sheetTarget?.name }}</DialogTitle>
          <template v-if="sheetTarget">
            <button type="button" @click="rowAction(sheetTarget, 'open')"><ArrowUpRight :size="18" /> 打开链接</button>
            <button type="button" @click="rowAction(sheetTarget, 'edit')"><Pencil :size="18" /> 编辑链接</button>
            <button type="button" @click="rowAction(sheetTarget, 'pin')">
              <PinOff v-if="sheetTarget.pinned" :size="18" /><Pin v-else :size="18" />
              {{ sheetTarget.pinned ? '从桌面取消固定' : '固定到桌面' }}
            </button>
            <button type="button" :disabled="!order.get(sheetTarget.id)?.up" @click="rowAction(sheetTarget, -1)">
              <ArrowUp :size="18" /> 向上移动
            </button>
            <button type="button" :disabled="!order.get(sheetTarget.id)?.down" @click="rowAction(sheetTarget, 1)">
              <ArrowDown :size="18" /> 向下移动
            </button>
            <button class="sheet-danger" type="button" @click="rowAction(sheetTarget, 'delete')"><Trash2 :size="18" /> 删除链接</button>
          </template>
          <DialogClose class="sheet-cancel" type="button">取消</DialogClose>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>



    <AlertDialogRoot :open="!!deleteTarget" @update:open="!$event && !saving && (deleteTarget = undefined)">
      <AlertDialogPortal to="#workspace-portals">
        <AlertDialogOverlay class="dialog-overlay" />
        <AlertDialogContent class="confirm-dialog bookmark-delete" @close-auto-focus="closeDeleteFocus"
          @escape-key-down="preventWhileSaving">
          <AlertDialogTitle>删除收藏链接？</AlertDialogTitle>
          <AlertDialogDescription>「{{ deleteTarget?.name }}」将从收藏夹移除。</AlertDialogDescription>
          <p v-if="deleteError" :id="deleteErrorId" class="error-note" role="alert" tabindex="-1">{{ deleteError }}</p>
          <div class="dialog-actions">
            <AlertDialogCancel class="secondary-button" type="button" :disabled="saving">取消</AlertDialogCancel>
            <button class="danger-button" type="button" :disabled="saving" @click="confirmDelete">删除</button>
          </div>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialogRoot>
  </NConfigProvider>
</template>
