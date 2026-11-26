<script setup lang="ts">
import { computed, inject, ref, watch } from 'vue'
import { Package } from 'lucide-vue-next'
import sprite from '../../docs/assets/onestep-system-icons.svg?url'
import { appearanceKey } from './appearance'
import type { AppIcon } from './contract'

const props = defineProps<{ icon: AppIcon; art?: Blob }>()
const theme = inject(appearanceKey)
const names: Record<Exclude<AppIcon, 'package'>, string> = {
  launcher: 'grid', settings: 'settings', search: 'search', bookmarks: 'bookmark', weather: 'weather',
  clock: 'clock', quote: 'quote', recent: 'recent', market: 'market', 'developer-docs': 'code',
}
const symbol = computed(() => props.icon === 'package' ? '' : sprite + '#onestep-' + names[props.icon] + '-' + (theme?.value ?? 'light'))
const src = ref('')
watch(() => props.art, (blob, _, cleanup) => {
  src.value = blob ? URL.createObjectURL(blob) : ''
  const url = src.value
  if (url) cleanup(() => URL.revokeObjectURL(url))
}, { immediate: true })
</script>

<template>
  <span class="app-icon" :class="{ 'app-icon--art': src || symbol }" aria-hidden="true">
    <img v-if="src" :src="src" alt="" @error="src = ''" />
    <svg v-else-if="symbol" viewBox="0 0 180 180" focusable="false"><use :href="symbol" /></svg>
    <Package v-else :stroke-width="1.8" />
  </span>
</template>
