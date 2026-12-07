<script setup lang="ts">
import { computed, onScopeDispose, ref, watch } from 'vue'
import { cityKey, commonCities } from '../settings'
import type { City } from '../settings'
import { useSurfaceVisibility } from '../visibility'
import { findCities } from './weather'

const props = defineProps<{ locations: City[]; disabled: boolean }>()
const emit = defineEmits<{ add: [city: City] }>()
const visible = useSurfaceVisibility()
const query = ref('')
const matches = ref<City[]>([])
const status = ref('')
const choices = computed(() => [...new Map([...commonCities, ...matches.value].map((city) => [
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
    status.value = cities.length ? '选择地点以添加。' : '没有匹配的地点。'
  } catch {
    if (!current.signal.aborted) status.value = '暂时查不到地点，仍可添加常用地点。'
  }
}

watch(query, clearSearch)
watch(visible, (shown) => { if (!shown) clearSearch() })
onScopeDispose(() => request?.abort())
</script>

<template>
  <div class="plugin-preference-fields">
    <form class="plugin-inline-form" @submit.prevent="searchCities">
      <input v-model="query" class="workspace-field" type="search" aria-label="地点名称"
        placeholder="输入城市或地区" maxlength="80" :disabled="disabled" />
      <button class="secondary-button" type="submit" :disabled="disabled">查找地点</button>
    </form>
    <p v-if="status" class="workspace-note" role="status">{{ status }}</p>
    <div class="plugin-actions" aria-label="添加地点">
      <button v-for="place in choices" :key="cityKey(place)" type="button" class="secondary-button"
        :disabled="disabled || saved.has(cityKey(place))" @click="emit('add', place)">
        {{ saved.has(cityKey(place)) ? '已添加' : '添加' }}{{ place.label }}
      </button>
    </div>
  </div>
</template>
