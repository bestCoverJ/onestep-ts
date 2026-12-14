<script setup lang="ts">
import { computed, defineAsyncComponent, inject, nextTick, provide, ref, watch } from 'vue'
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Database, LayoutGrid, Monitor, Paintbrush, Puzzle, X } from 'lucide-vue-next'
import AppIcon from './AppIcon.vue'
import ContentNavigation from './ContentNavigation.vue'
import SettingsSwitch from './SettingsSwitch.vue'
import SettingsSegments from './SettingsSegments.vue'
import DesktopWidget from './DesktopWidget.vue'
import WidgetOptionsFields from './WidgetOptionsFields.vue'
import { desktopSizes } from './desktopLayout'
import { compactWindowKey, openEntryKey, openInstalledPluginsKey } from './contract'
import { openDesktopEditorKey } from './desktopNavigation'
import { cloneDesktop, includePinnedBookmarks } from './desktopLayout'
import type { WidgetOptions } from './desktopLayout'
import { wallpapers } from './appearance'
import type { ThemePreference, Transparency, Wallpaper } from './appearance'
import { localPlugins, bookmarkKey } from './registry'
import { settingsSections } from './settingsNavigation'
import type { SettingsSection } from './settingsNavigation'
import { useWorkspace } from './workspace'
import { useBookmarks } from '@/plugins/bookmarkStore'
import { surfaceVisibility, useSurfaceVisibility } from '@/plugins/visibility'

const BackupPanel = defineAsyncComponent(() => import('./BackupPanel.vue'))
const SystemPluginPreferences = defineAsyncComponent(() => import('./SystemPluginPreferences.vue'))
const workspace = useWorkspace()
const compact = inject(compactWindowKey,ref(false))
const bookmarks = useBookmarks()
const openEntry = inject(openEntryKey)
const openInstalledPlugins = inject(openInstalledPluginsKey)
const editDesktop = inject(openDesktopEditorKey)
const navigation = ref<InstanceType<typeof ContentNavigation>>()
const detail = ref(false)
const detailVisible = ref(false)
const visible = useSurfaceVisibility()
provide(surfaceVisibility, computed(() => visible.value && detailVisible.value))
const section = ref<SettingsSection>('appearance')
const pluginTarget = ref<string>()
const pluginList = ref<HTMLUListElement>()
let pluginListScroll = 0
const categoryQuery = ref('')
const categories = [
  { id: 'appearance', icon: Paintbrush, color: '#7968a8' },
  { id: 'desktop', icon: Monitor, color: '#446b87' },
  { id: 'plugins', icon: Puzzle, color: '#46786f' },
  { id: 'widgets', icon: LayoutGrid, color: '#596ca1' },
  { id: 'backup', icon: Database, color: '#826a51' },
] as const
const matches = computed(() => categories.filter(({ id }) =>
  settingsSections[id].toLocaleLowerCase().includes(categoryQuery.value.trim().toLocaleLowerCase())))
const themeOptions: Record<ThemePreference, string> = { system: '跟随系统', light: '浅色', dark: '深色' }
const transparencyOptions: Record<Transparency, string> = { low: '较低', standard: '标准', high: '较高' }
const pending = ref('')
const error = ref('')
const saved = ref('')
const available = computed(() => new Set(workspace.availableApps.map((app) => app.pluginId)))
const plugins = computed(() => [...new Map(workspace.allApps
  .filter((app) => app.pluginId !== 'onestep.host')
  .map((app) => [app.pluginId, app])).values()])
