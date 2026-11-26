<script setup lang="ts">
import { computed, inject, nextTick, onScopeDispose, ref, shallowRef, watch } from 'vue'
import { AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal,
  AlertDialogRoot, AlertDialogTitle } from 'reka-ui'
import { Boxes, ChevronRight, Download, Layers, PackageCheck, Upload } from 'lucide-vue-next'
import { gt } from 'semver'
import AppIcon from './AppIcon.vue'
import ContentNavigation from './ContentNavigation.vue'
import { openSettingsKey } from './contract'
import { localPlugins } from './registry'
import { useWorkspace } from './workspace'
import { useSurfaceVisibility } from '@/plugins/visibility'
import { getCatalog, downloadCatalogPlugin } from '@/plugins/catalog'
import type { CatalogEntry } from '@/plugins/catalog'
import { checkUpdate, installPlugin, setInstalledEnabled, sourceLabel, uninstallPlugin } from '@/plugins/installed'
import type { InstalledPlugin, Source } from '@/plugins/installed'
import { inspectPackage } from '@/plugins/package'
import type { PluginPackage } from '@/plugins/package'
import { archiveLimit } from '@/plugins/zip'

interface Preview {
  plugin: PluginPackage
  source: Source
  current?: InstalledPlugin
  added: string[]
}

const tabs = { discover: '发现', installed: '已安装', import: '导入插件' }
const tabIcons = { discover: Boxes, installed: PackageCheck, import: Download }
const openSettings = inject(openSettingsKey)
const navigation = ref<InstanceType<typeof ContentNavigation>>()
const detail = ref(false)
const pageVisible = ref(false)
const search = ref('')
const matching = (name: string, description?: string) =>
  (name + ' ' + (description ?? '')).toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase())
let previewScroll = 0
const workspace = useWorkspace()
const visible = useSurfaceVisibility()
const tab = ref<keyof typeof tabs>('discover')
const catalog = shallowRef<CatalogEntry[]>()
const catalogStatus = ref('')
const status = ref('')
const failed = ref(false)
const errorMessageElement = ref<HTMLElement>()
const busy = ref(false)
const preview = shallowRef<Preview>()
const previewHeading = ref<HTMLElement>()
const installedList = ref<HTMLElement>()
const selectedInstalled = ref<string>()
const fileInput = ref<HTMLInputElement>()
const removing = shallowRef<InstalledPlugin>()
const clearData = ref(false)
const loadingCatalog = ref(false)
let request: AbortController | undefined
let catalogLoad: AbortController | undefined
let removeTrigger: HTMLElement | undefined
let previewTrigger: HTMLElement | undefined
const installedById = computed(() => new Map(workspace.installed.map((plugin) => [plugin.manifest.id, plugin])))

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}

async function loadCatalog() {
  catalogLoad?.abort()
  const load = new AbortController()
  catalogLoad = load
  loadingCatalog.value = true
  catalogStatus.value = ''
  try {
    const entries = await getCatalog(load.signal)
    if (!load.signal.aborted) catalog.value = entries
  } catch (error) {
    if (!load.signal.aborted) catalogStatus.value = errorMessage(error, '精选目录暂时不可用。')
  } finally {
    if (catalogLoad === load) loadingCatalog.value = false
  }
}

watch([tab, visible, pageVisible], ([current, showing, inPage]) => {
  if (showing && inPage && current === 'discover' && !catalog.value) void loadCatalog()
  else catalogLoad?.abort()
  if (!showing || !inPage) request?.abort()
}, { immediate: true })
onScopeDispose(() => { request?.abort(); catalogLoad?.abort() })

function select(next: keyof typeof tabs, event?: MouseEvent) {
  if (busy.value) return
  const changed = tab.value !== next
  tab.value = next
  if (changed) {
    status.value = ''
    failed.value = false
    preview.value = undefined
    selectedInstalled.value = undefined
  }
  navigation.value?.open(event, changed)
}

