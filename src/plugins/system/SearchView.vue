<script setup lang="ts">
import { inject, nextTick, ref, watch } from 'vue'
import { Search } from 'lucide-vue-next'
import { sessionKey } from '@/launcher/contract'
import { engines } from '../settings'
import { useSystemSettings } from './useSystemSettings'
import { fetchJSON } from './useCachedResource'
import { useSurfaceVisibility } from '../visibility'

const { settings, error } = useSystemSettings()
const visible = useSurfaceVisibility()
const term = ref('')
const suggestions = ref<string[]>([])
const failed = ref(false)
const session = inject(sessionKey)
const field = ref<HTMLInputElement>()
const selected = ref(-1)
const composing = ref(false)
const dismissed = ref(false)
watch(term, () => { dismissed.value = false },{flush:'sync'})
watch([field, () => session?.target, visible], ([input, target, shown]) => {
  if (!input || !shown) return
  if (session && target) session.target = undefined
  void nextTick(() => input.focus({preventScroll:true}))
}, {immediate:true})
watch([suggestions, failed, error], ([list, unavailable, message]) => {
  selected.value = -1
  if (session) session.contentHeight = list.length ? 188 + list.length * 44 : unavailable || message ? 232 : 164
})
function keydown(e: KeyboardEvent) {
  if (e.isComposing || composing.value) return
  if (e.key === 'Escape') { dismissed.value = true; suggestions.value = []; return }
  if (!suggestions.value.length || !['ArrowDown','ArrowUp'].includes(e.key)) return
  e.preventDefault()
  const count = suggestions.value.length
  selected.value = (selected.value + (e.key === 'ArrowDown' ? 1 : selected.value < 0 ? 0 : -1) + count) % count
}
watch([term, () => settings.value.suggestions, visible, dismissed, composing], ([text, allowed, shown], _, cleanup) => {
  suggestions.value = []
  failed.value = false
  if (dismissed.value || composing.value || !allowed || !shown || text.trim().length < 2) return
  const request = new AbortController()
  const timer = window.setTimeout(async () => {
    try {
      const endpoint = new URL('https://zh.wikipedia.org/w/api.php')
      endpoint.search = new URLSearchParams({
        action: 'opensearch', format: 'json', origin: '*', search: text.trim(), limit: '5',
      }).toString()
      const data = await fetchJSON(endpoint, request.signal)
      if (!request.signal.aborted && Array.isArray(data) && Array.isArray(data[1])) {
        suggestions.value = [...new Set<string>(data[1].filter((value: unknown) => typeof value === 'string'))].slice(0, 5)
      }
    } catch { if (!request.signal.aborted) failed.value = true }
  }, 350)
  cleanup(() => { window.clearTimeout(timer); request.abort() })
})

function search(value?: string) {
  if (composing.value) return
  const query = (value ?? suggestions.value[selected.value] ?? term.value).trim()
  if (!query) return
  const [, base] = engines[settings.value.searchEngine]
  dismissed.value = true
  window.open(base + encodeURIComponent(query), '_blank', 'noopener,noreferrer')
}
</script>
<template>
  <div class="search-page" :data-summary="engines[settings.searchEngine][0] + (term ? ' · 有未提交的输入' : ' · 搜索网页')">
    <form class="plugin-inline-form" @submit.prevent="search()">
      <input ref="field" v-model="term" class="workspace-field" aria-label="搜索词" placeholder="输入搜索词" maxlength="200"
        autocomplete="off" @compositionstart="composing=true" @compositionend="composing=false" @keydown="keydown" />
      <button class="primary-button" type="submit" :disabled="!term.trim()"><Search :size="18"/> 搜索</button>
    </form>
    <small>{{ engines[settings.searchEngine][0] }}{{ settings.suggestions ? ' · 联想来自维基百科' : '' }}</small>
    <ul v-if="suggestions.length" class="app-list" aria-label="联想词">
      <li v-for="(value,i) in suggestions" :key="value">
        <button class="secondary-button" :aria-pressed="i===selected" type="button" @click="search(value)">{{ value }}</button>
      </li>
    </ul>
    <p v-if="failed || error" class="workspace-note" role="status">{{ error || '联想暂时不可用，仍可直接搜索。' }}</p>
  </div>
</template>
<style scoped>
.search-page {padding:14px 18px;display:grid;gap:8px;height:100%;grid-template-rows:auto auto minmax(0,1fr);grid-template-columns:minmax(0,1fr)}
.search-page small {color:var(--muted)}
.search-page .plugin-inline-form {display:flex;gap:8px;flex-wrap:nowrap}
.search-page input {flex:1;min-width:0}
.search-page ul {gap:0;overflow:auto;align-content:start}
.search-page .workspace-note {margin:0;overflow:auto}
.search-page li button {min-height:44px;width:100%;justify-content:start;overflow-wrap:anywhere}
.search-page button[aria-pressed=true] {background:var(--accent);color:var(--button-fg)}
</style>
