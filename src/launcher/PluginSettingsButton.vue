<script setup lang="ts">
import { inject } from 'vue'
import { Settings2 } from 'lucide-vue-next'
import { openSettingsKey } from './contract'

withDefaults(defineProps<{ pluginId: string; label?: string }>(), { label: '插件设置' })
const openSettings = inject(openSettingsKey)
</script>

<template>
  <button v-if="openSettings" class="secondary-button plugin-settings-button" type="button"
    @click="openSettings({ section: 'plugins', pluginId }, $event.currentTarget as HTMLElement)">
    <Settings2 :size="16" aria-hidden="true" /> {{ label }}
  </button>
</template>
