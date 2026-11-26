<script setup lang="ts">
import { ref, watch } from 'vue'
import { Search } from 'lucide-vue-next'
import PluginSettingsButton from '@/launcher/PluginSettingsButton.vue'
import { engines } from '../settings'
import SearchPreferenceFields from './SearchPreferenceFields.vue'
import { useSystemSettings } from './useSystemSettings'
import { fetchJSON } from './useCachedResource'
import { useSurfaceVisibility } from '../visibility'

const { settings, ready, change, error } = useSystemSettings()
const visible = useSurfaceVisibility()
const term = ref('')
const suggestions = ref<string[]>([])
const failed = ref(false)
watch([term, () => settings.value.suggestions, visible], ([text, allowed, shown], _, cleanup) => {
  suggestions.value = []
  failed.value = false
  if (!allowed || !shown || text.trim().length < 2) return
  const request = new AbortController()
  const timer = window.setTimeout(async () => {
    try {
      const endpoint = new URL('https://zh.wikipedia.org/w/api.php')
      endpoint.search = new URLSearchParams({
        action: 'opensearch', format: 'json', origin: '*', search: text.trim(), limit: '5',
      }).toString()
      const data = await fetchJSON(endpoint, request.signal)
      if (!request.signal.aborted && Array.isArray(data) && Array.isArray(data[1])) {
        suggestions.value = data[1].filter((value: unknown) => typeof value === 'string').slice(0, 5)
      }
    } catch { if (!request.signal.aborted) failed.value = true }
  }, 350)
  cleanup(() => { window.clearTimeout(timer); request.abort() })
})

function search() {
  const query = term.value.trim()
  if (!query) return
  const [, base] = engines[settings.value.searchEngine]
  window.open(base + encodeURIComponent(query), '_blank', 'noopener,noreferrer')
}
</script>
<template>
  <div class="workspace-app">
    <header class="app-content-heading">
      <span class="content-heading-icon"><Search :size="22" /></span>
      <div><h3>网页搜索</h3></div>
      <PluginSettingsButton plugin-id="onestep.search" />
    </header>
    <SearchPreferenceFields field="engine" :settings="settings" :ready="ready"
      @engine="change('searchEngine', $event)" />
    <form class="plugin-inline-form" @submit.prevent="search">
      <input v-model="term" class="workspace-field" aria-label="搜索词" placeholder="输入搜索词" maxlength="200" autocomplete="off" />
      <button class="primary-button" type="submit">搜索</button>
    </form>
    <ul v-if="suggestions.length" class="app-list" aria-label="联想词">
      <li v-for="value in [...new Set(suggestions)]" :key="value">
        <button class="secondary-button" type="button" @click="term = value">{{ value }}</button>
      </li>
    </ul>
    <SearchPreferenceFields field="suggestions" :settings="settings" :ready="ready"
      @suggestions="change('suggestions', $event)" />
    <p v-if="failed || error" class="workspace-note" role="status">{{ error || '联想暂时不可用，仍可直接搜索。' }}</p>
  </div>
</template>
