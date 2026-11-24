import { get } from '@/api/axios'
import type { iWeatherP, iWeatherR } from '../interface'

export function getWeather(params: iWeatherP) {
  return get<iWeatherR>('https://api.seniverse.com/v3/weather/now.json', params)
}
