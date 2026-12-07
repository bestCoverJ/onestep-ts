<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { LocateFixed } from 'lucide-vue-next'
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { cityKey, currentLocation } from '../settings'
import { locateWeather, useWeather } from './weather'
import WeatherForecast from './WeatherForecast.vue'

const selection = ref<string>()
const { result, loading, ready, error, settingsError, stale, useCurrent, preferences, locationStatus, city } =
  useWeather(undefined, selection)
const active = computed({
  get: () => selection.value ?? preferences.value.defaultLocation,
  set: (value: string) => { selection.value = value },
})
watch(preferences, ({ locations }) => {
  if (selection.value && selection.value !== currentLocation && !locations.some((place) => cityKey(place) === selection.value)) {
    selection.value = undefined
  }
})
const canLocate = computed(() => useCurrent.value && !city.value && !loading.value)
const hasLocations = computed(() => preferences.value.locations.length > 0)
</script>

<template>
  <TabsRoot v-model="active" class="weather-app">
    <TabsList v-if="hasLocations" aria-label="天气地点" class="weather-tabs" loop>
      <TabsTrigger :value="currentLocation" class="weather-tab weather-tab--local" aria-label="当前位置" title="当前位置">
        <LocateFixed :size="18" aria-hidden="true" />
      </TabsTrigger>
      <TabsTrigger v-for="place in preferences.locations" :key="cityKey(place)" :value="cityKey(place)"
        class="weather-tab">{{ place.label }}</TabsTrigger>
    </TabsList>
    <component :is="hasLocations ? TabsContent : 'div'" :key="active"
      v-bind="hasLocations ? { value: active } : {}" class="weather-tab-content">
        <WeatherForecast v-if="result" :forecast="result.value" :unit="preferences.unit" detailed :stale="stale || !!error" />
        <div v-else class="weather-location-state">
          <LocateFixed v-if="useCurrent" :size="28" aria-hidden="true" />
          <p class="workspace-note" role="status">{{ settingsError || (!ready ? '正在读取地点…' : loading || locationStatus === 'pending' && useCurrent
            ? '正在获取天气…' : error || (locationStatus === 'denied' ? '网页未获定位权限。可在浏览器允许定位，或手动添加地点。'
              : useCurrent ? '无法定位。可在系统设置的天气页面添加地点。' : '暂无天气数据。')) }}</p>
          <button v-if="canLocate && locationStatus !== 'pending' && locationStatus !== 'denied'"
            class="secondary-button" type="button" @click="locateWeather">重试定位</button>
        </div>
        <p v-if="result && error" class="workspace-note" role="status">{{ error }}</p>
    </component>
    <a v-if="result" class="weather-source" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
  </TabsRoot>
</template>