const selectedPlugin = computed(() => plugins.value.find((app) => app.pluginId === pluginTarget.value))
const selectedInstallation = computed(() => workspace.installed.find(({ manifest }) => manifest.id === pluginTarget.value))
const dockPins = computed(() => workspace.visiblePins.flatMap((pin) => {
  if (pin.kind !== 'entry') return []
  const app = workspace.availableApps.find((candidate) => candidate.key === pin.key)
  return app ? [{ pin, app }] : []
}))
const draggingPin = ref<number>()
function reorder(to: number) {
  const from = draggingPin.value
  draggingPin.value = undefined
  if (from === undefined || from === to) return
  const pin = dockPins.value[from]?.pin
  if (!pin) return
  const direction = to > from ? 1 : -1
  for (let i = from; i !== to; i += direction) workspace.movePin(pin,direction)
}
const desktopPins = computed(() => bookmarks.rows.filter((row) => row.pinned))
const desktop = computed(() => includePinnedBookmarks(workspace.preferences.desktop, bookmarks.rows))
const widgetInstances = computed(() => desktop.value.pages.flatMap((page, index) => page.items.flatMap((item) => {
  const widget = workspace.allWidgets.find(({ key }) => key === item.key)
  return item.kind === 'widget' && widget ? [{ item, widget, pageId: page.id, pageNumber: index + 1 }] : []
})))
const widgetBusy = ref(false)

const widgetTarget = ref<string>()
const current = computed(() => widgetInstances.value.find(row => row.item.id === widgetTarget.value))
async function changeOptions(id: string, options: WidgetOptions) {
  if (widgetBusy.value) return
  const next = cloneDesktop(desktop.value)
  const row = next.pages.flatMap(page => page.items).find(item => item.id === id)
  if (!row) return
  row.options = options
  widgetBusy.value = true
  error.value = saved.value = ''
  try {
    if (await workspace.commitDesktop(next)) saved.value = '已更新此小组件'
    else error.value = workspace.layoutError
  } finally { widgetBusy.value = false }
}
const index: Record<string,string> = {
  'onestep.clock':'时间 表盘 秒 指针 数字 12 24',
  'onestep.weather':'温度 单位 摄氏度 华氏度 地点 城市',
  'onestep.search':'搜索引擎 联想 必应 百度',
  'onestep.recent':'记录 历史',
}
const results = computed(() => categoryQuery.value.trim() ? plugins.value.filter(app =>
  (app.pluginName + ' ' + (index[app.pluginId] ?? '')).toLowerCase().includes(categoryQuery.value.trim().toLowerCase())) : [])

watch(() => workspace.settingsTarget, (target) => {
  if (!target) return
  section.value = target.section
  widgetTarget.value = target.itemId
  categoryQuery.value = ''
  pluginTarget.value = target.pluginId
  pluginListScroll = 0
  error.value = ''
  saved.value = ''
  detail.value = true
  void nextTick(() => navigation.value?.open(undefined, true))
}, { immediate: true })

function openPlugin(id: string) {
  pluginListScroll = navigation.value?.readPageScroll() ?? 0
  pluginTarget.value = id
  navigation.value?.setPageScroll(0)
  navigation.value?.focusHeading()
}

function backToPlugins() {
  const previous = pluginTarget.value
  pluginTarget.value = undefined
  void nextTick(() => {
    navigation.value?.setPageScroll(pluginListScroll)
    const trigger = Array.from(pluginList.value?.querySelectorAll<HTMLButtonElement>('[data-plugin-settings]') ?? [])
      .find((button) => button.dataset.pluginSettings === previous)
    if (trigger) trigger.focus({ preventScroll: true })
    else navigation.value?.focusHeading()
  })
}

function choose(id: SettingsSection, event: MouseEvent) {
  if (id === 'plugins' && section.value === id && pluginTarget.value) {
    backToPlugins()
    return
  }
  widgetTarget.value = undefined
  const changed = section.value !== id
  section.value = id
  if (changed) pluginTarget.value = undefined
  error.value = ''
  saved.value = ''
  navigation.value?.open(event, changed)
}

