<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, provide, ref, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useDocumentVisibility, useMediaQuery, usePreferredDark } from '@vueuse/core'
import { AppWindow, ChevronDown, Search, X } from 'lucide-vue-next'
import AppIcon from '@/launcher/AppIcon.vue'
import EntryMenu from '@/launcher/EntryMenu.vue'
import WindowFrame from '@/launcher/WindowFrame.vue'
import TaskOverview from '@/launcher/TaskOverview.vue'
import DesktopWorkspace from '@/launcher/DesktopWorkspace.vue'
import { openDesktopEditorKey } from '@/launcher/desktopNavigation'
import type { OpenDesktopEditor } from '@/launcher/desktopNavigation'
import { isUpwardGesture, trackTaskPointer } from '@/launcher/taskGesture'
import type { WorkspaceWindow } from '@/launcher/workspace'
import SurfaceBoundary from '@/launcher/SurfaceBoundary.vue'
import { useRoute } from 'vue-router'
import type { OpenEntry, OpenInstalledPlugins, OpenSettings, SurfaceKey, TaskPreview } from '@/launcher/contract'
import { openEntryKey, openInstalledPluginsKey, openSettingsKey } from '@/launcher/contract'
import { appearanceKey, wallpapers } from '@/launcher/appearance'
import { windowPreset } from '@/launcher/windowGeometry'
import { marketKey, recentKey, settingsKey } from '@/launcher/registry'
import { settingsFromQuery } from '@/launcher/settingsNavigation'
import { useWorkspace } from '@/launcher/workspace'
import { useBookmarks } from '@/plugins/bookmarkStore'
import { recordOpen } from '@/plugins/history'
import { surfaceVisibility } from '@/plugins/visibility'
import '@/launcher/workspace.css'
import '@/launcher/task-overview.css'
import '@/launcher/workspace-motion.css'

const workspace = useWorkspace()
const route = useRoute()
const bookmarks = useBookmarks()
const compact = useMediaQuery('(max-width: 47.9375rem)')
const documentVisibility = useDocumentVisibility()
provide(surfaceVisibility, computed(() => documentVisibility.value === 'visible'))
const systemDark = usePreferredDark()
const theme = computed(() => workspace.preferences.theme === 'system'
  ? (systemDark.value ? 'dark' : 'light') : workspace.preferences.theme)
provide(appearanceKey, theme)
const wallpaper = computed(() => wallpapers[workspace.preferences.wallpaper])
const query = ref('')
const stage = ref<HTMLElement>()
const searchInput = ref<HTMLInputElement>()
const launcherClose = ref<HTMLButtonElement>()
const launcherDock = ref<HTMLButtonElement>()
const launcherGrid = ref<HTMLElement>()
let launcherOrigin: HTMLElement | undefined
let launcherScroll = 0
const overview = ref<{ focus: (control?: 'back' | 'card') => void }>()
const overviewOpen = ref(false)
const launcherVisible = computed(() => workspace.launcherFront && !overviewOpen.value)
const desktop = ref<InstanceType<typeof DesktopWorkspace>>()
const candidate = ref(0)
watch(query, () => { candidate.value = 0 })
const gestureButton = ref<HTMLButtonElement>()
let overviewOrigin: HTMLElement | undefined
const previews = ref(new Map<SurfaceKey, TaskPreview>())
type WindowFrameHandle = Pick<InstanceType<typeof WindowFrame>, 'focus' | 'readPreview' | 'animateMode'>
const frames = new Map<SurfaceKey, WindowFrameHandle>()
const origins = new Map<SurfaceKey, HTMLElement>()

