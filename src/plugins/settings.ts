import { changed, getResult, readRecord, transact } from './database'

export interface City { label: string; latitude: number; longitude: number }
export const defaultCity: City = { label: '北京', latitude: 39.9042, longitude: 116.4074 }
export const commonCities: City[] = [
  defaultCity,
  { label: '上海', latitude: 31.23, longitude: 121.47 },
  { label: '广州', latitude: 23.13, longitude: 113.26 },
  { label: '成都', latitude: 30.66, longitude: 104.06 },
]
export const engines = {
  baidu: ['百度', 'https://www.baidu.com/s?wd='],
  bing: ['必应', 'https://www.bing.com/search?q='],
  google: ['Google', 'https://www.google.com/search?q='],
  sogou: ['搜狗', 'https://www.sogou.com/web?query='],
  so: ['360', 'https://www.so.com/s?q='],
} as const

export interface SystemSettings {
  clock12: boolean
  city: City
  searchEngine: keyof typeof engines
  suggestions: boolean
}
export const settingKey = 'system.settings'
export const defaultSettings: SystemSettings = {
  clock12: false, city: defaultCity, searchEngine: 'bing', suggestions: false,
}

export function validCity(value: unknown): value is City {
  return !!value && typeof value === 'object' && 'label' in value && 'latitude' in value && 'longitude' in value
    && typeof value.label === 'string' && !!value.label.trim() && value.label.length <= 120
    && typeof value.latitude === 'number' && Math.abs(value.latitude) <= 90
    && typeof value.longitude === 'number' && Math.abs(value.longitude) <= 180
}

export function validateSettings(value: unknown): SystemSettings {
  const data = value as Partial<SystemSettings> | undefined
  if (!data || typeof data.clock12 !== 'boolean' || !validCity(data.city)
    || typeof data.searchEngine !== 'string' || !Object.hasOwn(engines, data.searchEngine)
    || typeof data.suggestions !== 'boolean') throw new Error('系统插件设置无效。')
  const { clock12, suggestions, searchEngine, city: { label, latitude, longitude } } = data
  return { clock12, suggestions, searchEngine, city: { label, latitude, longitude } }
}

export async function getSettings(): Promise<SystemSettings> {
  return await readRecord<SystemSettings>(settingKey) ?? structuredClone(defaultSettings)
}

export async function setSetting<K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) {
  await transact(['records'], 'readwrite', async (store) => {
    const records = store('records')
    const current: SystemSettings = await getResult(records.get(settingKey)) ?? defaultSettings
    await getResult(records.put(validateSettings({ ...current, [key]: value }), settingKey))
  })
  changed('settings')
}
