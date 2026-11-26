<script setup lang="ts">
import { engines } from '../settings'
import type { SystemSettings } from '../settings'

defineProps<{ settings: SystemSettings; ready: boolean; field: 'engine' | 'suggestions' }>()
const emit = defineEmits<{ engine: [engine: SystemSettings['searchEngine']]; suggestions: [enabled: boolean] }>()
</script>

<template>
  <label v-if="field === 'engine'" class="plugin-field-label">搜索引擎
    <select class="workspace-field" :value="settings.searchEngine" :disabled="!ready"
      @change="emit('engine', ($event.target as HTMLSelectElement).value as SystemSettings['searchEngine'])">
      <option v-for="(option, id) in engines" :key="id" :value="id">{{ option[0] }}</option>
    </select>
  </label>
  <div v-else class="plugin-preference-fields">
    <label class="labeled-toggle">
      <input type="checkbox" :checked="settings.suggestions" :disabled="!ready"
        @change="emit('suggestions', ($event.target as HTMLInputElement).checked)" />
      启用维基百科联想
    </label>
    <p class="workspace-note">开启后，输入的搜索词会发送给维基百科以获取联想。</p>
  </div>
</template>
