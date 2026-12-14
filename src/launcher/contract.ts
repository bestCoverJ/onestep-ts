import type { Component, InjectionKey, Ref } from 'vue'
import type { WorkspaceWindow } from './workspace'
import type { WidgetOptions } from './desktopLayout'
import type { SettingsTarget } from './settingsNavigation'

export type SurfaceKey = `${string}:${string}`
export type AppIcon = 'bookmarks' | 'market' | 'clock' | 'weather' | 'recent' | 'package' | 'quote' | 'search'
  | 'launcher' | 'settings' | 'developer-docs'
export interface TaskPreview {
  heading: string
  lines: string[]
}

export type ViewLoader = () => Promise<{ default: Component }>

export interface LaunchItem {
  id: string
  label: string
  description: string
  icon: AppIcon
  view: string
  keywords?: string[]
}

export interface WidgetItem {
  id: string
  label: string
  view: string
  openEntry: string
}

export interface PluginRegistration {
  id: string
  name: string
  entries: LaunchItem[]
  widgets?: WidgetItem[]
  views: Record<string, ViewLoader>
}

export const sessionKey: InjectionKey<WorkspaceWindow> = Symbol('workspace window')
export type EntryTarget = WidgetOptions & { itemId: string }
export type OpenEntry = (key: SurfaceKey, origin?: HTMLElement, target?: EntryTarget) => void
export interface WindowSize { width: number; height: number }
export type OpenSettings = (target?: SettingsTarget, origin?: HTMLElement) => void
export const openSettingsKey: InjectionKey<OpenSettings> = Symbol('open system settings')
export type OpenInstalledPlugins = (pluginId?: string, origin?: HTMLElement) => void
export const openInstalledPluginsKey: InjectionKey<OpenInstalledPlugins> = Symbol('open installed plugins')
export const compactWindowKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('compact application window')

export const openEntryKey: InjectionKey<OpenEntry> = Symbol('open launcher entry')

export function surfaceKey(pluginId: string, itemId: string): SurfaceKey {
  return `${pluginId}:${itemId}`
}
