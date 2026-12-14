import { defineAsyncComponent, h, markRaw } from 'vue'
import { surfaceKey } from './contract'
import type { AppIcon, LaunchItem, PluginRegistration, ViewLoader } from './contract'
import type { InstalledPlugin } from '@/plugins/installed'

export const settingsKey = surfaceKey('onestep.host', 'settings')
export const marketKey = surfaceKey('onestep.host', 'market')
export const bookmarkKey = surfaceKey('onestep.bookmarks', 'main')
export const recentKey = surfaceKey('onestep.recent', 'main')

const host: PluginRegistration = {
  id: 'onestep.host',
  name: 'OneStep',
  entries: [{ id: 'market', label: '插件市场', description: '发现、管理和导入插件',
    icon: 'market', view: 'market', keywords: ['市场', 'market'] },
  { id: 'settings', label: '系统设置', description: '调整外观、壁纸和插件', icon: 'settings', view: 'settings',
    keywords: ['外观', '壁纸', 'settings'] }],
  views: { market: () => import('./MarketView.vue'), settings: () => import('./SystemSettings.vue') },
}

function system(
  id: string, name: string, description: string, icon: AppIcon, keywords: string[],
  main: ViewLoader, shortcut: ViewLoader = () => import('./SystemShortcut.vue'),
): PluginRegistration {
  const label = id === 'bookmarks' ? '收藏捷径' : name + '卡片'
  return {
    id: 'onestep.' + id, name,
    entries: [{ id: 'main', label: name, description, icon, view: 'main', keywords }],
    widgets: [{ id: 'shortcut', label, view: 'shortcut', openEntry: 'main' }],
    views: { main, shortcut },
  }
}

export const localPlugins = [
  system('search', '网页搜索', '使用常用搜索引擎', 'search', ['网页', '搜索', 'search'],
    () => import('@/plugins/system/SearchView.vue'), () => import('./SearchCard.vue')),
  system('bookmarks', '收藏夹', '整理常用网站和链接', 'bookmarks', ['书签', '链接', 'bookmarks'],
    () => import('@/components/Collect/index.vue'), () => import('./BookmarkShortcut.vue')),
  system('weather', '天气', '查询城市实况', 'weather', ['气温', 'weather'],
    () => import('@/plugins/system/WeatherView.vue'), () => import('@/plugins/system/WeatherCard.vue')),
  system('clock', '时钟', '查看本地时间与日期', 'clock', ['时间', 'clock'],
    () => import('@/plugins/system/ClockView.vue'), () => import('@/plugins/system/ClockCard.vue')),
  system('quote', '一言', '读一句有出处的话', 'quote', ['语录', 'hitokoto', 'quote'],
    () => import('@/plugins/system/QuoteView.vue'), () => import('@/plugins/system/QuoteCard.vue')),
  system('recent', '最近打开', '重新打开应用和收藏', 'recent', ['记录', 'history'],
    () => import('@/plugins/system/RecentView.vue'), () => import('@/plugins/system/RecentCard.vue')),
]

function lazyView(loader: ViewLoader) {
  return markRaw(defineAsyncComponent({
    loader: async () => (await loader()).default,
    loadingComponent: { render: () => h('p', { class: 'surface-status', role: 'status' }, '正在加载…') },
    errorComponent: {
      render: () => h('p', { class: 'surface-status', role: 'alert' }, '此视图暂时无法打开。可关闭后重试。'),
    },
  }))
}

function resolveViews(plugin: PluginRegistration, art?: Blob) {
  const views = new Map(Object.entries(plugin.views).map(([id, loader]) => [id, lazyView(loader)]))
  return {
    apps: plugin.entries.map((entry) => ({
      ...entry, art,
      key: surfaceKey(plugin.id, entry.id),
      pluginId: plugin.id,
      pluginName: plugin.name,
      component: views.get(entry.view)!,
    })),
    widgets: (plugin.widgets ?? []).map((widget) => ({
      ...widget,
      key: surfaceKey(plugin.id, widget.id),
      pluginId: plugin.id,
      entryKey: surfaceKey(plugin.id, widget.openEntry),
      component: views.get(widget.view)!,
    })),
  }
}

const registrations = [...localPlugins, host].map((plugin) => resolveViews(plugin))
export const systemApps = registrations.flatMap((registration) => registration.apps)
export const systemWidgets = registrations.flatMap((registration) => registration.widgets)

export function registerInstalled(plugin: InstalledPlugin) {
  const { manifest: { id, name, description, icon, contributes }, grants } = plugin
  const fallbackIcon = id === 'dev.coverj.onestep-docs' ? 'developer-docs' : 'package'
  const entries: LaunchItem[] = contributes.launcher.map((entry) => ({
    ...entry, icon: fallbackIcon, description: description ?? name,
  }))
  for (const widget of contributes.widgets) {
    if (!entries.some((entry) => entry.id === widget.openEntry)) {
      entries.push({ id: widget.id, label: widget.label, view: widget.view, icon: fallbackIcon, description: description ?? name })
    }
  }
  const views: Record<string, ViewLoader> = Object.fromEntries(contributes.views.map((view) => [view.id, async () => {
    const surface = (await import('@/plugins/OpenPluginView.vue')).default
    return { default: { render: () => h(surface, { view, grants }) } }
  }]))
  const widgets = contributes.widgets.map((widget) => {
    const view = contributes.views.find((item) => item.id === widget.view)!
    const text = view.blocks.find((block) => block.type === 'text')?.text ?? view.title
    const viewId = 'widget:' + widget.id
    views[viewId] = async () => {
      const card = (await import('./SystemShortcut.vue')).default
      return { default: { render: () => h(card, { label: widget.label, text }) } }
    }
    return { ...widget, view: viewId }
  })
  return resolveViews({ id, name, entries, widgets, views }, icon ? plugin.assets[icon] : undefined)
}
