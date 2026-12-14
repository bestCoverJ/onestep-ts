<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { sessionKey } from '@/launcher/contract'
import type { City } from '../settings'
import WeatherLocationPicker from './WeatherLocationPicker.vue'
import { LocateFixed } from 'lucide-vue-next'
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import { cityKey, currentLocation } from '../settings'
import { locateWeather, useWeather } from './weather'
import WeatherForecast from './WeatherForecast.vue'

const selection = ref<string>()
const session = inject(sessionKey)
const temporary = ref<City>()
const { label, refresh, result, loading, ready, error, settingsError, stale, useCurrent, preferences, locationStatus, city } =
  useWeather(temporary, selection)
const active = computed({
  get: () => temporary.value ? cityKey(temporary.value) : selection.value ?? preferences.value.defaultLocation,
  set: (value: string) => { temporary.value = undefined; selection.value = value },
})
watch(() => session?.target, target => {
  if (!session || !target) return
  session.target = undefined
  selection.value = undefined
  temporary.value = target.city
}, { immediate:true })
watch(preferences, ({ locations }) => {
  if (selection.value && selection.value !== currentLocation && !locations.some((place) => cityKey(place) === selection.value)) {
    selection.value = undefined
  }
})
const canLocate = computed(() => useCurrent.value && !city.value && !loading.value)
const places = computed(() => temporary.value && !preferences.value.locations.some(c => cityKey(c) === active.value)
  ? [temporary.value,...preferences.value.locations] : preferences.value.locations)
const hasLocations = computed(() => places.value.length > 0)
</script>

<template>
  <TabsRoot v-model="active" class="weather-app" :data-summary="label + (result ? ' · ' + result.value.now.label : ' · 暂无数据')">
    <TabsList v-if="hasLocations" aria-label="天气地点" class="weather-tabs" loop>
      <TabsTrigger :value="currentLocation" class="weather-tab weather-tab--local" aria-label="当前位置" title="当前位置">
        <LocateFixed :size="18" aria-hidden="true" />
      </TabsTrigger>
      <TabsTrigger v-for="place in places" :key="cityKey(place)" :value="cityKey(place)"
        class="weather-tab">{{ place.label }}</TabsTrigger>
    </TabsList>
    <component :is="hasLocations ? TabsContent : 'div'" :key="active"
      v-bind="hasLocations ? { value: active } : {}" class="weather-tab-content">
        <WeatherForecast v-if="result" :label="label" :forecast="result.value" :unit="preferences.unit" detailed :stale="stale || !!error" />
        <div v-else class="weather-location-state">
          <LocateFixed v-if="useCurrent" :size="28" aria-hidden="true" />
          <p class="workspace-note" role="status">{{ settingsError || (!ready ? '正在读取地点…' : loading || locationStatus === 'pending' && useCurrent
            ? '正在获取天气…' : error || (locationStatus === 'denied' ? '网页未获定位权限，可临时查看其他城市。'
              : useCurrent ? '无法定位，可临时查看其他城市。' : '暂无天气数据。')) }}</p>
          <button v-if="canLocate && locationStatus !== 'pending' && locationStatus !== 'denied'"
            class="secondary-button" type="button" @click="locateWeather">重试定位</button>
          <button v-if="error" class="secondary-button" @click="refresh">重试</button>
          <WeatherLocationPicker temporary v-if="!loading && ready && locationStatus !== 'pending'" :locations="[]" :disabled="false" @add="temporary = $event" />
        </div>
        <p v-if="result && error" class="workspace-note" role="status">{{ error }}</p>
    </component>
    <a v-if="result" class="weather-source" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
  </TabsRoot>
</template>
