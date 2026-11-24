import { get } from '@/api/axios'
import type { iCity, iCityP, iWeather, iWeatherP } from '../interface'

export function getCity(params: iCityP) {
  return get<iCity>('https://geoapi.qweather.com/v2/city/lookup', params)
}

export function getWeather(params: iWeatherP) {
  return get<iWeather>('https://devapi.qweather.com/v7/weather/now', params)
}
