<script setup lang="ts">
import { computed, onScopeDispose, ref, useId, watch } from 'vue'
import { Check, MapPin, Plus, Search } from 'lucide-vue-next'
import { cityKey, commonCities } from '../settings'
import type { City } from '../settings'
import { useSurfaceVisibility } from '../visibility'
import { findCities } from './weather'

const props = defineProps<{ locations: City[]; disabled: boolean; temporary?: boolean }>()
const emit = defineEmits<{ add: [city: City] }>()
const visible = useSurfaceVisibility()
const query = ref('')
const matches = ref<City[]>([])
const status = ref('')
const heading = useId()
const choices = computed(() => [...new Map([
  ...commonCities.filter(({ label }) => label.toLocaleLowerCase().includes(query.value.trim().toLocaleLowerCase())),
  ...matches.value,
].map((city) => [
  cityKey(city), city,
])).values()])
const saved = computed(() => new Set(props.locations.map(cityKey)))
let request: AbortController | undefined

function clearSearch() {
  request?.abort()
  matches.value = []
  status.value = ''
}

async function searchCities() {
  clearSearch()
  const name = query.value.trim()
  if (!name) {
    status.value = '请输入地点名称。'
    return
  }
  const current = new AbortController()
  request = current
  status.value = '正在查找地点…'
  try {
    const cities = await findCities(name, current.signal)
    if (current.signal.aborted) return
    matches.value = cities
    status.value = choices.value.length ? '' : '没有匹配的地点。'
  } catch {
    if (!current.signal.aborted) status.value = '地点搜索暂不可用。'
  }
}

watch(query, clearSearch)
watch(visible, (shown) => { if (!shown) clearSearch() })
onScopeDispose(() => request?.abort())
</script>

<template>
  <section class="settings-group" :aria-labelledby="heading">
    <h4 :id="heading" class="settings-group-title">{{ temporary ? '临时查看' : '添加地点' }}</h4>
    <div class="settings-options">
      <form class="settings-option settings-option--search" @submit.prevent="searchCities">
        <div class="settings-search-field">
          <Search :size="17" aria-hidden="true" />
          <input v-model="query" class="workspace-field" type="search" aria-label="地点名称"
            placeholder="搜索城市或地区" maxlength="80" :disabled="disabled" />
        </div>
        <button class="secondary-button" type="submit" :disabled="disabled || !query.trim()">查找</button>
      </form>
      <ul v-if="choices.length" class="settings-option-list" :aria-label="query.trim() ? '地点搜索结果' : '常用地点'">
        <li v-for="place in choices" :key="cityKey(place)" class="settings-option settings-option--action">
          <span class="settings-item-label"><MapPin :size="17" aria-hidden="true" /> <span>{{ place.label }}</span></span>
          <span v-if="saved.has(cityKey(place))" class="settings-value settings-item-status">
            <Check :size="16" aria-hidden="true" /> 已添加
          </span>
          <button v-else class="icon-button settings-row-action" type="button" :aria-label="(temporary ? '查看' : '添加') + place.label"
            :title="temporary ? '查看天气' : '添加地点'" :disabled="disabled" @click="emit('add', place)">
            <span v-if="temporary">查看</span><Plus v-else :size="20" aria-hidden="true" />
          </button>
        </li>
      </ul>
      <p v-if="status" class="settings-option settings-help" role="status">{{ status }}</p>
    </div>
  </section>
</template>
