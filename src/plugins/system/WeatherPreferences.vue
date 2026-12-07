<script setup lang="ts">
import { computed, ref } from 'vue'
import { cityKey, currentLocation, updateWeatherSettings, weatherLocationLimit } from '../settings'
import type { City, WeatherSettings } from '../settings'
import { useSystemSettings } from './useSystemSettings'
import WeatherLocationPicker from './WeatherLocationPicker.vue'

const { settings, ready, error: readError } = useSystemSettings()
const weather = computed(() => settings.value.weather)
const pending = ref(false)
const error = ref('')

async function save(update: (weather: WeatherSettings) => WeatherSettings) {
  if (pending.value || !ready.value) return
  pending.value = true
  error.value = ''
  try { await updateWeatherSettings(update) }
  catch { error.value = '无法保存天气设置，请重试。' }
  finally { pending.value = false }
}

function add(place: City) {
  void save((value) => {
    if (value.locations.some((city) => cityKey(city) === cityKey(place))) return value
    return { ...value, locations: [...value.locations, place] }
  })
}

function chooseDefault(event: Event) {
  const { value: defaultLocation } = event.target as HTMLSelectElement
  void save((value) => ({ ...value, defaultLocation }))
}

function chooseUnit(event: Event) {
  const unit = (event.target as HTMLSelectElement).value as WeatherSettings['unit']
  void save((value) => ({ ...value, unit }))
}
</script>

<template>
  <div class="plugin-preference-fields">
    <label class="plugin-field-label">默认地点
      <select class="workspace-field" :value="weather.defaultLocation" :disabled="!ready || pending"
        @change="chooseDefault">
        <option :value="currentLocation">当前位置</option>
        <option v-for="place in weather.locations" :key="cityKey(place)" :value="cityKey(place)">{{ place.label }}</option>
      </select>
    </label>
    <p class="workspace-note">打开天气和跟随默认地点的桌面卡片会显示该地点。授权后，当前位置会以约 11 公里精度查询天气。</p>
    <label class="plugin-field-label">温度单位
      <select class="workspace-field" :value="weather.unit" :disabled="!ready || pending"
        @change="chooseUnit">
        <option value="celsius">摄氏度（℃）</option>
        <option value="fahrenheit">华氏度（℉）</option>
      </select>
    </label>
    <section aria-label="管理天气地点" class="plugin-preference-fields">
      <strong>已保存地点</strong>
      <ul v-if="weather.locations.length" class="app-list">
        <li v-for="place in weather.locations" :key="cityKey(place)" class="app-list-row">
          <span class="row-copy">{{ place.label }}</span>
          <button class="secondary-button" :disabled="pending" :aria-label="'移除' + place.label" type="button"
            @click="save((value) => ({ ...value, locations: value.locations.filter((item) => cityKey(item) !== cityKey(place)) }))">移除</button>
        </li>
      </ul>
      <p v-else class="workspace-note">添加地点后即可在天气中按标签页切换。</p>
      <WeatherLocationPicker :locations="weather.locations"
        :disabled="!ready || pending || weather.locations.length >= weatherLocationLimit" @add="add" />
      <p v-if="weather.locations.length >= weatherLocationLimit" class="workspace-note">已达到地点上限，请先移除一个地点。</p>
    </section>
    <p v-if="error || readError" class="error-note" role="status">{{ error || readError }}</p>
  </div>
</template>
