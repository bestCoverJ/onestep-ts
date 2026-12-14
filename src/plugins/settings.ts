import { changed, getResult, readRecord, transact } from './database'

export interface City { label: string; latitude: number; longitude: number }
export const commonCities: City[] = [
  { label: '北京', latitude: 39.9042, longitude: 116.4074 },
  { label: '上海', latitude: 31.23, longitude: 121.47 },
  { label: '广州', latitude: 23.13, longitude: 113.26 },
  { label: '成都', latitude: 30.66, longitude: 104.06 },
]
export const currentLocation = 'current'
export const weatherLocationLimit = 24
export const cityKey = ({ latitude, longitude }: City) => latitude.toFixed(3) + ':' + longitude.toFixed(3)

export interface WeatherSettings {
  locations: City[]
  defaultLocation: string
  unit: 'celsius' | 'fahrenheit'
}

const defaultWeather: WeatherSettings = { locations: [], defaultLocation: currentLocation, unit: 'celsius' }
export const engines = {
  baidu: ['百度', 'https://www.baidu.com/s?wd='],
  bing: ['必应', 'https://www.bing.com/search?q='],
  google: ['Google', 'https://www.google.com/search?q='],
  sogou: ['搜狗', 'https://www.sogou.com/web?query='],
  so: ['360', 'https://www.so.com/s?q='],
} as const

export interface SystemSettings {
  clockFace: 'analog' | 'digital'
  seconds: boolean
  clock12: boolean
  weather: WeatherSettings
  searchEngine: keyof typeof engines
  suggestions: boolean
}
export const settingKey = 'system.settings'
export const defaultSettings: SystemSettings = {
  clock12: false, clockFace: 'analog', seconds: true, weather: defaultWeather, searchEngine: 'bing', suggestions: false,
}

export function validCity(value: unknown): value is City {
  return !!value && typeof value === 'object' && 'label' in value && 'latitude' in value && 'longitude' in value
    && typeof value.label === 'string' && !!value.label.trim() && value.label.length <= 120
    && typeof value.latitude === 'number' && Math.abs(value.latitude) <= 90
    && typeof value.longitude === 'number' && Math.abs(value.longitude) <= 180
}

export function validateSettings(value: unknown): SystemSettings {
  const data = value as (Partial<SystemSettings> & { city?: unknown }) | undefined
  if (!data || typeof data.clock12 !== 'boolean'
    || typeof data.searchEngine !== 'string' || !Object.hasOwn(engines, data.searchEngine)
    || typeof data.suggestions !== 'boolean') throw new Error('系统插件设置无效。')
  const { clock12, suggestions, searchEngine, clockFace = 'analog', seconds = true } = data
  if ((clockFace !== 'analog' && clockFace !== 'digital') || typeof seconds !== 'boolean') throw new Error('时钟设置无效。')
  if (data.weather !== undefined) return { clockFace, seconds, clock12, suggestions, searchEngine, weather: validateWeather(data.weather) }
  if (!validCity(data.city)) throw new Error('系统插件设置无效。')
  const { label, latitude, longitude } = data.city
  const city = { label, latitude, longitude }
  // An old, untouched setting wrote the built-in Beijing city whenever any setting changed.
  const key = cityKey(city)
  const isOldDefault = label === commonCities[0].label && key === cityKey(commonCities[0])
  return { clockFace, seconds, clock12, suggestions, searchEngine, weather: {
    ...defaultWeather, locations: isOldDefault || label === '附近天气' ? [] : [city],
  } }
}

function validateWeather(data: WeatherSettings): WeatherSettings {
  if (!data || !Array.isArray(data.locations) || data.locations.length > weatherLocationLimit
    || !data.locations.every(validCity) || typeof data.defaultLocation !== 'string'
    || (data.unit !== 'celsius' && data.unit !== 'fahrenheit')) throw new Error('天气设置无效。')
  const locations = [...new Map(data.locations.map(({ label, latitude, longitude }) => [
    cityKey({ label, latitude, longitude }), { label: label.trim(), latitude, longitude },
  ])).values()]
  const defaultLocation = locations.some((city) => cityKey(city) === data.defaultLocation)
    ? data.defaultLocation : currentLocation
  return { locations, defaultLocation, unit: data.unit }
}

export async function getSettings(): Promise<SystemSettings> {
  const saved = await readRecord<unknown>(settingKey)
  return saved === undefined ? structuredClone(defaultSettings) : validateSettings(saved)
}

async function updateSettings(update: (current: SystemSettings) => SystemSettings) {
  await transact(['records'], 'readwrite', async (store) => {
    const records = store('records')
    const saved = await getResult<unknown>(records.get(settingKey))
    const current = saved === undefined ? structuredClone(defaultSettings) : validateSettings(saved)
    await getResult(records.put(validateSettings(update(current)), settingKey))
  })
  changed('settings')
}

export function setSetting<K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) {
  return updateSettings((current) => ({ ...current, [key]: value }))
}

export function updateWeatherSettings(update: (settings: WeatherSettings) => WeatherSettings) {
  return updateSettings((current) => ({ ...current, weather: update(current.weather) }))
}
