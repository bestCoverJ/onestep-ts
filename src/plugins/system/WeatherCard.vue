<script setup lang="ts">
import { computed, inject } from 'vue'
import { MapPin } from 'lucide-vue-next'
import { useWidgetOptions, widgetPreviewKey } from '@/launcher/widgetContext'
import { useWeather } from './weather'
import WeatherForecast from './WeatherForecast.vue'

defineOptions({ inheritAttrs: false })

const options = useWidgetOptions()
const preview = inject(widgetPreviewKey, false)
const { refresh, label, result, loading, ready, error, settingsError, stale, locationStatus, preferences } =
  useWeather(computed(() => options?.value.city), undefined, !preview)
</script>

<template>
  <WeatherForecast v-if="result" :label="label"
    :forecast="result.value" :unit="preferences.unit" :stale="stale || !!error" />
  <div v-else class="weather-forecast weather-forecast--empty" data-sky="cloud">
    <span class="weather-place">{{ label }}</span>
    <MapPin :size="26" aria-hidden="true" />
    <small role="status">{{ settingsError || (loading || !ready || locationStatus === 'pending'
      ? '正在获取天气…' : error ? '天气暂不可用' : preview ? '跟随天气地点' : '打开天气查看详情') }}</small>
    <button v-if="error && !loading" type="button" data-action @click.stop="refresh">重试</button>
  </div>
</template>
