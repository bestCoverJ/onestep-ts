<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import ClockFormatField from '@/plugins/system/ClockFormatField.vue'
import SearchPreferenceFields from '@/plugins/system/SearchPreferenceFields.vue'
import { useSystemSettings } from '@/plugins/system/useSystemSettings'

defineProps<{ pluginId: string }>()
const WeatherPreferences = defineAsyncComponent(() => import('@/plugins/system/WeatherPreferences.vue'))
const HistoryRecording = defineAsyncComponent(() => import('@/plugins/system/HistoryRecording.vue'))
const { settings, ready, error, change } = useSystemSettings()
</script>

<template>
  <WeatherPreferences v-if="pluginId === 'onestep.weather'" />
  <div v-else-if="pluginId === 'onestep.clock'" class="settings-options">
    <ClockFormatField :hour12="settings.clock12" :ready="ready" @change="change('clock12', $event)" />
  </div>
  <div v-else-if="pluginId === 'onestep.search'" class="settings-options">
    <SearchPreferenceFields :settings="settings" :ready="ready" @engine="change('searchEngine', $event)"
      @suggestions="change('suggestions', $event)" />
  </div>
  <HistoryRecording v-else-if="pluginId === 'onestep.recent'" />
  <div v-else class="settings-options">
    <p class="settings-option settings-help">此应用暂无可配置项。</p>
  </div>
  <p v-if="error && (pluginId === 'onestep.clock' || pluginId === 'onestep.search')" class="error-note" role="status">{{ error }}</p>
</template>
