export const settingsSections = {
  appearance: '外观与壁纸',
  desktop: '桌面与 Dock',
  plugins: '应用',
  widgets: '小组件',
  backup: '数据与备份',
} as const

export type SettingsSection = keyof typeof settingsSections
export interface SettingsTarget {
  section: SettingsSection
  pluginId?: string
  itemId?: string
}

export function settingsFromQuery(section: unknown, pluginId: unknown): SettingsTarget | undefined {
  if (typeof section !== 'string' || !Object.hasOwn(settingsSections, section)) return undefined
  return { section: section as SettingsSection,
    pluginId: section === 'plugins' && typeof pluginId === 'string' ? pluginId : undefined }
}
