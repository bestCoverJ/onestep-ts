<script setup lang="ts">
import { computed } from 'vue'
import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, MoonStar, Sun } from 'lucide-vue-next'
import type { WeatherSettings } from '../settings'
import type { WeatherForecast } from './weather'
import './weather.css'

const props = defineProps<{ label?: string; forecast: WeatherForecast; unit: WeatherSettings['unit']; detailed?: boolean; stale?: boolean }>()
const icons = { sun: Sun, night: MoonStar, cloud: Cloud, rain: CloudRain, snow: CloudSnow, fog: CloudFog, storm: CloudLightning }
const today = computed(() => props.forecast.daily[0])
const range = computed(() => {
  const lows = props.forecast.daily.map(({ low }) => low)
  const highs = props.forecast.daily.map(({ high }) => high)
  const minimum = Math.min(...lows)
  return { minimum, span: Math.max(1, Math.max(...highs) - minimum) }
})
const weekday = new Intl.DateTimeFormat('zh-CN', { weekday: 'short', timeZone: 'UTC' })
const dayLabel = (date: string, index: number) => index === 0 ? '今天' : weekday.format(new Date(date + 'T00:00:00Z'))
const temperature = (value: number) => Math.round(props.unit === 'fahrenheit' ? value * 1.8 + 32 : value) + '°'
</script>

<template>
  <div class="weather-forecast" :class="{ 'weather-forecast--detail': detailed }" :data-sky="forecast.now.sky">
    <div class="weather-current">
      <div class="weather-reading">
        <span v-if="label" class="weather-place" :title="label">{{ label }}</span>
        <strong class="weather-temperature">{{ temperature(forecast.now.temperature) }}</strong>
      </div>
      <div class="weather-condition">
        <component :is="icons[forecast.now.sky]" class="weather-glyph" :data-sky="forecast.now.sky" aria-hidden="true" />
        <span>{{ forecast.now.label }}</span>
        <span v-if="today" class="weather-extremes">最高 {{ temperature(today.high) }} · 最低 {{ temperature(today.low) }}</span>
      </div>
    </div>
    <div v-if="forecast.hourly.length" class="weather-hours">
      <h4 v-if="detailed">逐小时预报</h4>
      <ul>
        <li v-for="(hour, index) in forecast.hourly.slice(0,6)" :key="hour.time">
          <span>{{ index === 0 ? '现在' : hour.time.slice(11, 16) }}</span>
          <component :is="icons[hour.sky]" class="weather-glyph" :data-sky="hour.sky" :aria-label="hour.label" role="img" />
          <strong>{{ temperature(hour.temperature) }}</strong>
        </li>
      </ul>
    </div>
    <div v-if="detailed && forecast.daily.length" class="weather-days">
      <h4>未来预报</h4>
      <ul>
        <li v-for="(day, index) in forecast.daily" :key="day.date">
          <span>{{ dayLabel(day.date, index) }}</span>
          <component :is="icons[day.sky]" class="weather-glyph" :data-sky="day.sky" :aria-label="day.label" role="img" />
          <span>{{ temperature(day.low) }}</span>
          <span class="weather-range" aria-hidden="true">
            <i :style="{ insetInlineStart: (day.low - range.minimum) / range.span * 100 + '%',
              width: (day.high - day.low) / range.span * 100 + '%' }" />
          </span>
          <strong>{{ temperature(day.high) }}</strong>
        </li>
      </ul>
    </div>
    <small v-if="detailed || stale" class="weather-observed">
      {{ stale ? '缓存天气 · ' : '' }}{{ detailed ? '体感 ' + temperature(forecast.now.feelsLike) + ' · ' : '' }}
      {{ forecast.now.time.replace('T', ' ') }} 更新 · {{ unit === 'celsius' ? '℃' : '℉' }}
    </small>
  </div>
</template>
