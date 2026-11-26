import { computed } from 'vue'
import type { Ref } from 'vue'
import type { City } from '../settings'
import { validCity } from '../settings'
import { fetchJSON, useCachedResource } from './useCachedResource'
import { useSystemSettings } from './useSystemSettings'

export async function findCities(query: string, signal: AbortSignal) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: query, language: 'zh', count: '6' }).toString()
  const data = await fetchJSON(url, signal) as { results?: Array<{ name: string; admin1?: string; country?: string; latitude: number; longitude: number }> }
  return (Array.isArray(data.results) ? data.results : []).map((item) => ({
    label: [...new Set([item.name, item.admin1, item.country].filter(Boolean))].join(' · '),
    latitude: item.latitude, longitude: item.longitude,
  })).filter(validCity)
}

export function useWeather(override?: Readonly<Ref<City | undefined>>) {
  const configuration = useSystemSettings()
  const city = computed(() => override?.value ?? configuration.settings.value.city)
  const key = computed(() => configuration.ready.value ?
    'weather.' + city.value.latitude.toFixed(2) + ':' + city.value.longitude.toFixed(2) : undefined)
  const resource = useCachedResource(key, 15 * 60_000, async (signal) => {
    const url = new URL('https://api.open-meteo.com/v1/forecast')
    url.search = new URLSearchParams({
      latitude: city.value.latitude.toFixed(2), longitude: city.value.longitude.toFixed(2),
      current: 'temperature_2m,weather_code', timezone: 'auto',
    }).toString()
    const data = await fetchJSON(url, signal) as { current?: { temperature_2m: number; weather_code: number; time: string } }
    const value = data.current
    if (!value || !Number.isFinite(value.temperature_2m) || !Number.isInteger(value.weather_code)
      || typeof value.time !== 'string') throw new Error('天气数据不完整。')
    const code = value.weather_code
    const conditions = code === 0 ? '晴朗' : code <= 3 ? '多云' : code <= 48 ? '雾'
      : code <= 67 ? '有雨' : code <= 77 ? '有雪' : code <= 82 ? '阵雨'
        : code <= 86 ? '阵雪' : '雷雨'
    return { temperature: Math.round(value.temperature_2m), conditions, observedAt: value.time.replace('T', ' ') }
  })
  return { ...configuration, ...resource, settingsError: configuration.error, city }
}
