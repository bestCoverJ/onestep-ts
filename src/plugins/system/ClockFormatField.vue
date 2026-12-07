<script setup lang="ts">
import SettingsSegments from '@/launcher/SettingsSegments.vue'

defineProps<{ hour12: boolean; ready: boolean }>()
const emit = defineEmits<{ change: [hour12: boolean] }>()
const formats = { '24h': '24 小时制', '12h': '12 小时制' }
</script>

<template>
  <SettingsSegments label="时间格式" :options="formats" :value="hour12 ? '12h' : '24h'" :disabled="!ready"
    @change="emit('change', $event === '12h')" />
</template>
