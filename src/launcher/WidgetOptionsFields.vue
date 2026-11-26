<script setup lang="ts">
import { computed } from 'vue'
import { commonCities } from '@/plugins/settings'
import { widgetType } from './desktopLayout'
import type { WidgetOptions } from './desktopLayout'

const props = defineProps<{ entry: string }>()
const options = defineModel<WidgetOptions>({ required: true })
const type = computed(() => widgetType(props.entry))
const clock = computed({
  get: () => options.value.clock12 === undefined ? '' : String(options.value.clock12),
  set: (value: string) => { options.value = value === '' ? {} : { clock12: value === 'true' } },
})
const weather = computed({
  get: () => {
    const city = options.value.city
    if (!city) return ''
    const index = commonCities.findIndex((item) => item.latitude === city.latitude && item.longitude === city.longitude)
    return index < 0 ? 'custom' : String(index)
  },
  set: (value: string) => {
    if (!value) options.value = {}
    else if (value !== 'custom') options.value = { city: commonCities[Number(value)] }
  },
})
</script>

<template>
  <label v-if="type === 'clock'" class="plugin-field-label">时间格式
    <select v-model="clock" class="workspace-field"><option value="">跟随时钟设置</option>
      <option value="false">24 小时制</option><option value="true">12 小时制</option></select>
  </label>
  <label v-else-if="type === 'weather'" class="plugin-field-label">城市
    <select v-model="weather" class="workspace-field"><option value="">跟随天气设置</option>
      <option v-if="weather === 'custom'" value="custom">{{ options.city?.label }}</option>
      <option v-for="(city, index) in commonCities" :key="city.label" :value="String(index)">{{ city.label }}</option></select>
  </label>
  <label v-else-if="type === 'recent'" class="plugin-field-label">显示条数
    <select :value="options.limit ?? 3" class="workspace-field"
      @change="options = { limit: Number(($event.target as HTMLSelectElement).value) }">
      <option v-for="count in [1, 2, 3]" :key="count" :value="count">{{ count }} 条</option>
    </select>
  </label>
</template>