async function locateInstalled(pluginId?: string) {
  preview.value = undefined
  tab.value = 'installed'
  detail.value = true
  search.value = ''
  selectedInstalled.value = pluginId
  navigation.value?.open(undefined, true)
  await nextTick()
  const row = [...(installedList.value?.children ?? [])].find((item) =>
    item instanceof HTMLElement && item.dataset.pluginId === pluginId) as HTMLElement | undefined
  row?.scrollIntoView({ block: 'nearest' })
  row?.focus({ preventScroll: true })
}

watch([() => workspace.installedTarget, busy], ([target, working]) => {
  if (!target || working) return
  workspace.installedTarget = undefined
  status.value = ''
  failed.value = false
  void locateInstalled(target.pluginId)
}, { immediate: true, flush: 'post' })

async function checkForUpdate(plugin: InstalledPlugin) {
  select(plugin.source === 'local' ? 'import' : 'discover')
  await nextTick()
  if (plugin.source === 'catalog' && !loadingCatalog.value) void loadCatalog()
  navigation.value?.focusHeading()
}

async function prepare(source: Source, trigger: HTMLElement, read: (signal: AbortSignal) => Promise<PluginPackage>) {
  if (busy.value) return
  preview.value = undefined
  status.value = ''
  failed.value = false
  busy.value = true
  const load = new AbortController()
  request = load
  try {
    const plugin = await read(load.signal)
    load.signal.throwIfAborted()
    const current = installedById.value.get(plugin.manifest.id)
    previewTrigger = trigger
    previewScroll = navigation.value?.readPageScroll() ?? 0
    preview.value = { plugin, source, current, added: checkUpdate(plugin, source, current) }
    await nextTick()
    navigation.value?.setPageScroll(0)
    previewHeading.value?.focus({ preventScroll: true })
  } catch (error) {
    if (!load.signal.aborted) reportFailure(error, '无法读取插件包。')
  } finally {
    busy.value = false
  }
}

function reportFailure(error: unknown, fallback: string) {
  status.value = errorMessage(error, fallback)
  failed.value = true
  void nextTick(() => errorMessageElement.value?.focus())
}

function pick(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (file) readLocalPackage(file, input)
}

function drop(event: DragEvent) {
  if (busy.value || !fileInput.value || !event.dataTransfer?.files.length) return
  if (event.dataTransfer.files.length > 1) {
    reportFailure(new Error('请一次导入一个插件包。'), '')
    return
  }
  readLocalPackage(event.dataTransfer.files[0], fileInput.value)
}

function readLocalPackage(file: File, trigger: HTMLElement) {
  void prepare('local', trigger, async (signal) => {
    if (file.size > archiveLimit) throw new Error('插件包最多 5 MiB。')
    return inspectPackage(file.name, await file.arrayBuffer(), signal)
  })
}

function previewCatalogPlugin(entry: CatalogEntry, event: MouseEvent) {
  void prepare('catalog', event.currentTarget as HTMLElement, (signal) => downloadCatalogPlugin(entry, signal))
}

function cancelPreview() {
  const trigger = previewTrigger
  preview.value = undefined
  status.value = ''
  failed.value = false
  void nextTick(() => {
    navigation.value?.setPageScroll(previewScroll)
    if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus({ preventScroll: true })
    else navigation.value?.focusHeading()
  })
}

async function manage(operation: () => Promise<void>, success: string) {
  if (busy.value) return false
  busy.value = true
  status.value = ''
  failed.value = false
  try {
    await operation()
    await workspace.refreshInstalled()
    status.value = success
    return true
  } catch (error) {
    reportFailure(error, '无法写入插件状态。')
    return false
  } finally {
    busy.value = false
  }
}

async function commit() {
  const confirmation = preview.value
  if (!confirmation) return
  const { id, name, version } = confirmation.plugin.manifest
  const message = name + (confirmation.current ? '已更新至 ' : '已安装 ') + version + '。'
  const ok = await manage(() => installPlugin(confirmation.plugin, confirmation.source,
    confirmation.current?.revision, confirmation.added), message)
  if (ok) await locateInstalled(id)
}