const appByKey = computed(() => new Map(workspace.availableApps.map((app) => [app.key, app])))
const matchedApps = computed(() => {
  const term = query.value.trim().toLocaleLowerCase()
  return workspace.allApps.filter((app) => !term ||
    [app.label, app.pluginName, app.pluginId, ...(app.keywords ?? [])]
      .some((text) => text.toLocaleLowerCase().includes(term))).sort((a,b) => Number(!appByKey.value.has(a.key)) - Number(!appByKey.value.has(b.key)))
})
const orderedWindows = computed(() => [...workspace.windows].sort((a, b) => a.order - b.order))
const frontWindow = computed(() => workspace.windows.find((item) => item.key === workspace.activeKey))
const dockState = computed(() => new Map(workspace.windows.map((item) => [
  item.key, item.minimized ? 'minimized' : workspace.activeKey === item.key ? 'active' : 'background',
] as const)))
const dockStateLabels = { minimized: '已最小化', active: '当前窗口', background: '后台窗口' }
const dock = computed(() => {
  const pinned = new Set(workspace.visiblePins.filter((pin) => pin.kind === 'entry').map((pin) => pin.key))
  const keys = new Set([...pinned, ...orderedWindows.value.map((item) => item.key)])
  keys.delete(settingsKey)
  return Array.from(keys).flatMap((key) => {
    const app = appByKey.value.get(key)
    return app ? [{ ...app, temporary: !pinned.has(key) }] : []
  })
})
const firstTemporary = computed(() => dock.value.find((app) => app.temporary)?.key)
function dockLabel(label: string, key: SurfaceKey) {
  const state = dockState.value.get(key)
  return state ? label + '，' + dockStateLabels[state] : label
}
const renderedWindows = computed(() => workspace.windows.flatMap((item) => {
  const app = appByKey.value.get(item.key)
  return app ? [{ item, app }] : []
}))
const taskCards = computed(() => orderedWindows.value.flatMap((item) => {
  const app = appByKey.value.get(item.key)
  return app ? [{ item, app, preview: previews.value.get(item.key) }] : []
}))
const windowLayerVisible = computed(() => !workspace.desktopFront && !workspace.launcherFront && !overviewOpen.value)
const fullScreenOnApp = computed(() => windowLayerVisible.value && !!frontWindow.value && !frontWindow.value.floating)
function windowShown(item: WorkspaceWindow) {
  return windowLayerVisible.value && !item.minimized
    && (!(compact.value || frontWindow.value?.maximized) || workspace.activeKey === item.key)
}

function deactivateSurface(element: Element) {
  if (element instanceof HTMLElement) element.inert = true
}

function visibleOrigin(element: HTMLElement | undefined) {
  return !!element?.isConnected && !element.closest('[inert]') && element.getClientRects().length > 0
}

function recordFrame(key: SurfaceKey, component: Element | ComponentPublicInstance | null) {
  if (component && 'readPreview' in component && 'focus' in component && 'animateMode' in component) {
    frames.set(key, component as WindowFrameHandle)
  } else frames.delete(key)
}

function focusFrame(key: SurfaceKey) {
  void nextTick(() => frames.get(key)?.focus())
}

const openEntry: OpenEntry = (key, origin, target) => {
  const position = key === settingsKey ? 0 : workspace.windows.length % 4
  const size = windowPreset(key).initial
  const x = ((stage.value?.clientWidth ?? 760) - size.width) / 2 + position * 38
  const y = ((stage.value?.clientHeight ?? 540) - size.height) / 2 + position * 25
  if (!workspace.open(key, { x: Math.max(8, x), y: Math.max(8, y) })) return
  overviewOpen.value = false
  const current = workspace.windows.find(item => item.key === key)
  if (current && target) current.target = target
  const trigger = origin?.closest('.launcher') ? launcherOrigin : origin
  if (trigger) origins.set(key, trigger)
  focusFrame(key)
  if (key !== recentKey) void recordOpen({ kind: 'entry', id: key }).catch(() => {})
}
provide(openEntryKey, openEntry)

onMounted(() => {
  void workspace.refreshInstalled()
  void workspace.refreshLayout()
  bookmarks.start()
})
watch(() => workspace.windows.map((item) => item.key), (keys) => {
  for (const key of origins.keys()) if (!keys.includes(key)) origins.delete(key)
})
watch(launcherVisible, (showing) => {
  if (showing) void nextTick(() => { if (launcherGrid.value) launcherGrid.value.scrollTop = launcherScroll })
})

function openFromButton(key: SurfaceKey, event: MouseEvent) {
  if (event.currentTarget instanceof HTMLElement) openEntry(key, event.currentTarget)
}

