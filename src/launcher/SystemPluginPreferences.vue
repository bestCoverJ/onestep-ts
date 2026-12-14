<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import SettingsSegments from './SettingsSegments.vue'
import SettingsSwitch from './SettingsSwitch.vue'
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
    <SettingsSegments label="默认表盘" :options="{ analog: '指针', digital: '数字' }" :value="settings.clockFace"
      :disabled="!ready" @change="change('clockFace', $event === 'digital' ? 'digital' : 'analog')" />
    <SettingsSwitch label="显示秒" :checked="settings.seconds" :disabled="!ready" @change="change('seconds', $event)" />
    <ClockFormatField :hour12="settings.clock12" :ready="ready" @change="change('clock12', $event)" />
  </div>
  <div v-else-if="pluginId === 'onestep.search'" class="settings-options">
    <SearchPreferenceFields :settings="settings" :ready="ready" @engine="change('searchEngine', $event)"
      @suggestions="change('suggestions', $event)" />
  </div>
  <HistoryRecording v-else-if="pluginId === 'onestep.recent'" />
  <p v-if="error && (pluginId === 'onestep.clock' || pluginId === 'onestep.search')" class="error-note" role="status">{{ error }}</p>
</template>
