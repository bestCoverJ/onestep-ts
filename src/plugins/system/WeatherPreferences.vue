<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { ChevronDown, MapPin, MinusCircle } from 'lucide-vue-next'
import SettingsSegments from '@/launcher/SettingsSegments.vue'
import { cityKey, currentLocation, updateWeatherSettings, weatherLocationLimit } from '../settings'
import type { City, WeatherSettings } from '../settings'
import { useSystemSettings } from './useSystemSettings'
import WeatherLocationPicker from './WeatherLocationPicker.vue'

const { settings, ready, error: readError } = useSystemSettings()
const weather = computed(() => settings.value.weather)
const pending = ref(false)
const error = ref('')
const defaultHint = useId()
const locationsTitle = useId()
const units = { celsius: '摄氏度 ℃', fahrenheit: '华氏度 ℉' }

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
  const control = event.target as HTMLSelectElement
  const defaultLocation = control.value
  control.value = weather.value.defaultLocation
  void save((value) => ({ ...value, defaultLocation }))
}
</script>

<template>
  <div class="settings-options">
    <div class="settings-option">
      <div class="settings-copy">
        <label :for="defaultHint + '-input'" class="settings-label">默认地点</label>
        <p :id="defaultHint" class="settings-help">天气与跟随默认地点的小组件优先显示此处选择的地点。</p>
      </div>
      <div class="settings-control settings-picker">
        <select :id="defaultHint + '-input'" class="workspace-field" :value="weather.defaultLocation"
          :aria-describedby="defaultHint" :disabled="!ready || pending" @change="chooseDefault">
          <option :value="currentLocation">当前位置</option>
          <option v-for="place in weather.locations" :key="cityKey(place)" :value="cityKey(place)">{{ place.label }}</option>
        </select>
        <ChevronDown :size="16" aria-hidden="true" />
      </div>
    </div>
    <SettingsSegments label="温度单位" :options="units" :value="weather.unit" :disabled="!ready || pending"
      @change="(unit) => save((value) => ({ ...value, unit }))" />
  </div>
  <section class="settings-group" :aria-labelledby="locationsTitle">
    <h4 :id="locationsTitle" class="settings-group-title">已保存地点</h4>
    <ul v-if="weather.locations.length" class="settings-options settings-option-list">
      <li v-for="place in weather.locations" :key="cityKey(place)" class="settings-option settings-option--action">
        <span class="settings-item-label"><MapPin :size="17" aria-hidden="true" /> <span>{{ place.label }}</span></span>
        <button class="icon-button settings-row-action settings-row-action--danger" :disabled="pending"
          :aria-label="'移除' + place.label" title="移除地点" type="button"
          @click="save((value) => ({ ...value, locations: value.locations.filter((item) => cityKey(item) !== cityKey(place)) }))">
          <MinusCircle :size="18" aria-hidden="true" />
        </button>
      </li>
    </ul>
    <div v-else class="settings-options">
      <p class="settings-option settings-help">暂无已保存地点。</p>
    </div>
  </section>
  <WeatherLocationPicker :locations="weather.locations"
    :disabled="!ready || pending || weather.locations.length >= weatherLocationLimit" @add="add" />
  <p v-if="weather.locations.length >= weatherLocationLimit" class="settings-help">已达到地点上限，请先移除一个地点。</p>
  <p v-if="error || readError" class="error-note" role="status">{{ error || readError }}</p>
</template>
