<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { CloudSun, LocateFixed } from 'lucide-vue-next'
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from 'reka-ui'
import PluginSettingsButton from '@/launcher/PluginSettingsButton.vue'
import { cityKey, currentLocation } from '../settings'
import { locateWeather, useWeather } from './weather'
import WeatherForecast from './WeatherForecast.vue'

const selection = ref<string>()
const { label, result, loading, ready, error, settingsError, stale, refresh, useCurrent, preferences, locationStatus, city } =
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
</script>

<template>
  <div class="workspace-app weather-app">
    <header class="app-content-heading">
      <span class="content-heading-icon"><CloudSun :size="22" aria-hidden="true" /></span>
      <div><h3>天气</h3><p>实况与未来预报</p></div>
      <div class="plugin-actions app-heading-actions">
        <button class="secondary-button" type="button" :disabled="!city || loading" @click="refresh">刷新</button>
        <PluginSettingsButton plugin-id="onestep.weather" label="天气设置" />
      </div>
    </header>
    <p v-if="settingsError" class="error-note" role="status">{{ settingsError }}</p>
    <TabsRoot v-model="active">
      <TabsList aria-label="天气地点" class="weather-tabs" loop>
        <TabsTrigger :value="currentLocation" class="weather-tab">当前位置</TabsTrigger>
        <TabsTrigger v-for="place in preferences.locations" :key="cityKey(place)" :value="cityKey(place)"
          class="weather-tab">{{ place.label }}</TabsTrigger>
      </TabsList>
      <TabsContent :key="active" :value="active" class="weather-tab-content">
        <WeatherForecast v-if="result" :label="label" :forecast="result.value" :unit="preferences.unit" detailed :stale="stale || !!error" />
        <div v-else class="weather-location-state">
          <LocateFixed v-if="useCurrent" :size="28" aria-hidden="true" />
          <h4>{{ label }}</h4>
          <p class="workspace-note" role="status">{{ !ready ? '正在读取地点…' : loading || locationStatus === 'pending' && useCurrent
            ? '正在获取天气…' : error || (locationStatus === 'denied' ? '网页未获定位权限。可在浏览器允许定位，或手动添加地点。'
              : useCurrent ? '可重试定位，或添加一个地点查看预报。' : '暂无天气数据。') }}</p>
          <div v-if="canLocate" class="plugin-actions">
            <button class="secondary-button" type="button" :disabled="locationStatus === 'pending'" @click="locateWeather">使用当前位置</button>
            <PluginSettingsButton plugin-id="onestep.weather" label="添加地点" />
          </div>
        </div>
        <p v-if="result && error" class="workspace-note" role="status">{{ error }}</p>
      </TabsContent>
    </TabsRoot>
    <a class="workspace-note plugin-link" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">天气数据来自 Open-Meteo</a>
  </div>
</template>