async function switchPlugin(id: string, name: string) {
  if (pending.value) return
  const enabled = !available.value.has(id)
  if (!enabled && workspace.windows.some(item => item.dirty && item.key.startsWith(id + ':'))
    && !window.confirm('此应用有未保存的内容。放弃修改并停用？')) return
  pending.value = id
  error.value = ''
  saved.value = ''
  try {
    if (localPlugins.some((plugin) => plugin.id === id)) {
      workspace.setPluginEnabled(id, enabled)
      await workspace.waitForLayout()
      if (workspace.layoutError) throw new Error(workspace.layoutError)
    } else {
      const plugin = workspace.installed.find((item) => item.manifest.id === id)
      if (!plugin) throw new Error('找不到此插件，请刷新已安装列表。')
      const { setInstalledEnabled } = await import('@/plugins/installed')
      await setInstalledEnabled(id, plugin.revision, enabled)
      await workspace.refreshInstalled()
      if (workspace.registryError) throw new Error(workspace.registryError)
    }
    saved.value = name + (enabled ? '已启用' : '已停用')
  } catch (issue) {
    error.value = issue instanceof Error ? issue.message : '无法改变插件状态，请重试。'
  } finally {
    pending.value = ''
  }
}

async function unpinBookmark(id: string) {
  error.value = ''
  try {
    await bookmarks.save((rows) => rows.map((row) => row.id === id ? { ...row, pinned: false } : row))
    navigation.value?.focusHeading()
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '无法移除固定收藏。'
  }
}
</script>

