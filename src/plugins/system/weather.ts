import { computed, ref, shallowRef, watch } from 'vue'
import type { Ref } from 'vue'
import { cityKey, currentLocation, validCity } from '../settings'
import type { City } from '../settings'
import { useSurfaceVisibility } from '../visibility'
import { fetchJSON, useCachedResource } from './useCachedResource'
import { useSystemSettings } from './useSystemSettings'

type Sky = 'sun' | 'night' | 'cloud' | 'rain' | 'snow' | 'fog' | 'storm'
interface Condition { label: string; sky: Sky }
export interface WeatherForecast {
  now: Condition & { temperature: number; feelsLike: number; time: string }
  hourly: Array<Condition & { time: string; temperature: number }>
  daily: Array<Condition & { date: string; low: number; high: number }>
}

function condition(code: number, day: boolean): Condition {
  if (code === 0) return day ? { label: '晴天', sky: 'sun' } : { label: '晴夜', sky: 'night' }
  if (code <= 3) return { label: code === 3 ? '阴天' : '多云', sky: 'cloud' }
  if (code <= 48) return { label: '有雾', sky: 'fog' }
  if (code <= 67) return { label: '降雨', sky: 'rain' }
  if (code <= 77 || code === 85 || code === 86) return { label: '降雪', sky: 'snow' }
  if (code <= 82) return { label: '阵雨', sky: 'rain' }
  return { label: '雷雨', sky: 'storm' }
}

export function parseForecast(raw: unknown): WeatherForecast {
  const data = raw as Partial<{
    current: { time: string; temperature_2m: number; apparent_temperature: number; weather_code: number; is_day: number }
    hourly: { time: string[]; temperature_2m: Array<number | null>; weather_code: Array<number | null>; is_day: number[] }
    daily: { time: string[]; temperature_2m_min: Array<number | null>; temperature_2m_max: Array<number | null>; weather_code: Array<number | null> }
  }> | null
  const { current, hourly, daily } = data ?? {}
  const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
  if (typeof current?.time !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(current.time) || !finite(current.temperature_2m)
    || !finite(current.apparent_temperature) || !finite(current.weather_code)) throw new Error('天气数据不完整。')
  return {
    now: { temperature: current.temperature_2m, feelsLike: current.apparent_temperature, time: current.time,
      ...condition(current.weather_code, current.is_day !== 0) },
    hourly: (Array.isArray(hourly?.time) ? hourly.time : []).flatMap((time, i) => {
      const temperature = hourly?.temperature_2m?.[i], code = hourly?.weather_code?.[i]
      return typeof time === 'string' && time >= current.time.slice(0, 13) + ':00' && finite(temperature) && finite(code)
        ? [{ time, temperature, ...condition(code, hourly?.is_day?.[i] !== 0) }] : []
    }).slice(0, 6),
    daily: (Array.isArray(daily?.time) ? daily.time : []).flatMap((date, i) => {
      const low = daily?.temperature_2m_min?.[i], high = daily?.temperature_2m_max?.[i], code = daily?.weather_code?.[i]
      return typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
        && finite(low) && finite(high) && finite(code) && high >= low
        ? [{ date, low, high, ...condition(code, true) }] : []
    }).slice(0, 7),
  }
}

export async function findCities(query: string, signal: AbortSignal) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
  url.search = new URLSearchParams({ name: query, language: 'zh', count: '6' }).toString()
  const data = await fetchJSON(url, signal) as { results?: Array<{ name: string; admin1?: string; country?: string; latitude: number; longitude: number }> }
  return (Array.isArray(data.results) ? data.results : []).map((item) => ({
    label: [...new Set([item.name, item.admin1, item.country].filter(Boolean))].join(' · '),
    latitude: item.latitude, longitude: item.longitude,
  })).filter(validCity)
}

const coordinates = shallowRef<City>()
const locationStatus = ref<'idle' | 'pending' | 'ready' | 'denied' | 'unavailable'>('idle')

export function locateWeather() {
  if (locationStatus.value === 'pending') return
  if (!navigator.geolocation) {
    locationStatus.value = 'unavailable'
    return
  }
  locationStatus.value = 'pending'
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    coordinates.value = { label: '当前位置', latitude: Math.round(coords.latitude * 10) / 10,
      longitude: Math.round(coords.longitude * 10) / 10 }
    locationStatus.value = 'ready'
  }, ({ code }) => {
    coordinates.value = undefined
    locationStatus.value = code === 1 ? 'denied' : 'unavailable'
  }, { timeout: 7000, maximumAge: 300000 })
}

export function useWeather(override?: Readonly<Ref<City | undefined>>, selection?: Readonly<Ref<string | undefined>>,
  autoLocate = true,
) {
  const { settings, ready, error: settingsError } = useSystemSettings()
  const visible = useSurfaceVisibility()
  const preferences = computed(() => settings.value.weather)
  const location = computed(() => selection?.value ?? preferences.value.defaultLocation)
  const useCurrent = computed(() => !override?.value && location.value === currentLocation)
  const city = computed(() => override?.value ?? (useCurrent.value ? coordinates.value :
    preferences.value.locations.find((entry) => cityKey(entry) === location.value)))
  const label = computed(() => city.value?.label ?? '当前位置')
  const key = computed(() => ready.value && city.value ? 'weather.forecast.' + cityKey(city.value) : undefined)
  watch([visible, ready, useCurrent], ([shown, loaded, current]) => {
    if (autoLocate && shown && loaded && current && locationStatus.value === 'idle') locateWeather()
  }, { immediate: true })
  const resource = useCachedResource(key, 15 * 60_000, async (signal) => {
    const place = city.value!
    const url = new URL('https://api.open-meteo.com/v1/forecast')
    url.search = new URLSearchParams({
      latitude: place.latitude.toFixed(3), longitude: place.longitude.toFixed(3),
      current: 'temperature_2m,apparent_temperature,weather_code,is_day',
      hourly: 'temperature_2m,weather_code,is_day', daily: 'weather_code,temperature_2m_max,temperature_2m_min',
      timezone: 'auto',
    }).toString()
    return parseForecast(await fetchJSON(url, signal))
  }, computed(() => !useCurrent.value))
  return { ...resource, label, city, settingsError, ready, useCurrent, preferences, locationStatus }
}