async function toggle(plugin: InstalledPlugin) {
  await manage(() => setInstalledEnabled(plugin.manifest.id, plugin.revision, !plugin.enabled),
    plugin.enabled ? '插件已停用。' : '插件已启用。')
}

function confirmRemoval(plugin: InstalledPlugin, event: MouseEvent) {
  clearData.value = false
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = plugin
}

async function remove() {
  const plugin = removing.value
  if (plugin && await manage(() => uninstallPlugin(plugin.manifest.id, plugin.revision, clearData.value), '插件已卸载。')) {
    removing.value = undefined
  }
}

function afterRemovalDialog(event: Event) {
  event.preventDefault()
  requestAnimationFrame(() => {
    if (removeTrigger?.isConnected) removeTrigger.focus()
    else navigation.value?.focusHeading()
  })
}

function catalogAction(entry: CatalogEntry) {
  const current = installedById.value.get(entry.id)
  if (!current) return '预览安装'
  if (current.source === 'catalog' && gt(entry.version, current.manifest.version)) return '预览更新'
  return current.source === 'catalog' ? '已安装' : '已从本地安装'
}
</script>

<template>
  <ContentNavigation ref="navigation" v-model:detail="detail" label="插件市场分类" back-label="返回市场分类"
    @detail-visible="pageVisible = $event">
    <template #navigation="{ split }">
      <h3 v-if="!split">插件市场</h3>
      <ul class="content-nav-list">
        <li v-for="(label, id) in tabs" :key="id">
          <button type="button" class="content-nav-item" :aria-current="tab === id ? 'page' : undefined"
            :disabled="busy" @click="select(id, $event)">
            <component :is="tabIcons[id]" :size="18" aria-hidden="true" />
            <span>{{ label }}</span><ChevronRight v-if="!split" :size="17" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <button class="content-nav-item market-backup-shortcut" type="button"
        @click="openSettings?.({ section: 'backup' }, $event.currentTarget as HTMLElement)">
        <Layers :size="18" aria-hidden="true" /><span>数据与备份</span><ChevronRight :size="17" aria-hidden="true" />
      </button>
    </template>

    <div class="workspace-app market-content" :aria-busy="busy">
      <header v-show="!preview" class="app-content-heading">
        <span class="content-heading-icon"><component :is="tabIcons[tab]" :size="22" aria-hidden="true" /></span>
        <div><h3 data-content-heading tabindex="-1">{{ tabs[tab] }}</h3>
          <p v-if="tab === 'installed'">系统插件 {{ localPlugins.length }} 个 · 开放插件 {{ workspace.installed.length }} 个</p>
        </div>
      </header>
      <label v-if="!preview && tab !== 'import'" class="plugin-field-label market-search">查找插件
        <input v-model="search" type="search" class="workspace-field" />
      </label>
    <p v-if="status || workspace.registryError" ref="errorMessageElement" class="workspace-note" tabindex="-1"
      :class="{ 'error-note': failed || workspace.registryError }"
      :role="failed || workspace.registryError ? 'alert' : 'status'">{{ status || workspace.registryError }}</p>
    <section v-if="preview" class="plugin-preview" aria-labelledby="market-preview-heading">
      <h4 id="market-preview-heading" ref="previewHeading" tabindex="-1">
        {{ preview.current ? '更新' : '安装前预览 · ' }}{{ preview.plugin.manifest.name }}
      </h4>
      <p class="workspace-note">{{ preview.source === 'catalog' ? '精选目录、版本与摘要校验通过' : '本地清单校验通过' }}</p>
      <p>{{ preview.plugin.manifest.description || '声明式插件' }}</p>
      <p class="workspace-note">{{ preview.plugin.manifest.publisher || '未署名' }} · {{ sourceLabel(preview.source) }}
        · {{ preview.current ? preview.current.manifest.version + ' → ' : '' }}{{ preview.plugin.manifest.version }} · 兼容接口 v1</p>
      <p class="workspace-note">{{ preview.plugin.manifest.id }}</p>
      <p class="workspace-note">入口 {{ preview.plugin.manifest.contributes.launcher.length }} 个 · 固定卡片
        {{ preview.plugin.manifest.contributes.widgets.length }} 个</p>
      <div v-if="preview.plugin.manifest.permissions.openUrl.length">
        <strong>点击后可打开的 HTTPS 来源</strong>
        <ul class="permission-list">
          <li v-for="origin in preview.plugin.manifest.permissions.openUrl" :key="origin">{{ origin }}
            <small v-if="preview.current && preview.added.includes(origin)">新增权限</small>
          </li>
        </ul>
      </div>
      <p v-else class="workspace-note">此插件无需跳转权限。</p>
      <p v-if="preview.current" class="workspace-note">使用原安装来源更新。取消后保留 {{ preview.current.manifest.version }} 版。</p>
      <div class="plugin-actions">
        <button class="primary-button" type="button" :disabled="busy" @click="commit">
          {{ preview.current ? (preview.added.length ? '授权并更新' : '确认更新') : '确认安装' }}
        </button>
        <button class="secondary-button" type="button" :disabled="busy" @click="cancelPreview">取消</button>
      </div>
    </section>

    <div v-show="!preview" class="market-section">
    <template v-if="tab === 'discover'">
      <p v-if="loadingCatalog" class="workspace-note" role="status">正在加载精选目录…</p>
      <div v-if="catalogStatus" class="plugin-actions">
        <p class="workspace-note" role="status">{{ catalogStatus }}</p>
        <button class="secondary-button" type="button" :disabled="loadingCatalog" @click="loadCatalog">重试目录</button>
      </div>
      <p v-if="catalog?.length === 0" class="workspace-note">暂无精选插件。</p>
      <p v-if="catalog?.length && !catalog?.some((item) => matching(item.name, item.description))" class="workspace-note">没有匹配的插件。</p>
      <ul v-if="catalog?.length" class="app-list">
        <li v-for="entry in catalog.filter((item) => matching(item.name, item.description))" :key="entry.id" class="app-list-row market-row">
          <AppIcon icon="package" />
          <span class="row-copy"><strong>{{ entry.name }}</strong><span>{{ entry.description }}</span>
            <span>{{ entry.publisher }} · {{ entry.version }} · 精选目录</span>
          </span>
          <button :id="'catalog-' + entry.id" class="secondary-button" type="button" :disabled="busy || catalogAction(entry).startsWith('已')"
            @click="previewCatalogPlugin(entry, $event)">{{ catalogAction(entry) }}</button>
        </li>
      </ul>
    </template>

    <template v-else-if="tab === 'installed'">
      <p v-if="!localPlugins.some((item) => matching(item.name)) && !workspace.installed.some((item) => matching(item.manifest.name, item.manifest.description))"
        class="workspace-note">没有匹配的已安装插件。</p>
      <ul ref="installedList" class="app-list">
        <li v-for="plugin in localPlugins.filter((item) => matching(item.name))" :key="plugin.id"
          :data-plugin-id="plugin.id" :data-selected="selectedInstalled === plugin.id" tabindex="-1" class="app-list-row market-row">
          <AppIcon :icon="plugin.entries[0].icon" />
          <span class="row-copy"><strong>{{ plugin.name }}</strong>
            <span>系统预装 · {{ workspace.isPluginEnabled(plugin.id) ? '已启用' : '已停用' }}</span>
          </span>
          <button class="secondary-button" type="button" :aria-label="plugin.name + '设置'"
            @click="openSettings?.({ section: 'plugins', pluginId: plugin.id }, $event.currentTarget as HTMLElement)">设置</button>
          <label class="plugin-switch">
            <input type="checkbox" :aria-label="'启用' + plugin.name" :checked="workspace.isPluginEnabled(plugin.id)"
              @change="workspace.setPluginEnabled(plugin.id, ($event.target as HTMLInputElement).checked)" />
            <span aria-hidden="true"></span>
          </label>
        </li>
        <li v-for="plugin in workspace.installed.filter((item) => matching(item.manifest.name, item.manifest.description))"
          :key="plugin.manifest.id" :data-plugin-id="plugin.manifest.id" :data-selected="selectedInstalled === plugin.manifest.id"
          tabindex="-1" class="app-list-row market-row">
          <AppIcon icon="package" :art="plugin.manifest.icon ? plugin.assets[plugin.manifest.icon] : undefined" />
          <span class="row-copy">
            <strong>{{ plugin.manifest.name }}</strong>
            <span>{{ plugin.manifest.publisher || '未署名' }} · {{ sourceLabel(plugin.source) }} · {{ plugin.manifest.version }} · 接口 v1</span>
            <span>{{ plugin.enabled ? '已启用' : '已停用' }}</span>
            <span>{{ plugin.grants.length ? '允许跳转 ' + plugin.grants.join('、') : '无需跳转权限' }}</span>
          </span>
          <div class="market-row-actions">
            <button class="secondary-button" type="button" :disabled="busy" :aria-label="plugin.manifest.name + '设置'"
              @click="openSettings?.({ section: 'plugins', pluginId: plugin.manifest.id }, $event.currentTarget as HTMLElement)">设置</button>
            <button class="secondary-button" type="button" :disabled="busy" @click="toggle(plugin)">{{ plugin.enabled ? '停用' : '启用' }}</button>
            <button class="secondary-button" type="button" :disabled="busy"
              @click="checkForUpdate(plugin)">检查更新</button>
            <button class="secondary-button" type="button" :disabled="busy" @click="confirmRemoval(plugin, $event)">卸载</button>
          </div>
        </li>
      </ul>
    </template>

    <section v-else-if="tab === 'import'" class="plugin-preview market-import-zone" @dragover.prevent @drop.prevent="drop">
      <Upload :size="25" aria-hidden="true" />
      <p>将 .onestep.zip 拖到这里，或选择插件包。</p>
      <p class="workspace-note">根目录须包含 plugin.json5 · 支持 API v1 · 最大 5 MiB</p>
      <label class="upload-field">选择插件包
        <input id="market-local-package" ref="fileInput" type="file" accept=".zip,application/zip" :disabled="busy" @change="pick" />
      </label>
      <a class="plugin-link" href="./plugin-catalog/onestep-dev-docs.onestep.zip" download>下载「开发文档」示例包</a>
    </section>

    </div>

    <AlertDialogRoot :open="!!removing" @update:open="!$event && !busy && (removing = undefined)">
      <AlertDialogPortal to="#workspace-portals">
        <AlertDialogOverlay class="dialog-overlay" />
        <AlertDialogContent class="confirm-dialog" @close-auto-focus="afterRemovalDialog">
          <AlertDialogTitle>卸载「{{ removing?.manifest.name }}」？</AlertDialogTitle>
          <AlertDialogDescription>卸载将移除插件的入口和跳转授权。</AlertDialogDescription>
          <label class="labeled-toggle"><input v-model="clearData" type="checkbox" :disabled="busy" /> 同时清除其私有数据</label>
          <p v-if="status" class="workspace-note" role="status">{{ status }}</p>
          <div class="dialog-actions">
            <AlertDialogCancel class="secondary-button" :disabled="busy">取消</AlertDialogCancel>
            <button class="danger-button" type="button" :disabled="busy" @click="remove">确认卸载</button>
          </div>
        </AlertDialogContent>
      </AlertDialogPortal>
    </AlertDialogRoot>
    </div>
  </ContentNavigation>
</template>
