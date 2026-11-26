<script setup lang="ts">
import { CloudSun } from 'lucide-vue-next'
import PluginSettingsButton from '@/launcher/PluginSettingsButton.vue'
import WeatherCityFields from './WeatherCityFields.vue'
import { useWeather } from './weather'

const { city, result, loading, ready, error, settingsError, stale, refresh, change } = useWeather()
</script>

<template>
  <div class="workspace-app">
    <header class="app-content-heading">
      <span class="content-heading-icon"><CloudSun :size="22" aria-hidden="true" /></span>
      <div><h3>{{ city.label }}</h3><p>当前天气</p></div>
      <div class="plugin-actions app-heading-actions">
        <button class="secondary-button" type="button" :disabled="loading" @click="refresh">刷新</button>
        <PluginSettingsButton plugin-id="onestep.weather" />
      </div>
    </header>
    <div v-if="result" class="plugin-metric">
      <strong>{{ result.value.temperature }} °C</strong>
      <span>{{ result.value.conditions }} · {{ result.value.observedAt }}</span>
    </div>
    <p v-if="loading || stale || error" class="workspace-note" role="status">
      <span v-if="stale">正在显示缓存天气。 </span>{{ loading ? '正在更新天气…' : error }}
    </p>
    <p v-if="settingsError" class="error-note" role="status">{{ settingsError }}</p>
    <WeatherCityFields :city="city" :ready="ready" @change="change('city', $event)" />
    <a class="workspace-note plugin-link" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">天气数据来自 Open-Meteo</a>
  </div>
</template>
