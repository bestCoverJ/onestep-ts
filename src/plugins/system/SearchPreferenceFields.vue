<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import SettingsSwitch from '@/launcher/SettingsSwitch.vue'
import { engines } from '../settings'
import type { SystemSettings } from '../settings'

defineProps<{ settings: SystemSettings; ready: boolean }>()
const emit = defineEmits<{ engine: [engine: SystemSettings['searchEngine']]; suggestions: [enabled: boolean] }>()
</script>

<template>
  <label class="settings-option">
    <strong class="settings-label">默认搜索引擎</strong>
    <span class="settings-control settings-picker">
      <select class="workspace-field" :value="settings.searchEngine" :disabled="!ready"
        @change="emit('engine', ($event.target as HTMLSelectElement).value as SystemSettings['searchEngine'])">
        <option v-for="(option, id) in engines" :key="id" :value="id">{{ option[0] }}</option>
      </select>
      <ChevronDown :size="16" aria-hidden="true" />
    </span>
  </label>
  <SettingsSwitch label="维基百科联想" description="开启后，搜索词会发送给维基百科以获取联想。"
    :checked="settings.suggestions" :disabled="!ready" @change="emit('suggestions', $event)" />
</template>
