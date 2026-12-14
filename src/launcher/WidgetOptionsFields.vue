<script setup lang="ts">
import { computed } from 'vue'
import { useBookmarks } from '@/plugins/bookmarkStore'
import { cityKey } from '@/plugins/settings'
import { useSystemSettings } from '@/plugins/system/useSystemSettings'
import { widgetType } from './desktopLayout'
import type { WidgetOptions } from './desktopLayout'

const props = defineProps<{ entry: string }>()
const options = defineModel<WidgetOptions>({ required: true })
const type = computed(() => widgetType(props.entry))
const { settings } = useSystemSettings()
const bookmarks = useBookmarks()
const groups = computed(() => [...new Set(bookmarks.rows.map(row => row.group))])
const savedCities = computed(() => settings.value.weather.locations)
const clock = computed({
  get: () => options.value.clock12 === undefined ? '' : String(options.value.clock12),
  set: (value: string) => { const next = { ...options.value }
    if (!value) delete next.clock12
    else next.clock12 = value === 'true'
    options.value = next },
})
const weather = computed({
  get: () => {
    const city = options.value.city
    if (!city) return ''
    const key = cityKey(city)
    return savedCities.value.some((place) => cityKey(place) === key) ? key : 'custom'
  },
  set: (value: string) => {
    if (!value) options.value = {}
    else if (value !== 'custom') {
      const city = savedCities.value.find((place) => cityKey(place) === value)
      if (city) options.value = { city }
    }
  },
})
function face(value: string) {
  const next = { ...options.value }
  if (value === 'digital' || value === 'analog') next.clockFace = value
  else delete next.clockFace
  options.value = next
}
</script>

<template>
  <label v-if="type === 'bookmarks'" class="plugin-field-label">收藏分组
    <select class="workspace-field" :value="options.group === undefined ? '' : ':' + options.group"
      @change="options = ($event.target as HTMLSelectElement).value ? { group: ($event.target as HTMLSelectElement).value.slice(1) } : {}">
      <option value="">全部收藏</option>
      <option v-if="options.group !== undefined && !groups.includes(options.group)" :value="':' + options.group">分组已移除</option>
      <option v-for="group in groups" :key="group" :value="':' + group">{{ group || '未分组' }}</option>
    </select>
  </label>
  <label v-if="type === 'clock'" class="plugin-field-label">表盘
    <select class="workspace-field" :value="options.clockFace ?? ''" @change="face(($event.target as HTMLSelectElement).value)">
      <option value="">跟随应用（{{ settings.clockFace === 'digital' ? '数字' : '指针' }}）</option>
      <option value="analog">指针</option><option value="digital">数字</option>
    </select>
  </label>
  <label v-if="type === 'clock'" class="plugin-field-label">时间格式
    <select v-model="clock" class="workspace-field"><option value="">跟随时钟设置</option>
      <option value="false">24 小时制</option><option value="true">12 小时制</option></select>
  </label>
  <label v-else-if="type === 'weather'" class="plugin-field-label">地点
    <select v-model="weather" class="workspace-field"><option value="">跟随默认地点</option>
      <option v-if="weather === 'custom'" value="custom">{{ options.city?.label }}</option>
      <option v-for="city in savedCities" :key="cityKey(city)" :value="cityKey(city)">{{ city.label }}</option></select>
  </label>
  <label v-else-if="type === 'recent'" class="plugin-field-label">显示条数
    <select :value="options.limit ?? 3" class="workspace-field"
      @change="options = { limit: Number(($event.target as HTMLSelectElement).value) }">
      <option v-for="count in [1, 2, 3]" :key="count" :value="count">{{ count }} 条</option>
    </select>
  </label>
</template>