const openSettings: OpenSettings = (target, origin) => {
  if (target || !dockState.value.has(settingsKey)) workspace.settingsTarget = target
  openEntry(settingsKey, origin)
}
provide(openSettingsKey, openSettings)
const openInstalledPlugins: OpenInstalledPlugins = (pluginId, origin) => {
  workspace.installedTarget = { pluginId }
  openEntry(marketKey, origin)
}
provide(openInstalledPluginsKey, openInstalledPlugins)
const editDesktop: OpenDesktopEditor = (target) => {
  overviewOpen.value = false
  workspace.showDesktop()
  void nextTick(() => desktop.value?.begin(target))
}
provide(openDesktopEditorKey, editDesktop)
watch(() => [route.query.settings, route.query.plugin], ([section, pluginId]) => {
  const target = settingsFromQuery(section, pluginId)
  if (target) void nextTick(() => openSettings(target))
}, { immediate: true })

function chooseApp(app: (typeof matchedApps.value)[number], origin?: HTMLElement) {
  if (!appByKey.value.has(app.key)) openSettings({ section: 'plugins', pluginId: app.pluginId }, origin)
  else if (app.key === settingsKey) openSettings(undefined, origin)
  else openEntry(app.key, origin)
}

function findShortcut(event: KeyboardEvent) {
  if (event.key !== '/' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey
    || workspace.activeKey || workspace.launcherFront || overviewOpen.value || document.querySelector('[aria-modal="true"]')
    || (event.target as HTMLElement)?.closest('input,textarea,[contenteditable]')) return
  event.preventDefault()
  launcherDock.value?.click()
  void nextTick(() => searchInput.value?.focus())
}
onMounted(() => window.addEventListener('keydown', findShortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', findShortcut))
function navigate(event: KeyboardEvent) {
  if (event.isComposing || !matchedApps.value.length) return
  const steps: Record<string,number> = { ArrowDown:1, ArrowUp:-1 }
  if (!Object.hasOwn(steps,event.key)) return
  event.preventDefault()
  const count = matchedApps.value.length
  candidate.value = (candidate.value + steps[event.key] + count) % count
  launcherGrid.value?.children[candidate.value]?.scrollIntoView({ block:'nearest' })
}

function searchSubmit() {
  const match = matchedApps.value[candidate.value]
  if (match && appByKey.value.has(match.key)) chooseApp(match, searchInput.value)
}

function showLauncher(event: MouseEvent) {
  if (workspace.launcherFront && !overviewOpen.value) {
    hideLauncher()
    return
  }
  overviewOpen.value = false
  launcherOrigin = event.currentTarget instanceof HTMLElement ? event.currentTarget : launcherDock.value
  query.value = ''
  launcherScroll = 0
  workspace.showLauncher()
  void nextTick(() => {
    const firstControl = compact.value && event.detail > 0 ? launcherClose.value : searchInput.value
    firstControl?.focus({ preventScroll: true })
  })
}

function hideLauncher() {
  workspace.hideLauncher()
  const trigger = launcherOrigin
  void nextTick(() => {
    if (visibleOrigin(trigger)) trigger?.focus({ preventScroll: true })
    else fallbackFocus()
  })
}

function openOverview(origin?: HTMLElement) {
  overviewOrigin = origin ?? gestureButton.value
  previews.value = new Map(orderedWindows.value.flatMap(({ key }) => {
    const preview = frames.get(key)?.readPreview()
    return preview ? [[key, preview]] : []
  }))
  overviewOpen.value = true
  void nextTick(() => overview.value?.focus())
}

function dismissOverview() {
  overviewOpen.value = false
  const trigger = overviewOrigin
  void nextTick(() => {
    if (visibleOrigin(trigger)) trigger?.focus({ preventScroll: true })
    else fallbackFocus()
  })
}

function toggleOverview(origin?: HTMLElement) {
  if (overviewOpen.value) dismissOverview()
  else openOverview(origin)
}

const gesture = trackTaskPointer((x, y) => {
  if (isUpwardGesture(x, y, 34)) toggleOverview(gestureButton.value)
})

function onGestureClick(event: MouseEvent) {
  if (gesture.click(event)) toggleOverview(gestureButton.value)
}

function escapeWorkspace(event: KeyboardEvent) {
  const insidePortal = event.composedPath().some((node) => node instanceof HTMLElement && node.id === 'workspace-portals')
  if (event.defaultPrevented || insidePortal
    || document.querySelector('#workspace-portals :is(.os-menu, .confirm-dialog)[data-state="open"]')) return
  if (overviewOpen.value) {
    event.preventDefault()
    dismissOverview()
  } else if (workspace.launcherFront) {
    event.preventDefault()
    hideLauncher()
  } else if (!workspace.activeKey && desktop.value?.escape()) event.preventDefault()
}

function restoreTask(key: SurfaceKey) {
  workspace.focus(key)
  overviewOpen.value = false
  focusFrame(key)
}

function floatTask(key: SurfaceKey) {
  const width = stage.value?.clientWidth ?? 390
  const height = stage.value?.clientHeight ?? 750
  workspace.setFloating(key, true, { x: Math.max(12, width - 255 - 18), y: Math.max(12, Math.round(height / 6)) })
  overviewOpen.value = false
  focusFrame(key)
}

function expandWindow(key: SurfaceKey) {
  const changeMode = () => {
    if (compact.value) workspace.setFloating(key, false)
    else workspace.maximize(key)
  }
  const frame = frames.get(key)
  if (frame) frame.animateMode(changeMode)
  else changeMode()
  focusFrame(key)
}

function mayClose(keys: SurfaceKey[]) {
  return !workspace.windows.some(item => keys.includes(item.key) && item.dirty)
    || window.confirm('有尚未保存的内容。放弃修改并关闭？')
}
function closeTask(key: SurfaceKey) {
  if (!mayClose([key])) return
  workspace.close(key)
  void nextTick(() => overview.value?.focus('card'))
}

function closeUnretained() {
  if (!mayClose(workspace.windows.filter(item => !item.retained).map(item => item.key))) return
  workspace.closeUnretained()
  void nextTick(() => overview.value?.focus('card'))
}

function fallbackFocus() {
  if (workspace.activeKey) focusFrame(workspace.activeKey)
  else launcherDock.value?.focus({ preventScroll: true })
}

function showDesktop() {
  workspace.showDesktop()
  void nextTick(fallbackFocus)
}

function closeWindow(key: SurfaceKey) {
  if (!mayClose([key])) return
  const trigger = origins.get(key)
  origins.delete(key)
  workspace.close(key)
  void nextTick(() => {
    if (compact.value && workspace.activeKey) focusFrame(workspace.activeKey)
    else if (visibleOrigin(trigger)) trigger?.focus({ preventScroll: true })
    else fallbackFocus()
  })
}

function minimizeWindow(key: SurfaceKey) {
  workspace.minimize(key)
  void nextTick(fallbackFocus)
}
</script>

<template>
  <main class="workspace" :data-theme="theme" :data-transparency="workspace.preferences.transparency"
    :data-launcher="launcherVisible" :data-front-window="fullScreenOnApp"
    :data-overview="overviewOpen"
    :style="{ '--workspace-wallpaper': 'url(' + wallpaper.url + ')' }"
    @keydown.esc="escapeWorkspace">
    <div ref="stage" class="workspace-stage">
      <DesktopWorkspace ref="desktop" :shown="!overviewOpen" :compact="compact"
        :interactive="!workspace.launcherFront && !overviewOpen && !workspace.activeKey"
        />

      <Transition name="launcher-surface" @before-leave="deactivateSurface">
        <section v-if="launcherVisible" class="launcher" aria-labelledby="launcher-title">
          <div class="launcher-inner">
            <div class="launcher-heading">
              <h1 id="launcher-title">全部程序</h1>
              <div class="launcher-heading-actions">
                <button ref="launcherClose" class="icon-button launcher-close" type="button" aria-label="收起启动器" @click="hideLauncher">
                  <ChevronDown v-if="compact" :size="22" />
                  <X v-else :size="18" />
                </button>
              </div>
            </div>
            <form class="launcher-search" role="search" @submit.prevent="searchSubmit">
              <Search :size="18" aria-hidden="true" />
              <input ref="searchInput" @keydown="navigate" v-model="query" aria-label="查找程序" placeholder="查找程序" autocomplete="off" />
              <button v-if="query" class="icon-button" type="button" aria-label="清空查找" @click="query = ''">
                <X :size="17" />
              </button>
            </form>
            <ul v-if="matchedApps.length" ref="launcherGrid" class="launcher-grid"
              @scroll="launcherScroll = ($event.currentTarget as HTMLElement).scrollTop">
              <li v-for="(app,index) in matchedApps" :data-candidate="!!query && candidate === index" :key="app.key" class="launcher-tile"
                :data-disabled="!appByKey.has(app.key)">
                <button class="tile-open" type="button" :title="app.description"
                  :aria-label="!appByKey.has(app.key) ? app.label + '已停用，打开插件设置' : undefined"
                  @click="chooseApp(app, $event.currentTarget as HTMLElement)">
                  <AppIcon :icon="app.icon" :art="app.art" />
                  <strong>{{ app.label }}</strong>
                  <small v-if="!appByKey.has(app.key)">前往启用</small>
                </button>
                <EntryMenu v-if="appByKey.has(app.key) && app.key !== settingsKey"
                  :label="app.label" :pin="{ kind: 'entry', key: app.key }"
                  @shortcut="editDesktop({ shortcut: app.key }, launcherDock)" />
              </li>
            </ul>
            <p v-else class="launcher-empty" role="status">没有匹配的程序。</p>
          </div>
        </section>
      </Transition>

      <button v-if="compact && !overviewOpen && !workspace.launcherFront && !fullScreenOnApp && orderedWindows.length"
        type="button" class="task-control desktop-tasks" @click="openOverview($event.currentTarget as HTMLElement)">
        <AppWindow :size="17" /> 多任务
      </button>

      <TransitionGroup name="window-surface" tag="div" class="window-layer" @before-leave="deactivateSurface">
        <WindowFrame v-for="({ item, app }, layer) in renderedWindows" :key="item.key"
          :ref="(element) => recordFrame(item.key, element)"
          v-show="windowShown(item)"
          :label="app.label" :icon="app.icon" :art="app.art" :window-state="item" :layer="layer + 1"
          :active="workspace.activeKey === item.key" :compact="compact"
          :visible="windowShown(item)"
          @focus="workspace.focus(item.key)" @move="workspace.move(item.key, $event, compact)" @resize="workspace.resize(item.key, $event)"
          @minimize="minimizeWindow(item.key)" @maximize="expandWindow(item.key)"
          @close="closeWindow(item.key)" @back="showDesktop">
          <SurfaceBoundary><component :is="app.component" /></SurfaceBoundary>
        </WindowFrame>
      </TransitionGroup>
      <Transition name="overview-surface" @before-leave="deactivateSurface">
        <TaskOverview v-if="overviewOpen" ref="overview" :tasks="taskCards" :active-key="workspace.activeKey" :compact="compact"
          @dismiss="dismissOverview" @restore="restoreTask" @float="floatTask" @minimize="workspace.minimize"
          @retain="workspace.toggleRetained" @close="closeTask" @close-unretained="closeUnretained" />
      </Transition>
    </div>

    <footer class="workspace-footer">
      <nav class="dock" aria-label="Dock">
        <button ref="launcherDock" class="dock-entry" type="button" :aria-pressed="workspace.launcherFront" @click="showLauncher">
          <AppIcon icon="launcher" /><span>启动器</span>
        </button>
        <button class="dock-entry" type="button" :aria-pressed="workspace.activeKey === settingsKey"
          :aria-label="dockLabel('系统设置', settingsKey)" @click="openSettings(undefined, $event.currentTarget as HTMLElement)">
          <AppIcon icon="settings" /><span>系统设置</span>
          <span v-if="dockState.has(settingsKey)" class="dock-indicator" :data-state="dockState.get(settingsKey)" aria-hidden="true"></span>
        </button>
        <template v-for="app in dock" :key="app.key">
          <span v-if="app.key === firstTemporary" class="dock-divider" aria-hidden="true"></span>
          <button class="dock-entry" type="button"
            :aria-pressed="workspace.activeKey === app.key" :aria-label="dockLabel(app.label, app.key)"
            @click="openFromButton(app.key, $event)">
            <AppIcon :icon="app.icon" :art="app.art" /><span>{{ app.label }}</span>
            <span v-if="dockState.has(app.key)" class="dock-indicator" :data-state="dockState.get(app.key)" aria-hidden="true"></span>
          </button>
        </template>
      </nav>
      <button ref="gestureButton" type="button" class="workspace-gesture"
        :aria-label="overviewOpen ? '关闭任务概览' : '打开任务概览'" :aria-expanded="overviewOpen"
        :aria-controls="overviewOpen ? 'task-overview' : undefined"
        @click="onGestureClick" @pointerdown="gesture.start" @pointermove="gesture.move" @pointerup="gesture.end"
        @pointercancel="gesture.cancel" @lostpointercapture="gesture.cancel"></button>
    </footer>
    <div id="workspace-portals"></div>
  </main>
</template>
