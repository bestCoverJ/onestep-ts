<script setup lang="ts">
import { onScopeDispose, ref, watch } from 'vue'
import { findCities } from './weather'
import { useSurfaceVisibility } from '../visibility'
import { commonCities } from '../settings'
import type { City } from '../settings'

defineProps<{ city: City; ready: boolean }>()
const emit = defineEmits<{ change: [city: City] }>()
const visible = useSurfaceVisibility()
const query = ref('')
const matches = ref<City[]>([])
const status = ref('')
const locating = ref(false)
let cityRequest: AbortController | undefined
let locationRequest = 0

async function searchCities() {
  cityRequest?.abort()
  matches.value = []
  const name = query.value.trim()
  if (name.length < 2) {
    status.value = '请输入至少两个字符。'
    return
  }
  const request = new AbortController()
  cityRequest = request
  status.value = '正在查找城市…'
  try {
    const cities = await findCities(name, request.signal)
    if (request.signal.aborted) return
    matches.value = cities
    status.value = cities.length ? '请选择搜索结果。' : '没有匹配的城市。'
  } catch {
    if (!request.signal.aborted) status.value = '暂时无法查找城市，仍可选择常用城市。'
  }
}

function choose(value: City) {
  locationRequest++
  locating.value = false
  status.value = ''
  emit('change', value)
}

function locate() {
  if (!navigator.geolocation) {
    status.value = '当前环境不支持定位，请手动选城市。'
    return
  }
  const current = ++locationRequest
  locating.value = true
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (current !== locationRequest) return
    choose({ label: '附近天气', latitude: Math.round(coords.latitude * 10) / 10,
      longitude: Math.round(coords.longitude * 10) / 10 })
  }, () => {
    if (current !== locationRequest) return
    locating.value = false
    status.value = '无法取得定位，请手动选城市。'
  }, { timeout: 7000, maximumAge: 300000 })
}

function cancelPending() {
  cityRequest?.abort()
  locationRequest++
  locating.value = false
  status.value = ''
}
watch(visible, (shown) => { if (!shown) cancelPending() })
onScopeDispose(cancelPending)
</script>

<template>
  <div class="plugin-preference-fields">
    <p class="workspace-note">当前城市 · {{ city.label }}</p>
    <form class="plugin-inline-form" @submit.prevent="searchCities">
      <input v-model="query" class="workspace-field" aria-label="城市名称" placeholder="输入城市名称" maxlength="80" />
      <button class="secondary-button" type="submit" :disabled="!ready">查找城市</button>
    </form>
    <div class="plugin-actions" aria-label="城市选项">
      <button v-for="value in [...matches, ...commonCities]" :key="value.label + value.latitude + value.longitude"
        class="secondary-button" type="button" :disabled="!ready"
        :aria-pressed="city.latitude === value.latitude && city.longitude === value.longitude"
        @click="choose(value)">{{ value.label }}</button>
    </div>
    <div>
      <button class="secondary-button" type="button" :disabled="!ready || locating" @click="locate">
        {{ locating ? '定位中…' : '使用当前位置' }}
      </button>
      <p class="workspace-note">授权后，将向 Open-Meteo 发送约 11 公里精度的位置。</p>
    </div>
    <p v-if="status" class="workspace-note" role="status">{{ status }}</p>
  </div>
</template>