<template>
  <ContentNavigation ref="navigation" v-model:detail="detail" label="系统设置分类" back-label="返回设置分类"
    :hide-back="(section === 'plugins' && !!pluginTarget) || (section === 'widgets' && !!current)"
    @detail-visible="detailVisible = $event">
    <template #navigation="{ split }">

      <label>查找设置<input v-model="categoryQuery" class="workspace-field" type="search" /></label>
      <ul class="content-nav-list settings-categories">
        <li v-for="{ id, icon, color } in matches" :key="id">
          <p v-if="!categoryQuery.trim() && id === 'plugins'" class="settings-category-group">扩展功能</p>
          <p v-if="!categoryQuery.trim() && id === 'backup'" class="settings-category-group">工作区</p>
          <button type="button" class="content-nav-item" :aria-current="section === id ? 'page' : undefined"
            @click="choose(id, $event)">
            <span class="settings-category-icon" :style="{ background: color }"><component :is="icon" :size="16" aria-hidden="true" /></span>
            <span>{{ settingsSections[id] }}</span>
            <ChevronRight v-if="!split" class="content-nav-next" :size="17" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <button v-for="app in results" :key="app.pluginId" type="button" class="content-nav-item"
        @click="section = 'plugins'; openPlugin(app.pluginId); navigation?.open($event,true)">{{ app.pluginName }}设置</button>
      <p v-if="!matches.length && !results.length" class="workspace-note" role="status">没有匹配的设置。</p>
    </template>

    <div class="settings-main">
      <button v-if="section === 'plugins' && pluginTarget" class="secondary-button settings-plugin-back"
        type="button" @click="backToPlugins"><ChevronLeft :size="18" aria-hidden="true" /> 返回应用</button>
      <h3 id="settings-page-heading" :key="pluginTarget ?? section" data-content-heading tabindex="-1">
        {{ pluginTarget ? (selectedPlugin ? selectedPlugin.pluginName + '设置' : '插件设置') : settingsSections[section] }}
      </h3>
      <p v-if="error" class="error-note" role="alert">{{ error }}</p>
      <p v-if="saved" class="workspace-note" role="status">{{ saved }}</p>
      <template v-if="section === 'appearance'">
      <div class="settings-options">
        <SettingsSegments label="外观" :options="themeOptions" :value="workspace.preferences.theme"
          @change="workspace.setTheme" />
        <SettingsSegments label="窗口透明度" :options="transparencyOptions" :value="workspace.preferences.transparency"
          @change="workspace.setTransparency" />
      </div>

      <fieldset class="wallpaper-picker">
        <legend>壁纸</legend>
        <div class="wallpaper-choices">
          <label v-for="(wallpaper, name) in wallpapers" :key="name">
            <input type="radio" name="wallpaper" :value="name" :checked="workspace.preferences.wallpaper === name"
              @change="workspace.setWallpaper(name as Wallpaper)" />
            <img :src="wallpaper.url" alt="" width="196" height="116" />
            <span>{{ wallpaper.label }}</span>
          </label>
        </div>
      </fieldset>
      <p v-if="workspace.layoutError" class="error-note" role="alert">{{ workspace.layoutError }}</p>

      </template>
      <template v-else-if="section === 'desktop'">
        <h4>Dock 固定项</h4>
        <p class="workspace-note">启动器和系统设置始终可用。</p>
        <p v-if="workspace.layoutError" class="error-note" role="alert">{{ workspace.layoutError }}</p>
        <p v-if="!dockPins.length" class="workspace-note">可从全部程序的更多菜单固定应用。</p>
        <ul v-else class="app-list">
          <li v-for="({ pin, app }, index) in dockPins" :key="app.key" class="app-list-row"
            draggable="true" @dragstart="draggingPin = index" @dragend="draggingPin = undefined"
            @dragover.prevent @drop.prevent="reorder(index)">
            <AppIcon :icon="app.icon" :art="app.art" />
            <strong class="row-copy">{{ app.label }}</strong>
            <button class="icon-button" type="button" :disabled="index === 0"
              :aria-label="'向前移动' + app.label" @click="workspace.movePin(pin, -1)"><ArrowUp :size="16" /></button>
            <button class="icon-button" type="button" :disabled="index === dockPins.length - 1"
              :aria-label="'向后移动' + app.label" @click="workspace.movePin(pin, 1)"><ArrowDown :size="16" /></button>
            <button class="icon-button" type="button" :aria-label="'取消固定' + app.label"
              @click="workspace.togglePin(pin); navigation?.focusHeading()"><X :size="16" /></button>
          </li>
        </ul>
        <h4>桌面收藏</h4>
        <p v-if="!desktopPins.length" class="workspace-note">可在收藏夹选择要显示在桌面的链接。</p>
        <ul v-else class="app-list">
          <li v-for="row in desktopPins" :key="row.id" class="app-list-row">
            <span class="row-copy">{{ row.name }}</span>
            <button class="secondary-button" type="button" :aria-label="'从桌面移除' + row.name"
              @click="unpinBookmark(row.id)">移除</button>
          </li>
        </ul>
        <button v-if="workspace.isPluginEnabled('onestep.bookmarks')" class="secondary-button settings-shortcut"
          type="button" @click="openEntry?.(bookmarkKey, $event.currentTarget as HTMLElement)">打开收藏夹</button>
      </template>
      <template v-else-if="section === 'plugins'">
        <section v-if="selectedPlugin" class="settings-plugin-details" aria-labelledby="settings-page-heading">
          <div class="settings-options">
            <SettingsSwitch :label="'启用' + selectedPlugin.pluginName" :checked="available.has(selectedPlugin.pluginId)" :disabled="!!pending"
              @change="switchPlugin(selectedPlugin.pluginId,selectedPlugin.pluginName)" />
          </div>
          <SystemPluginPreferences v-if="!selectedInstallation" :key="selectedPlugin.pluginId" :plugin-id="selectedPlugin.pluginId" />
          <template v-else>
            <section class="settings-group" aria-labelledby="plugin-info-heading">
              <h4 id="plugin-info-heading" class="settings-group-title">应用信息</h4>
              <div class="settings-options">
                <div class="settings-option">
                  <strong class="settings-label">来源</strong>
                  <span class="settings-value">{{ selectedInstallation.source === 'catalog' ? '精选目录' : '本地导入' }}</span>
                </div>
                <div class="settings-option">
                  <strong class="settings-label">版本</strong>
                  <span class="settings-value">{{ selectedInstallation.manifest.version }}</span>
                </div>
              </div>
            </section>
            <section class="settings-group" aria-labelledby="plugin-access-heading">
              <h4 id="plugin-access-heading" class="settings-group-title">已授权的跳转来源</h4>
              <ul v-if="selectedInstallation.grants.length" class="settings-options settings-option-list">
                <li v-for="origin in selectedInstallation.grants" :key="origin" class="settings-option">
                  <span class="settings-value">{{ origin }}</span>
                </li>
              </ul>
              <div v-else class="settings-options">
                <p class="settings-option settings-help">此应用无需跳转权限。</p>
              </div>
            </section>
          </template>
          <div v-if="selectedInstallation || available.has(selectedPlugin.pluginId)" class="settings-options">
            <button v-if="available.has(selectedPlugin.pluginId)" class="settings-option settings-link" type="button"
              @click="openEntry?.(selectedPlugin.key, $event.currentTarget as HTMLElement)">
              <span>打开应用</span><ChevronRight :size="17" aria-hidden="true" />
            </button>
            <button v-if="selectedInstallation" class="settings-option settings-link" type="button"
              @click="openInstalledPlugins?.(selectedPlugin.pluginId, $event.currentTarget as HTMLElement)">
              <span>在市场中管理</span><ChevronRight :size="17" aria-hidden="true" />
            </button>
          </div>
        </section>
        <p v-else-if="pluginTarget" class="workspace-note" role="status">此插件当前不可用。</p>
        <template v-else>
        <ul ref="pluginList" class="app-list">
          <li v-for="app in plugins" :key="app.pluginId" class="app-list-row">
            <AppIcon :icon="app.icon" :art="app.art" />
            <div class="row-copy"><strong>{{ app.pluginName }}</strong>
              <span>{{ available.has(app.pluginId) ? '已启用' : '已停用' }}</span>
            </div>
            <div class="plugin-actions">
              <button class="secondary-button" type="button" :aria-label="app.pluginName + '设置'"
                :data-plugin-settings="app.pluginId" @click="openPlugin(app.pluginId)">设置</button>

            </div>
          </li>
        </ul>
        <button class="secondary-button settings-shortcut" type="button"
          @click="openInstalledPlugins?.(undefined, $event.currentTarget as HTMLElement)">市场已安装插件</button>
        </template>
      </template>
      <template v-else-if="section === 'widgets'">
        <section v-if="current" class="instance-detail">
          <button class="secondary-button" @click="widgetTarget = undefined">‹ 全部小组件</button>
          <h4>{{ current.widget.label }} · 第 {{ current.pageNumber }} 页</h4>
          <div inert class="widget-library-preview" :style="{ '--span-x': desktopSizes[current.item.size].columns, '--span-y': desktopSizes[current.item.size].rows }">
            <DesktopWidget :entry="current.item.key" :options="current.item.options" :size="current.item.size" :visible="available.has(current.widget.pluginId)"/>
          </div>
          <fieldset :disabled="widgetBusy" class="widget-library-fields">
            <WidgetOptionsFields :model-value="current.item.options ?? {}" :entry="current.item.key"
              @update:model-value="changeOptions(current.item.id, $event)" />
          </fieldset>
          <button class="secondary-button" @click="section = 'plugins'; openPlugin(current.widget.pluginId)">查看应用设置</button>
        </section>
        <ul v-else-if="widgetInstances.length" class="app-list">
          <li v-for="{ item, widget, pageNumber } in widgetInstances" :key="item.id">
            <button class="settings-option settings-link" @click="widgetTarget = item.id; saved = ''">
              <span>{{ widget.label }} · 第 {{ pageNumber }} 页</span>
              <span>第 {{ item[compact ? 'mobile' : 'desktop'].y + 1 }} 行 {{ item[compact ? 'mobile' : 'desktop'].x + 1 }} 列 <ChevronRight :size="15"/></span>
            </button>
          </li>
        </ul>
        <p v-else class="workspace-note">桌面上还没有小组件。</p>
        <button v-if="!current" class="secondary-button" @click="editDesktop?.()">添加小组件</button>
      </template>
      <BackupPanel v-else />
    </div>
  </ContentNavigation>
</template>
