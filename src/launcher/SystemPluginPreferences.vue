<script setup lang="ts">
import { defineAsyncComponent } from 'vue'
import ClockFormatField from '@/plugins/system/ClockFormatField.vue'
import SearchPreferenceFields from '@/plugins/system/SearchPreferenceFields.vue'
import { useSystemSettings } from '@/plugins/system/useSystemSettings'

defineProps<{ pluginId: string }>()
const WeatherCityFields = defineAsyncComponent(() => import('@/plugins/system/WeatherCityFields.vue'))
const HistoryRecording = defineAsyncComponent(() => import('@/plugins/system/HistoryRecording.vue'))
const { settings, ready, error, change } = useSystemSettings()
</script>

<template>
  <div class="plugin-preference-fields">
    <WeatherCityFields v-if="pluginId === 'onestep.weather'" :city="settings.city" :ready="ready"
      @change="change('city', $event)" />
    <ClockFormatField v-else-if="pluginId === 'onestep.clock'" :hour12="settings.clock12" :ready="ready"
      @change="change('clock12', $event)" />
    <template v-else-if="pluginId === 'onestep.search'">
      <SearchPreferenceFields field="engine" :settings="settings" :ready="ready" @engine="change('searchEngine', $event)" />
      <SearchPreferenceFields field="suggestions" :settings="settings" :ready="ready" @suggestions="change('suggestions', $event)" />
    </template>
    <template v-else-if="pluginId === 'onestep.recent'">
      <HistoryRecording />
      <p class="workspace-note">只记录通过 OneStep 打开的启动项和收藏。</p>
    </template>
    <p v-else-if="pluginId === 'onestep.quote'" class="workspace-note">来源、缓存状态和刷新操作显示在一言窗口中。</p>
    <p v-else-if="pluginId === 'onestep.bookmarks'" class="workspace-note">在收藏夹中管理分组、链接与桌面快捷方式。</p>
    <p v-if="error" class="error-note" role="status">{{ error }}</p>
  </div>
</template>
